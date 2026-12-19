import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, errorText } from './model';
import { useProduct } from './context';
import { MermaidPreview } from './MermaidPreview';

type Graph = {
  project: string;
  revision: string;
  engine: string;
  providers: { id: string; available: boolean; metadata: unknown }[];
  nodes: { id: string; label: string; kind: string; file?: string; line?: number; evidence?: string }[];
  edges: { from: string; to: string; relation: string; evidence?: string }[];
  unavailable_relations: string[];
};
type Result = { graph: Graph; mermaid: string };

export function Architecture() {
  const { project, t, data } = useProduct();
  type External = { provider: string; project: string; revision: string | null; fetchedAt: string; formatVersion: number; source: string; repository: string; diagramUrl: string | null; githubUrl: string | null; limitations: string[]; summary: string; components: string[]; relationships: string[]; explanations: string[]; mermaid: string | null };
  const [external, setExternal] = useState<External | null>(null);
  const [consent, setConsent] = useState(false);
  const [provider, setProvider] = useState('local_static');
  const [externalError, setExternalError] = useState('');
  const [repo, setRepo] = useState('');
  const [externalBusy, setExternalBusy] = useState(false);
  const linkedRepo = project ? data.github_repositories.find((row) => row.project_id === project.id) : undefined;
  const repositoryUrl = linkedRepo && !linkedRepo.is_private ? String(linkedRepo.full_name ?? '') : '';
  const currentProjectId = useRef(project?.id);
  currentProjectId.current = project?.id;
  const currentRepository = useRef(repositoryUrl);
  currentRepository.current = repositoryUrl;
  useEffect(() => {
    if (!project) { setExternal(null); setProvider('local_static'); setRepo(''); return; }
    let active = true;
    setExternal(null); setConsent(false); setExternalError(''); setExternalBusy(false);
    void Promise.all([
      api<string>('analysis_provider_get', { project: project.id }),
      api<External | null>('analysis_external_result_get', { project: project.id, providerId: 'gitdiagram' }),
    ]).then(([selected, cached]) => {
      if (!active) return;
      setProvider(selected); setExternal(cached?.repository.toLowerCase() === repositoryUrl.toLowerCase() ? cached : null);
    }).catch((e) => { if (active) setExternalError(errorText(e)); });
    return () => { active = false; };
  }, [project, repositoryUrl]);
  useEffect(() => {
    setRepo(/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(repositoryUrl) ? repositoryUrl : '');
    setConsent(false);
  }, [repositoryUrl]);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [selected, setSelected] = useState('');
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState<{ x: number; y: number; originX: number; originY: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const requestId = useRef(0);

  const load = useCallback(async (generate = false) => {
    if (!project) { setResult(null); return; }
    const request = ++requestId.current;
    const projectId = project.id;
    setBusy(true);
    setError('');
    try {
      const value = await api<Result>(generate ? 'architecture_generate' : 'architecture_get', { project: projectId });
      if (request === requestId.current) setResult(value);
    } catch (e) { if (request === requestId.current) setError(errorText(e)); }
    finally { if (request === requestId.current) setBusy(false); }
  }, [project]);
  useEffect(() => {
    requestId.current++;
    const sequence = requestId;
    setResult(null);
    setSelected('');
    void load();
    return () => { sequence.current++; };
  }, [load]);
  const graph = result?.graph;
  const nodes = useMemo(() => (graph?.nodes ?? []).filter((n) =>
    (kind === 'all' || n.kind === kind) && `${n.label} ${n.id}`.toLowerCase().includes(query.toLowerCase())), [graph, kind, query]);
  const visibleNodes = useMemo(() => nodes.slice(0, 300), [nodes]);
  const width = 1100, height = Math.max(480, visibleNodes.length * 88);
  const placements = useMemo(() => {
    const visible = new Set(visibleNodes.map(n => n.id));
    const incoming = new Map<string, number>();
    const outgoing = new Map<string, string[]>();
    visibleNodes.forEach(n => { incoming.set(n.id, 0); outgoing.set(n.id, []); });
    graph?.edges.forEach(e => {
      if (visible.has(e.from) && visible.has(e.to)) {
        outgoing.get(e.from)?.push(e.to);
        incoming.set(e.to, (incoming.get(e.to) ?? 0) + 1);
      }
    });
    const level = new Map<string, number>();
    const queue = visibleNodes.filter(n => !incoming.get(n.id)).map(n => n.id);
    queue.forEach(id => level.set(id, 0));
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i], nextLevel = (level.get(id) ?? 0) + 1;
      (outgoing.get(id) ?? []).forEach(to => {
        level.set(to, Math.max(level.get(to) ?? 0, nextLevel));
        const degree = (incoming.get(to) ?? 0) - 1;
        incoming.set(to, degree);
        if (!degree) queue.push(to);
      });
    }
    const groups = new Map<number, typeof visibleNodes>();
    visibleNodes.forEach(n => {
      const depth = level.get(n.id) ?? 0;
      groups.set(depth, [...(groups.get(depth) ?? []), n]);
    });
    return [...groups.entries()].flatMap(([depth, group]) => group.map((node, i) => ({
      node, x: 30 + depth * 300, y: 30 + i * 88,
    })));
  }, [visibleNodes, graph]);
  const byId = new Map(placements.map((p) => [p.node.id, p]));
  const download = (name: string, type: string, data: string | Blob) => {
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  const exportPng = async () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(width));
    clone.setAttribute('height', String(height));
    clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
    clone.querySelector('g')?.removeAttribute('transform');
    clone.querySelectorAll('[fill], [stroke]').forEach((element) => {
      if (element.getAttribute('fill')?.startsWith('var(')) element.setAttribute('fill', '#ffffff');
      if (element.getAttribute('stroke')?.startsWith('var(')) element.setAttribute('stroke', '#667085');
    });
    clone.querySelectorAll('text').forEach((element) => {
      if (element.getAttribute('fill')?.startsWith('var(')) element.setAttribute('fill', '#172b4d');
    });
    clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const serialized = new XMLSerializer().serializeToString(clone);
    const imageUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(serialized);
    try {
      const image = new Image();
      image.src = imageUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      const ratio = Math.min(2, 4096 / Math.max(width, height), Math.sqrt(16_000_000 / (width * height)));
      canvas.width = Math.max(1, Math.floor(width * ratio));
      canvas.height = Math.max(1, Math.floor(height * ratio));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is unavailable');
      context.scale(ratio, ratio);
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0);
      download('architecture.png', 'image/png', await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((value) => value ? resolve(value) : reject(new Error('PNG export failed')), 'image/png')));
    } catch (e) {
      setError(errorText(e));
    }
  };
  return <section className="module">
    <div className="module">
      <h3>{t('Resultado externo · GitDiagram', 'External result · GitDiagram')}</h3>
      <p className="muted">{t('Vista segura de flowcharts; el código original sigue disponible. La revisión no está verificada.', 'Safe flowchart preview; the original source remains available. The revision is unverified.')}</p>
      {external && <div>
        <p>{t('Obtenido', 'Fetched')}: {external.fetchedAt} · {t('Revisión', 'Revision')}: {external.revision ?? t('no verificada', 'unverified')} · {t('Formato', 'Format')} v{external.formatVersion}</p>
        <p>{t('Repositorio', 'Repository')}: {external.repository} · {t('Fuente', 'Source')}: {external.source}</p>
        <h4>{t('Resumen', 'Summary')}</h4><pre style={{ whiteSpace: 'pre-wrap' }}>{external.summary}</pre>
        {[...external.components, ...external.relationships, ...external.explanations].map((line, i) => <p key={i}>{line}</p>)}
        {external.mermaid && <><MermaidPreview key={external.repository + external.fetchedAt} source={external.mermaid} /><details><summary>{t('Código Mermaid original', 'Original Mermaid source')}</summary><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{external.mermaid}</pre></details></>}
        {external.limitations.map((line) => <p className="muted" key={line}>{line}</p>)}
      </div>}
      {!external && <p className="muted">{t('No hay resultado externo guardado; el grafo local sigue disponible abajo.', 'No saved external result; the local graph remains available below.')}</p>}
      {provider === 'gitdiagram' && repo && <>
        <label className="inline-check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          {t(`Autorizo enviar ${repo} a GitDiagram, servicio público. No se envían código fuente ni token de GitHub.`, `I authorize sending ${repo} to public GitDiagram. No source code or GitHub token is sent.`)}
        </label>
        <button type="button" disabled={!consent || externalBusy} onClick={() => {
          setExternalError(''); setExternalBusy(true);
          const projectId = project?.id;
          if (!projectId) return;
          void api<External>('analysis_gitdiagram_query', { project: projectId, consent: true, confirmedRepository: repo })
            .then((value) => { if (currentProjectId.current === projectId && currentRepository.current === repo) setExternal(value); })
            .catch((e) => { if (currentProjectId.current === projectId && currentRepository.current === repo) setExternalError(errorText(e)); })
            .finally(() => { if (currentProjectId.current === projectId && currentRepository.current === repo) setExternalBusy(false); });
        }}>{externalBusy ? t('Consultando…', 'Querying…') : t('Consultar GitDiagram', 'Query GitDiagram')}</button>
      </>}
      {externalError && <p role="alert" className="error-banner">{externalError}</p>}
    </div>
    <div className="section-heading"><div><h2>{t('Arquitectura', 'Architecture')}</h2><p className="muted">{t('Grafo estructural de la Wiki activa; no infiere imports ni llamadas.', 'Structural graph from the active Wiki; imports and calls are not inferred.')}</p></div>
      <button type="button" disabled={busy} onClick={() => void load(true)}>{busy ? t('Generando…', 'Generating…') : t('Generar', 'Generate')}</button>
    </div>
    {error && <p role="alert" className="error-banner">{error}</p>}
    {graph && <>
      <p className="muted">{t('Fuente: solo Wiki cacheada', 'Source: cached Wiki only')} · {graph.revision} · {graph.engine} · {graph.providers.filter(p => p.available).length ? '' : t('Proveedores no configurados', 'Providers not configured')}</p>
      <div className="actions">
        <input aria-label={t('Buscar nodos', 'Search nodes')} placeholder={t('Buscar nodos…', 'Search nodes…')} value={query} onChange={e => setQuery(e.target.value)} />
        <select aria-label={t('Filtrar tipo', 'Filter kind')} value={kind} onChange={e => setKind(e.target.value)}><option value="all">{t('Todos los tipos', 'All kinds')}</option>{[...new Set(graph.nodes.map(n => n.kind))].map(k => <option key={k}>{k}</option>)}</select>
        <button type="button" aria-label={t('Acercar', 'Zoom in')} onClick={() => setScale(v => Math.min(2, v + .1))}>+</button><button type="button" aria-label={t('Alejar', 'Zoom out')} onClick={() => setScale(v => Math.max(.5, v - .1))}>−</button>
        <button type="button" onClick={() => { setScale(1); setPosition({x:0,y:0}); }}>{t('Restablecer', 'Reset')}</button>
        <button type="button" onClick={() => download('architecture.mmd','text/plain;charset=utf-8',result.mermaid)}>{t('Exportar Mermaid', 'Export Mermaid')}</button>
         <button type="button" onClick={() => {
           const svg = svgRef.current;
           if (!svg) return;
           const clone = svg.cloneNode(true) as SVGSVGElement;
           clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
           clone.setAttribute('width', String(width));
           clone.setAttribute('height', String(height));
           clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
           clone.querySelector('g')?.removeAttribute('transform');
           clone.querySelectorAll('[fill], [stroke]').forEach(element => {
             if (element.getAttribute('fill')?.startsWith('var(')) element.setAttribute('fill', '#ffffff');
             if (element.getAttribute('stroke')?.startsWith('var(')) element.setAttribute('stroke', '#667085');
           });
           clone.querySelectorAll('text').forEach(element => {
             if (element.getAttribute('fill')?.startsWith('var(')) element.setAttribute('fill', '#172b4d');
           });
           download('architecture.svg', 'image/svg+xml;charset=utf-8', new XMLSerializer().serializeToString(clone));
         }}>{t('Exportar SVG', 'Export SVG')}</button>
        <button type="button" onClick={() => void exportPng()}>{t('Exportar PNG', 'Export PNG')}</button>
        <button type="button" onClick={() => svgRef.current?.parentElement?.requestFullscreen()}>{t('Pantalla completa', 'Fullscreen')}</button>
      </div>
      {nodes.length > visibleNodes.length && <p className="muted">{t(`Mostrando ${visibleNodes.length} de ${nodes.length} nodos; refine la búsqueda.`, `Showing ${visibleNodes.length} of ${nodes.length} nodes; refine your search.`)}</p>}
      <div style={{ overflow: 'auto', height: '65vh', border: '1px solid var(--border)', marginTop: 12, touchAction: 'none' }} onWheel={e => { if (e.ctrlKey) { e.preventDefault(); setScale(v => Math.max(.5, Math.min(2, v - e.deltaY * .001))); } }} onPointerMove={e => { if (drag) setPosition({x:drag.originX+e.clientX-drag.x,y:drag.originY+e.clientY-drag.y}); }} onPointerUp={e => { if (drag) { if (svgRef.current?.hasPointerCapture(e.pointerId)) svgRef.current.releasePointerCapture(e.pointerId); setDrag(null); } }} onPointerCancel={() => setDrag(null)}>
        <svg ref={svgRef} id="architecture-graph" role="img" aria-label={t('Grafo de arquitectura; use la lista accesible para seleccionar nodos.', 'Architecture graph; use the accessible list to select nodes.')} width={width} height={height} onPointerDown={e => { if (e.target === e.currentTarget) { e.currentTarget.setPointerCapture(e.pointerId); setDrag({x:e.clientX,y:e.clientY,originX:position.x,originY:position.y}); } }}>
          <g transform={`translate(${position.x} ${position.y}) scale(${scale})`}>
             {graph.edges.map((edge,i) => { const a=byId.get(edge.from),b=byId.get(edge.to); return a&&b?<g key={`${edge.from}:${edge.to}:${edge.relation}:${i}`}><line x1={a.x+100} y1={a.y+28} x2={b.x+100} y2={b.y+28} stroke="#7b8794" /><text x={(a.x+b.x)/2+100} y={(a.y+b.y)/2+24} fill="#566273" fontSize="9">{edge.relation}</text></g>:null; })}
            {placements.map(({node,x,y}) => <g key={node.id} onClick={() => setSelected(node.id)} style={{cursor:'pointer'}}><rect x={x} y={y} width="200" height="56" rx="8" fill={selected===node.id?'#dce8ff':'#ffffff'} stroke={selected===node.id?'#2858a5':'#9aa5b1'} /><text x={x+10} y={y+23} fill="#172b4d" fontSize="12">{node.label.slice(0,28)}</text><text x={x+10} y={y+43} fill="#566273" fontSize="10">{node.kind}</text></g>)}
          </g>
        </svg>
      </div>
      {selected && <div aria-live="polite">{(() => { const node=graph.nodes.find(n=>n.id===selected); const incoming=graph.edges.filter(e=>e.to===selected); const outgoing=graph.edges.filter(e=>e.from===selected); return <><p>{node?.label} · {node?.kind}{node?.file && ` · ${node.file}`}{node?.line != null && `:${node.line}`}{node?.evidence && ` · ${node.evidence}`}</p><p>{t('Entrantes', 'Incoming')}: {incoming.map(e=>`${e.from} (${e.relation})`).join(', ') || '—'}</p><p>{t('Salientes', 'Outgoing')}: {outgoing.map(e=>`${e.to} (${e.relation})`).join(', ') || '—'}</p></>; })()}<a href={`/projects/${project?.id}/wiki`}>{t('Abrir Wiki del proyecto', 'Open project Wiki')}</a></div>}
      <ul aria-label={t('Nodos del diagrama', 'Diagram nodes')}>{visibleNodes.map(n=><li key={n.id}><button type="button" aria-pressed={selected===n.id} onClick={()=>setSelected(n.id)}>{n.label} · {n.kind}</button></li>)}</ul>
    </>}
  </section>;
}

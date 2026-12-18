import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, errorText } from './model';
import { useProduct } from './context';

type Graph = {
  project: string;
  revision: string;
  engine: string;
  providers: { id: string; available: boolean; metadata: unknown }[];
  nodes: { id: string; label: string; kind: string }[];
  edges: { from: string; to: string; relation: string }[];
  unavailable_relations: string[];
};
type Result = { graph: Graph; mermaid: string };

export function Architecture() {
  const { project, t } = useProduct();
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

  const load = useCallback(async (generate = false) => {
    if (!project) return;
    setBusy(true);
    setError('');
    try {
      const value = await api<Result>(generate ? 'architecture_generate' : 'architecture_get', { project: project.id });
      setResult(value);
    } catch (e) { setError(errorText(e)); }
    finally { setBusy(false); }
  }, [project]);
  useEffect(() => { void load(); }, [load]);
  const graph = result?.graph;
  const nodes = useMemo(() => (graph?.nodes ?? []).filter((n) =>
    (kind === 'all' || n.kind === kind) && `${n.label} ${n.id}`.toLowerCase().includes(query.toLowerCase())), [graph, kind, query]);
  const width = 900, height = Math.max(480, Math.ceil(nodes.length / 3) * 84);
  const placements = nodes.map((node, i) => ({ node, x: 50 + (i % 3) * 280, y: 35 + Math.floor(i / 3) * 84 }));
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
    clone.querySelectorAll('[fill], [stroke]').forEach((element) => {
      if (element.getAttribute('fill')?.startsWith('var(')) element.setAttribute('fill', '#ffffff');
      if (element.getAttribute('stroke')?.startsWith('var(')) element.setAttribute('stroke', '#667085');
    });
    clone.querySelectorAll('text').forEach((element) => {
      if (element.getAttribute('fill')?.startsWith('var(')) element.setAttribute('fill', '#172b4d');
    });
    const serialized = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const imageUrl = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = imageUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = width * 2;
      canvas.height = height * 2;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is unavailable');
      context.scale(2, 2);
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0);
      download('architecture.png', 'image/png', await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((value) => value ? resolve(value) : reject(new Error('PNG export failed')), 'image/png')));
    } catch (e) {
      setError(errorText(e));
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  };
  return <section className="module">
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
        <button type="button" onClick={() => { const svg = svgRef.current; if (svg) download('architecture.svg','image/svg+xml;charset=utf-8',new XMLSerializer().serializeToString(svg)); }}>{t('Exportar SVG', 'Export SVG')}</button>
        <button type="button" onClick={() => void exportPng()}>{t('Exportar PNG', 'Export PNG')}</button>
        <button type="button" onClick={() => svgRef.current?.parentElement?.requestFullscreen()}>{t('Pantalla completa', 'Fullscreen')}</button>
      </div>
      <div style={{ overflow: 'auto', height: '65vh', border: '1px solid var(--border)', marginTop: 12, touchAction: 'none' }} onWheel={e => { if (e.ctrlKey) { e.preventDefault(); setScale(v => Math.max(.5, Math.min(2, v - e.deltaY * .001))); } }} onPointerMove={e => { if (drag) setPosition({x:drag.originX+e.clientX-drag.x,y:drag.originY+e.clientY-drag.y}); }} onPointerUp={e => { if (drag) { e.currentTarget.releasePointerCapture(e.pointerId); setDrag(null); } }} onPointerCancel={() => setDrag(null)}>
        <svg ref={svgRef} id="architecture-graph" role="img" aria-label={t('Grafo de arquitectura; use la lista accesible para seleccionar nodos.', 'Architecture graph; use the accessible list to select nodes.')} width={width} height={height} onPointerDown={e => { if (e.target === e.currentTarget) { e.currentTarget.setPointerCapture(e.pointerId); setDrag({x:e.clientX,y:e.clientY,originX:position.x,originY:position.y}); } }}>
          <g transform={`translate(${position.x} ${position.y}) scale(${scale})`}>
            {graph.edges.map((edge,i) => { const a=byId.get(edge.from),b=byId.get(edge.to); return a&&b?<g key={i}><line x1={a.x+100} y1={a.y+28} x2={b.x+100} y2={b.y+28} stroke="#7b8794" /><text x={(a.x+b.x)/2+100} y={(a.y+b.y)/2+24} fill="#566273" fontSize="9">{edge.relation}</text></g>:null; })}
            {placements.map(({node,x,y}) => <g key={node.id} onClick={() => setSelected(node.id)} style={{cursor:'pointer'}}><rect x={x} y={y} width="200" height="56" rx="8" fill={selected===node.id?'#dce8ff':'#ffffff'} stroke={selected===node.id?'#2858a5':'#9aa5b1'} /><text x={x+10} y={y+23} fill="#172b4d" fontSize="12">{node.label.slice(0,28)}</text><text x={x+10} y={y+43} fill="#566273" fontSize="10">{node.kind}</text></g>)}
          </g>
        </svg>
      </div>
      {selected && <div aria-live="polite"><p>{graph.nodes.find(n=>n.id===selected)?.label} · {graph.nodes.find(n=>n.id===selected)?.kind}</p><a href={`/projects/${project?.id}/wiki`}>{t('Abrir Wiki del proyecto', 'Open project Wiki')}</a></div>}
      <ul aria-label={t('Nodos del diagrama', 'Diagram nodes')}>{nodes.map(n=><li key={n.id}><button type="button" aria-pressed={selected===n.id} onClick={()=>setSelected(n.id)}>{n.label} · {n.kind}</button></li>)}</ul>
    </>}
  </section>;
}

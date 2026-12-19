import { useId, useMemo, useState } from 'react';
import { parseFlowchart } from './mermaidFlowchartParser';
import { useProduct } from './context';

export function MermaidPreview({ source }: { source: string }) {
  const { t } = useProduct();
  const graph = useMemo(() => parseFlowchart(source), [source]);
  const [selected, setSelected] = useState('');
  const [zoom, setZoom] = useState(1);
  const arrowId = useId();
  if (!graph) return <p className="muted">{t('Formato no compatible con la vista segura; consulta el código original.', 'Unsupported safe preview format; see the original source.')}</p>;
  const width = 960;
  const height = Math.max(160, Math.ceil(graph.nodes.length / 3) * 100 + 30);
  const positions = new Map(graph.nodes.map((node, i) => [node.id, { x: 20 + i % 3 * 315, y: 20 + Math.floor(i / 3) * 100 }]));
  return <div>
    <div className="actions">
      <button type="button" onClick={() => setZoom(z => Math.min(2, z + .15))}>+</button>
      <button type="button" onClick={() => setZoom(z => Math.max(.5, z - .15))}>−</button>
      <button type="button" onClick={() => setZoom(1)}>{t('Restablecer', 'Reset')}</button>
      <select aria-label={t('Seleccionar componente', 'Select component')} value={selected} onChange={e => setSelected(e.target.value)}>
        <option value="">{t('Todos los componentes', 'All components')}</option>
        {graph.nodes.map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
      </select>
    </div>
    {graph.omitted > 0 && <p className="muted">{t('Vista parcial: se omiten instrucciones, agrupaciones y sintaxis no compatible.', 'Partial preview: directives, groups and unsupported syntax are omitted.')}</p>}
    <div style={{ overflow: 'auto', maxHeight: '65vh' }}>
      <svg width={width * zoom} height={height * zoom} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t('Vista segura del diagrama externo', 'Safe external diagram preview')}>
        <defs><marker id={arrowId} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#8494a5" /></marker></defs>
        {graph.edges.map((e, i) => {
          const a = positions.get(e.from), b = positions.get(e.to);
          if (!a || !b) return null;
          const active = !selected || e.from === selected || e.to === selected;
          return <g key={i} opacity={active ? 1 : .18}>
            <path d={`M${a.x + 140} ${a.y + 58} L${b.x + 140} ${b.y - 3}`} fill="none" stroke="#8494a5" markerEnd={`url(#${arrowId})`} />
            <text x={(a.x + b.x) / 2 + 140} y={(a.y + b.y) / 2 + 25} fontSize="10" fill="currentColor">{e.label.slice(0, 25)}</text>
          </g>;
        })}
        {graph.nodes.map(n => {
          const pos = positions.get(n.id)!;
          return <g key={n.id} onClick={() => setSelected(n.id)} opacity={!selected || selected === n.id || graph.edges.some(e => e.from === selected && e.to === n.id || e.to === selected && e.from === n.id) ? 1 : .3}>
            <rect x={pos.x} y={pos.y} width="280" height="58" rx="8" fill={n.id === selected ? '#dce8ff' : '#fff'} stroke="#8494a5"/>
            <text x={pos.x + 12} y={pos.y + 25} fontSize="12" fill="#172b4d">{n.label.slice(0, 35)}</text>
            <text x={pos.x + 12} y={pos.y + 43} fontSize="10" fill="#566273">{n.id.slice(0, 40)}</text>
          </g>;
        })}
      </svg>
    </div>
    {selected && <p>{graph.nodes.find(n => n.id === selected)?.label}</p>}
  </div>;
}

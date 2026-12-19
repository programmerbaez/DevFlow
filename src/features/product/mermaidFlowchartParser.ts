// Bounded, data-only Mermaid flowchart subset. No HTML, styles, links,
// directives, script evaluation or third-party rendering of untrusted source.
export type PreviewNode = { id: string; label: string };
export type PreviewEdge = { from: string; to: string; label: string };
export type Preview = { nodes: PreviewNode[]; edges: PreviewEdge[]; omitted: number };
export function parseFlowchart(source: string): Preview | null {
  if (source.length > 200_000) return null;
  const lines = source.replace(/^\s*```(?:mermaid)?\s*\n/i, '').replace(/\n```\s*$/, '').split(/\r?\n/);
  const header = lines.findIndex(line => /^(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\s*;?$/i.test(line.trim()));
  if (header < 0) return null;
  const nodes = new Map<string, PreviewNode>();
  const edges = new Map<string, PreviewEdge>();
  let omitted = 0;
  const parseNode = (raw: string) => {
    const match = raw.trim().match(/^([A-Za-z0-9_][A-Za-z0-9_.-]*)(?:\s*(\[.*\]|\(.*\)|\{.*\}))?(?:::[A-Za-z0-9_-]+)?$/);
    if (!match) return null;
    const id = match[1];
    const label = match[2]?.replace(/^[[({]+|[\])}]+$/g, '').replace(/^"|"$/g, '').replace(/<br\s*\/?\s*>/gi, ' ').slice(0, 300);
    if (nodes.size >= 150 && !nodes.has(id)) return null;
    if (!nodes.has(id) || label) nodes.set(id, { id, label: label || id });
    return id;
  };
  for (const raw of lines.slice(header + 1)) {
    const line = raw.trim().replace(/;$/, '');
    if (!line || line.startsWith('%%')) continue;
    if (/^(?:subgraph\b|end$|direction\b|classDef\b|class\b|style\b|linkStyle\b|click\b)/i.test(line)) { omitted++; continue; }
    const parts = line.split(/\s*(-->|---|-.->|==>)\s*/);
    if (parts.length === 1) { if (!parseNode(line)) omitted++; continue; }
    let from = parseNode(parts[0]);
    for (let i = 2; i < parts.length; i += 2) {
      const piece = parts[i];
      const labelled = piece.match(/^\|([^|]*)\|\s*(.*)$/);
      const to = parseNode(labelled ? labelled[2] : piece);
      const label = labelled?.[1].slice(0, 120) || '';
      if (from && to && edges.size < 300) edges.set(JSON.stringify([from, to, label]), { from, to, label });
      else omitted++;
      from = to;
    }
  }
  return nodes.size ? { nodes: [...nodes.values()], edges: [...edges.values()], omitted } : null;
}

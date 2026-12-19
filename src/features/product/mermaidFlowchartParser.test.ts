import { describe, expect, it } from 'vitest';
import { parseFlowchart } from './mermaidFlowchartParser';
describe('safe Mermaid subset', () => {
  it('reads flowchart labels, labelled edges and deduplicates them', () => {
    const graph = parseFlowchart('flowchart TD\nA["Frontend"] -->|IPC| B[Backend]\nA -->|IPC| B');
    expect(graph?.nodes).toEqual([{ id: 'A', label: 'Frontend' }, { id: 'B', label: 'Backend' }]);
    expect(graph?.edges).toEqual([{ from: 'A', to: 'B', label: 'IPC' }]);
  });
  it('does not process click, styles or directives as nodes', () => {
    const graph = parseFlowchart('graph LR\nA --> B\nclick A "https://example.com"\nstyle A fill:red\n%%{init: {}}%%');
    expect(graph?.nodes.length).toBe(2);
    expect(graph?.omitted).toBe(2);
  });
  it('returns null for unsupported formats and oversized input', () => {
    expect(parseFlowchart('sequenceDiagram\nA->>B: Hi')).toBeNull();
    expect(parseFlowchart('graph TD\n' + 'A'.repeat(200_001))).toBeNull();
  });
});

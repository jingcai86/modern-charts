export type SankeyAlign = 'justify' | 'center' | 'start' | 'end';

export type SankeyFocusMode = 'none' | 'adjacency' | 'trajectory';

export interface SankeyNode {
  id: string;
  name?: string;
  color?: string;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
  color?: string;
}

export interface SankeyData {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

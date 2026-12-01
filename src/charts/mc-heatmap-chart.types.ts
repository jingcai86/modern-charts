export interface HeatmapCell {
  x: string;
  y: number | null;
}

export interface HeatmapRow {
  id: string;
  data: HeatmapCell[];
}

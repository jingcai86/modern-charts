export interface HeatmapCell {
  x: string;
  y: number | null;
}

export interface HeatmapRow {
  id: string;
  data: HeatmapCell[];
}

/** Returns ordered colors for the requested number of bins or gradient stops. */
export type HeatmapColorRamp = (count: number) => readonly string[];

/** The ends to trim or extend when a callback returns a different color count. */
export type HeatmapColorRampAdjust = 'start' | 'end' | 'both';

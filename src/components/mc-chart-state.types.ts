export type ChartStateKind = 'loading' | 'empty' | 'ready';
export type ChartDisplayState = 'loading' | 'empty';

export interface ChartStateChangeDetail {
  state: ChartStateKind;
  previousState: ChartStateKind | null;
  chartType: string;
}

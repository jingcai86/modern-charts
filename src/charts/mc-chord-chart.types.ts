import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type {
  ComputedChordArcModel,
  ComputedChordRibbonModel
} from '../models/chord.model';

export type ChordSortOrder = 'none' | 'asc' | 'desc';

export type ChordRibbonColorMode = 'source' | 'target' | 'gradient';

export interface ChordData {
  /** Ordered list of category names matching the square matrix rows and columns. */
  keys: string[];
  /**
   * Square `N × N` matrix of non-negative relationship weights where
   * `matrix[i][j]` is the outgoing flow from category `keys[i]` to `keys[j]`.
   */
  matrix: number[][];
  /** Optional per-category color overrides indexed by `keys`. */
  colors?: string[];
}

export interface ChordChartLayerItems {
  ribbons: ComputedChordRibbonModel;
  arcs: ComputedChordArcModel;
  labels: ComputedChordArcModel;
  legends: LegendItem;
}

export type ChordChartConfig = ChartConfig<ChordData, ChordChartLayerItems>;

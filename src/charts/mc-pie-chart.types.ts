import type { ChartConfig } from '../core/base-chart.types';
import type { LegendItem } from '../core/legend-engine.types';
import type { ResolvedMarker } from '../core/marker-engine.types';
import type { ComputedPieArcModel } from '../models/pie.model';

export interface PieDatum {
  id: string;
  label?: string;
  value: number;
  color?: string;
}

export type PieRoseType = 'none' | 'radius' | 'area';

export interface PieArcLinkLabelLayerItem extends ComputedPieArcModel {
  readonly connector: SVGPolylineElement;
  readonly label: SVGGElement | null;
}

export interface PieCenterLayerItem {
  readonly total: number;
  readonly label: string;
  readonly cx: number;
  readonly cy: number;
  readonly innerRadius: number;
}

export interface PieChartLayerItems {
  arcs: ComputedPieArcModel;
  arcLabels: ComputedPieArcModel;
  arcLinkLabels: PieArcLinkLabelLayerItem;
  center: PieCenterLayerItem;
  markers: ResolvedMarker;
  legends: LegendItem;
}

export type PieChartConfig = ChartConfig<PieDatum[], PieChartLayerItems>;

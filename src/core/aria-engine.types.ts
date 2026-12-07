import type { TooltipAnchorRect } from './tooltip-anchor.types';

export type AriaItemType =
  | 'bar'
  | 'candlestick'
  | 'point'
  | 'series'
  | 'arc'
  | 'cell'
  | 'radar-point'
  | 'radar-polygon'
  | 'sunburst-arc'
  | 'sankey-node'
  | 'sankey-link'
  | 'chord-arc'
  | 'chord-ribbon'
  | 'scatter-node'
  | 'treemap-tile'
  | 'tree-node'
  | 'circle-packing-node'
  | 'gauge-arc'
  | 'funnel-stage'
  | 'bump-point'
  | 'boxplot-box'
  | 'boxplot-outlier'
  | 'radial-bar-arc';

export interface AriaItemDescriptor {
  type: AriaItemType;
  index: number;
  total?: number;
  id: string;
  label?: string;
  value?: number | string;
  formattedValue?: string;
  category?: string;
  seriesId?: string;
  percentage?: number;
  source?: string;
  target?: string;
  color?: string;
  /** Optional item anchor rect used for keyboard-focus tooltips (falls back to element bounds when omitted). */
  anchor?: TooltipAnchorRect;
  datum: Record<string, any>;
}

export type AriaItemLabelAccessor =
  | string
  | ((item: AriaItemDescriptor) => string);

export interface AriaConfig {
  enabled: boolean;
  role: string;
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  description?: string;
  isFocusable: boolean;
  announceOnFocus: boolean;
  includeDataTable: boolean;
  itemRole?: string | ((item: AriaItemDescriptor) => string);
  itemRoleDescription?: string | ((item: AriaItemDescriptor) => string);
  itemLabel?: AriaItemLabelAccessor;
  itemDescription?: AriaItemLabelAccessor;
  itemLabelledBy?: string | ((item: AriaItemDescriptor) => string);
  itemDescribedBy?: string | ((item: AriaItemDescriptor) => string);
  itemHidden?: boolean | ((item: AriaItemDescriptor) => boolean);
  itemAttributes?: (
    item: AriaItemDescriptor
  ) => Record<string, string | number | boolean | undefined>;
}

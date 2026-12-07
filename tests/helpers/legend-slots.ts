import type { ChartMargin, LegendAlignment, LegendPosition } from '../../src/index';

export const LEGEND_SLOTS = [
  ['top-left', 'top', 'start'],
  ['top-center', 'top', 'middle'],
  ['top-right', 'top', 'end'],
  ['right-center', 'right', 'middle'],
  ['bottom-right', 'bottom', 'end'],
  ['bottom-center', 'bottom', 'middle'],
  ['bottom-left', 'bottom', 'start'],
  ['left-center', 'left', 'middle']
] as const satisfies readonly (readonly [LegendPosition, keyof ChartMargin, LegendAlignment])[];

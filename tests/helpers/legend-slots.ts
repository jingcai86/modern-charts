import type { ChartMargin, LegendAlignment, LegendPosition } from '../../src/index';

export const LEGEND_SLOTS = [
  ['top-left', 'top', 'start'],
  ['top-center', 'top', 'middle'],
  ['top-right', 'top', 'end'],
  ['right-top', 'right', 'start'],
  ['right-center', 'right', 'middle'],
  ['right-bottom', 'right', 'end'],
  ['bottom-right', 'bottom', 'end'],
  ['bottom-center', 'bottom', 'middle'],
  ['bottom-left', 'bottom', 'start'],
  ['left-bottom', 'left', 'end'],
  ['left-center', 'left', 'middle'],
  ['left-top', 'left', 'start']
] as const satisfies readonly (readonly [LegendPosition, keyof ChartMargin, LegendAlignment])[];

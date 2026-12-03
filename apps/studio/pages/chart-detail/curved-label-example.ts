import type { ChartConfig, PieDatum } from '../../../../src/index';

export function createCurvedPieExample(): ChartConfig<PieDatum[]> {
  return {
    labelOrientation: 'curved',
    startAngle: -90,
    endAngle: 270,
    sort: 'none',
    data: [
      { id: 'Data Processing Pipeline', value: 58 },
      { id: 'Rendering and Interaction', value: 42 }
    ],
    innerRadius: 0.55,
    roseType: 'none',
    enableArcLabels: true,
    labels: [{
      target: 'arc',
      formatter: '{{label}} · {{text}}',
      overflow: { strategy: 'truncate', enableTooltip: true }
    }]
  };
}

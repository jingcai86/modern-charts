import type { ChartConfig, HierarchyNode, PieDatum } from '../../../../src/index';

export function createCurvedLabelExample(
  chartType: 'pie' | 'sunburst'
): ChartConfig<PieDatum[] | HierarchyNode> {
  const layout = {
    labelOrientation: 'curved',
    startAngle: -90,
    endAngle: 270,
    sort: 'none'
  } as const;
  if (chartType === 'pie') {
    return {
      ...layout,
      data: [
        { id: 'Data Processing Pipeline', value: 58 },
        { id: 'Rendering and Interaction', value: 42 }
      ],
      innerRadius: 0.55,
      roseType: 'none',
      enableArcLabels: true,
      label: {
        target: 'arc',
        formatter: '{{label}} · {{text}}',
        overflow: { strategy: 'truncate', enableTooltip: true }
      }
    };
  }

  return {
    ...layout,
    data: {
      name: 'Modules',
      children: [
        {
          name: 'Data Processing Pipeline',
          children: [
            { name: 'Data Validation', value: 32 },
            { name: 'Layout Calculation', value: 26 }
          ]
        },
        {
          name: 'Rendering and Interaction',
          children: [
            { name: 'Rendering Engine', value: 24 },
            { name: 'Interaction Layer', value: 18 }
          ]
        }
      ]
    },
    enableLabels: true,
    label: { target: 'arc', overflow: { strategy: 'truncate', enableTooltip: true } }
  };
}

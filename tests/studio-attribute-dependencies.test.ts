import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { registerModernCharts } from '../src/index';
import {
  CHART_CATALOG,
  getAllAttributesForChart,
  getAttributeDisabledReason,
  isClearSelectionDisabled,
  syncRelatedAttributes,
  type ChartAttributeSpec,
  type ChartCatalogEntry
} from '../apps/studio/catalog';
import { renderChartDetailPage } from '../apps/studio/pages/chart-detail/index';
import { resetChartConfig, type ChartVirtualState } from '../apps/studio/state/config-store';

function makeSpec(configPath: string): ChartAttributeSpec {
  return {
    configPath,
    attrName: configPath,
    category: 'Chart-Specific',
    control: 'text',
    description: configPath,
    defaultValue: ''
  };
}

function makeVState(overrides: Partial<ChartVirtualState> = {}): ChartVirtualState {
  return {
    __markerEnabled: true,
    __markerThresholdValue: 130,
    __markerCondition: 'below',
    __markerMatchScope: 'partial',
    __markerMatchColor: '#ef4444',
    __markerLabelPosition: 'top-right',
    __markerLabelPadding: 10,
    __markerLabelEdgePadding: 10,
    __markerLineLegend: false,
    __markerBandLegend: false,
    __markerAnnotationEnabled: true,
    __markerAnnotationPosition: 'right',
    __markerAnnotationPadding: 8,
    __markerAnnotationTooltip: true,
    __labelIconPreset: 'none',
    ...overrides
  };
}

function getEntry(id: string): ChartCatalogEntry {
  const entry = CHART_CATALOG.find((item) => item.id === id);
  if (!entry) throw new Error(`Unknown chart catalog entry: ${id}`);
  return entry;
}

function getAttrRow(root: HTMLElement, configPath: string): HTMLElement {
  const row = root.querySelector<HTMLElement>(`.attr-row[data-config-path="${configPath}"]`);
  if (!row) throw new Error(`Missing .attr-row for ${configPath}`);
  return row;
}

function getRowControl<T extends HTMLInputElement | HTMLSelectElement | HTMLButtonElement>(
  root: HTMLElement,
  configPath: string
): T {
  const row = getAttrRow(root, configPath);
  const control = row.querySelector<T>('.attr-control-cell input, .attr-control-cell select, .attr-control-cell button');
  if (!control) throw new Error(`Missing control inside .attr-row for ${configPath}`);
  return control;
}

function expectRowDisabled(root: HTMLElement, configPath: string, reasonSubstring?: string): void {
  const row = getAttrRow(root, configPath);
  const control = getRowControl(root, configPath);
  const reasonEl = row.querySelector<HTMLElement>('.attr-disabled-reason')!;
  expect(row.classList.contains('is-disabled')).toBe(true);
  expect(control.disabled).toBe(true);
  expect(reasonEl.hidden).toBe(false);
  if (reasonSubstring) {
    expect(reasonEl.textContent).toContain(reasonSubstring);
  }
}

function expectRowEnabled(root: HTMLElement, configPath: string): void {
  const row = getAttrRow(root, configPath);
  const control = getRowControl(root, configPath);
  const reasonEl = row.querySelector<HTMLElement>('.attr-disabled-reason')!;
  expect(row.classList.contains('is-disabled')).toBe(false);
  expect(control.disabled).toBe(false);
  expect(reasonEl.hidden).toBe(true);
  expect(reasonEl.textContent).toBe('');
}

describe('Studio attribute dependencies (unit rules)', () => {
  it('evaluates common master-switch and overflow dependencies accurately', () => {
    const vState = makeVState();

    // labelOverflow strategy dependencies
    expect(
      getAttributeDisabledReason(makeSpec('labelOverflow.maxWidth'), {
        chartId: 'bar',
        config: { data: [], labelOverflow: { strategy: 'none' } },
        vState
      })
    ).toContain('strategy is none');

    expect(
      getAttributeDisabledReason(makeSpec('labelOverflow.maxRotation'), {
        chartId: 'bar',
        config: { data: [], labelOverflow: { strategy: 'truncate' } },
        vState
      })
    ).toContain('rotate');

    expect(
      getAttributeDisabledReason(makeSpec('labelOverflow.maxRotation'), {
        chartId: 'bar',
        config: { data: [], labelOverflow: { strategy: 'rotate-wrap-truncate' } },
        vState
      })
    ).toBeUndefined();

    expect(
      getAttributeDisabledReason(makeSpec('labelOverflow.maxChars'), {
        chartId: 'bar',
        config: { data: [], labelOverflow: { strategy: 'wrap' } },
        vState
      })
    ).toContain('wrap');

    expect(
      getAttributeDisabledReason(makeSpec('labelOverflow.enableTooltip'), {
        chartId: 'bar',
        config: { data: [], labelOverflow: { strategy: 'wrap' } },
        vState
      })
    ).toContain('Wrap');

    // Selection & Clear Selection helper
    expect(isClearSelectionDisabled({ data: [], selection: { enabled: false } })).toBe(true);
    expect(isClearSelectionDisabled({ data: [], selection: { enabled: true }, isInteractive: false })).toBe(true);
    expect(
      isClearSelectionDisabled({ data: [], selection: { enabled: true } }, { selection: false })
    ).toBe(true);
    expect(isClearSelectionDisabled({ data: [], selection: { enabled: true } })).toBe(false);
  });

  it('evaluates chart-specific dependencies across all supported charts', () => {
    const vState = makeVState();
    const cases: Array<[string, string, Record<string, any>, string | undefined]> = [
      ['boxplot', 'outlierRadius', { showOutliers: false }, 'showOutliers'],
      ['boxplot', 'outlierRadius', { showOutliers: true }, undefined],
      ['bump', 'pointSize', { enablePoints: false }, 'enablePoints'],
      ['bump', 'activePointSize', { enablePoints: true, isInteractive: false }, 'isInteractive'],
      ['bump', 'startLabel', { enableLabels: false }, 'enableLabels'],
      ['circle-packing', 'minRadiusForLabel', { enableLabels: false }, 'enableLabels'],
      ['circle-packing', 'inheritColorFromParent', { colorBy: 'depth' }, 'colorBy'],
      ['funnel', 'showConversion', { enableLabels: false }, 'enableLabels'],
      ['funnel', 'currentPartSizeExtension', { isInteractive: false }, 'isInteractive'],
      ['gauge', 'pointerLength', { pointerType: 'none' }, 'pointerType'],
      ['gauge', 'minorSplitNumber', { splitNumber: 0 }, 'splitNumber'],
      ['gauge', 'data.label', { enableLabels: false }, 'enableLabels'],
      ['radar', 'dotSize', { enableDots: false }, 'enableDots'],
      ['radar', 'splitArea', { gridLevels: 0 }, 'gridLevels'],
      ['radial-bar', 'trackOpacity', { enableTracks: false }, 'enableTracks'],
      ['sankey', 'focusMode', { isInteractive: false }, 'isInteractive'],
      ['scatter', 'symbolRotate', { symbol: 'circle' }, 'circular'],
      ['scatter', 'symbolRotate', { symbol: 'triangle' }, undefined],
      ['sunburst', 'minArcAngleForLabel', { enableLabels: false }, 'enableLabels'],
      ['sunburst', 'interactiveDrilldown', { isInteractive: false }, 'isInteractive'],
      ['treemap', 'parentLabelHeight', { leavesOnly: true }, 'leavesOnly'],
      ['treemap', 'orientLabel', { enableLabels: false }, 'enableLabels']
    ];

    for (const [chartId, path, cfg, expected] of cases) {
      const reason = getAttributeDisabledReason(makeSpec(path), {
        chartId,
        config: { data: [], ...cfg },
        vState
      });
      if (expected === undefined) {
        expect(reason, `${chartId}.${path}`).toBeUndefined();
      } else {
        expect(reason, `${chartId}.${path}`).toContain(expected);
      }
    }
  });

  it('keeps line stacked and heatmap legend.labelPlacement synchronized', () => {
    const vState = makeVState();

    const lineCfg: Record<string, any> = { data: [], stacked: false, yScale: { stacked: false } };
    const syncedFromStacked = syncRelatedAttributes(makeSpec('stacked'), true, {
      chartId: 'line',
      config: lineCfg as any,
      vState
    });
    expect(syncedFromStacked).toEqual(['yScale.stacked']);
    expect(lineCfg.yScale.stacked).toBe(true);

    const syncedFromYScale = syncRelatedAttributes(makeSpec('yScale.stacked'), false, {
      chartId: 'line',
      config: lineCfg as any,
      vState
    });
    expect(syncedFromYScale).toEqual(['stacked']);
    expect(lineCfg.stacked).toBe(false);

    const heatmapCfg: Record<string, any> = {
      data: [],
      legend: { type: 'continuous', labelPlacement: 'ticks' }
    };
    const syncedHeatmap = syncRelatedAttributes(makeSpec('legend.type'), 'continuous', {
      chartId: 'heatmap',
      config: heatmapCfg as any,
      vState
    });
    expect(syncedHeatmap).toEqual(['legend.labelPlacement']);
    expect(heatmapCfg.legend.labelPlacement).toBe('ends');
  });
});

describe('Studio Attributes & Config live DOM dependency wiring', () => {
  beforeAll(() => {
    registerModernCharts({
      features: {
        selection: true,
        csvExport: true,
        imageExport: true,
        zoom: true,
        chartState: true,
        tooltip: true
      }
    });
  });

  afterEach(() => {
    document.body.innerHTML = '';
    for (const id of ['bar', 'line', 'pie', 'tree', 'heatmap']) {
      resetChartConfig(getEntry(id));
    }
  });

  function mountDetail(chartId: string) {
    const entry = getEntry(chartId);
    resetChartConfig(entry);
    const root = document.createElement('div');
    document.body.appendChild(root);
    const chart = renderChartDetailPage(root, entry);
    return { root, chart, entry };
  }

  it('disables and re-enables bar-specific and shared layer dependencies live', () => {
    const { root } = mountDetail('bar');

    // Initial state: selection.enabled is false -> selection.mode & Clear Selection are disabled
    expectRowEnabled(root, 'selection.enabled');
    expectRowDisabled(root, 'selection.mode', 'Enable selectable items');
    const clearBtn = root.querySelector<HTMLButtonElement>('#btn-detail-clear-selection')!;
    expect(clearBtn.disabled).toBe(true);

    // Enable selection.enabled -> enables selection.mode & Clear Selection
    const selectionToggle = getRowControl<HTMLInputElement>(root, 'selection.enabled');
    selectionToggle.checked = true;
    selectionToggle.dispatchEvent(new Event('change'));
    expectRowEnabled(root, 'selection.mode');
    expect(clearBtn.disabled).toBe(false);

    // Bar groupMode='stacked' disables innerPadding
    expectRowEnabled(root, 'innerPadding');
    const groupMode = getRowControl<HTMLSelectElement>(root, 'groupMode');
    groupMode.value = 'stacked';
    groupMode.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'innerPadding', 'grouped mode');

    // Bar outerLabels.enabled=false disables all outerLabels.* sub-controls
    const outerLabelsToggle = getRowControl<HTMLInputElement>(root, 'outerLabels.enabled');
    outerLabelsToggle.checked = false;
    outerLabelsToggle.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'outerLabels.scope', 'outerLabels.enabled');
    expectRowDisabled(root, 'outerLabels.position', 'outerLabels.enabled');
    expectRowDisabled(root, 'outerLabels.negativePosition', 'outerLabels.enabled');
    expectRowDisabled(root, 'outerLabels.padding', 'outerLabels.enabled');

    // animate=false disables motionConfig & animation.stagger
    const animateToggle = getRowControl<HTMLInputElement>(root, 'animate');
    animateToggle.checked = false;
    animateToggle.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'motionConfig', 'animate');
    expectRowDisabled(root, 'animation.stagger', 'animate');

    // view.showControls=false disables controlsPosition & controlsPadding; view.zoomable=false disables maxZoom
    const showControlsToggle = getRowControl<HTMLInputElement>(root, 'view.showControls');
    showControlsToggle.checked = false;
    showControlsToggle.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'view.controlsPosition', 'showControls');
    expectRowDisabled(root, 'view.controlsPadding.top', 'showControls');

    const zoomableToggle = getRowControl<HTMLInputElement>(root, 'view.zoomable');
    zoomableToggle.checked = false;
    zoomableToggle.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'view.maxZoom', 'zoomable');

    // legend.enabled=false disables legend sub-controls
    const legendToggle = getRowControl<HTMLInputElement>(root, 'legend.enabled');
    legendToggle.checked = false;
    legendToggle.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'legend.position', 'legend.enabled');
    expectRowDisabled(root, 'legend.enableTooltip', 'legend.enabled');

    // Marker layer master & annotation sub-switches
    const markerToggle = getRowControl<HTMLInputElement>(root, '__markerEnabled');
    markerToggle.checked = false;
    markerToggle.dispatchEvent(new Event('change'));
    expectRowDisabled(root, '__markerThresholdValue', 'marker layer');
    expectRowDisabled(root, '__markerAnnotationEnabled', 'marker layer');

    markerToggle.checked = true;
    markerToggle.dispatchEvent(new Event('change'));
    expectRowEnabled(root, '__markerThresholdValue');
    const markerAnnToggle = getRowControl<HTMLInputElement>(root, '__markerAnnotationEnabled');
    markerAnnToggle.checked = false;
    markerAnnToggle.dispatchEvent(new Event('change'));
    expectRowDisabled(root, '__markerAnnotationPosition', 'marker annotation');
    expectRowDisabled(root, '__markerAnnotationPadding', 'marker annotation');
    expectRowDisabled(root, '__markerAnnotationTooltip', 'marker annotation');

    // isInteractive=false disables isFocusable, tooltip.*, selection.*, and toolbar Selectable button
    const interactiveToggle = getRowControl<HTMLInputElement>(root, 'isInteractive');
    interactiveToggle.checked = false;
    interactiveToggle.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'isFocusable', 'isInteractive');
    expectRowDisabled(root, 'tooltip.enabled', 'isInteractive');
    expectRowDisabled(root, 'tooltip.position', 'isInteractive');
    expectRowDisabled(root, 'selection.enabled', 'isInteractive');
    expectRowDisabled(root, 'selection.mode', 'isInteractive');
    expect(clearBtn.disabled).toBe(true);
    const selectableBtn = root.querySelector<HTMLButtonElement>('#btn-detail-toggle-selectable')!;
    expect(selectableBtn.disabled).toBe(true);

    // Reset Default restores active states cleanly
    root.querySelector<HTMLButtonElement>('#btn-reset-default-attrs')!.click();
    expectRowEnabled(root, 'innerPadding');
    expectRowEnabled(root, 'motionConfig');
    expectRowEnabled(root, 'isFocusable');
    expectRowEnabled(root, 'tooltip.enabled');
    expectRowEnabled(root, 'view.controlsPosition');
    expectRowEnabled(root, 'view.maxZoom');
    expect(selectableBtn.disabled).toBe(false);
    expectRowDisabled(root, 'selection.mode', 'Enable selectable items');
  });

  it('syncs coupled line stacked controls and disables area/point dependents', () => {
    const { root, chart } = mountDetail('line');

    const stackedToggle = getRowControl<HTMLInputElement>(root, 'stacked');
    const yScaleStackedToggle = getRowControl<HTMLInputElement>(root, 'yScale.stacked');
    expect(stackedToggle.checked).toBe(false);
    expect(yScaleStackedToggle.checked).toBe(false);

    stackedToggle.checked = true;
    stackedToggle.dispatchEvent(new Event('change'));
    expect(yScaleStackedToggle.checked).toBe(true);
    expect((chart.config as any).yScale?.stacked).toBe(true);

    yScaleStackedToggle.checked = false;
    yScaleStackedToggle.dispatchEvent(new Event('change'));
    expect(stackedToggle.checked).toBe(false);
    expect((chart.config as any).stacked).toBe(false);

    // Disabling enableArea disables areaOpacity & areaBaselineValue
    const areaToggle = getRowControl<HTMLInputElement>(root, 'enableArea');
    areaToggle.checked = false;
    areaToggle.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'areaOpacity', 'enableArea');
    expectRowDisabled(root, 'areaBaselineValue', 'enableArea');

    // pointSize = 0 disables pointBorderWidth, symbol, enablePointLabels
    const pointSize = getRowControl<HTMLInputElement>(root, 'pointSize');
    pointSize.value = '0';
    pointSize.dispatchEvent(new Event('input'));
    expectRowDisabled(root, 'pointBorderWidth', 'pointSize');
    expectRowDisabled(root, 'symbol', 'pointSize');
    expectRowDisabled(root, 'enablePointLabels', 'pointSize');
  });

  it('handles pie tooltip.anchorGap mode/override rules and donut centerLabel gating', () => {
    const { root } = mountDetail('pie');

    // Pie defaults to follow tooltip mode -> anchorGap starts disabled
    expectRowDisabled(root, 'tooltip.anchorGap', 'item mode');

    // Switching tooltip.position to 'item' enables anchorGap
    const posSelect = getRowControl<HTMLSelectElement>(root, 'tooltip.position');
    posSelect.value = 'item';
    posSelect.dispatchEvent(new Event('change'));
    expectRowEnabled(root, 'tooltip.anchorGap');

    // Setting tooltip.offsetY overrides anchorGap in item mode
    const offsetY = getRowControl<HTMLInputElement>(root, 'tooltip.offsetY');
    offsetY.value = '16';
    offsetY.dispatchEvent(new Event('input'));
    expectRowDisabled(root, 'tooltip.anchorGap', 'Overridden by tooltip.offsetY');

    // Setting innerRadius to 0 disables centerLabel button
    expectRowEnabled(root, 'centerLabel');
    const innerRadius = getRowControl<HTMLInputElement>(root, 'innerRadius');
    innerRadius.value = '0';
    innerRadius.dispatchEvent(new Event('input'));
    expectRowDisabled(root, 'centerLabel', 'innerRadius');

    // Disabling enableArcLabels disables labelOrientation; enableArcLinkLabels disables link controls
    const arcLabels = getRowControl<HTMLInputElement>(root, 'enableArcLabels');
    arcLabels.checked = false;
    arcLabels.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'labelOrientation', 'enableArcLabels');

    const linkLabels = getRowControl<HTMLInputElement>(root, 'enableArcLinkLabels');
    linkLabels.checked = false;
    linkLabels.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'arcLinkLabelsSkipAngle', 'enableArcLinkLabels');
    expectRowDisabled(root, 'arcLinkLabelsDiagonalLength', 'enableArcLinkLabels');
    expectRowDisabled(root, 'arcLinkLabelsStraightLength', 'enableArcLinkLabels');
  });

  it('updates tree layout/edgeShape dependencies from both controls and stage toolbar buttons', () => {
    const { root } = mountDetail('tree');

    // Default horizontal + curve: orient, edgeShape, curveness enabled; edgeForkPosition disabled
    expectRowEnabled(root, 'orient');
    expectRowEnabled(root, 'edgeShape');
    expectRowEnabled(root, 'curveness');
    expectRowDisabled(root, 'edgeForkPosition', 'polyline');

    // Switching edgeShape to polyline disables curveness and enables edgeForkPosition
    const edgeShape = getRowControl<HTMLSelectElement>(root, 'edgeShape');
    edgeShape.value = 'polyline';
    edgeShape.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'curveness', 'curve edges');
    expectRowEnabled(root, 'edgeForkPosition');

    // Clicking Radial layout toolbar button disables orient, edgeShape, edgeForkPosition, and re-enables curveness
    root.querySelector<HTMLButtonElement>('[data-tree-layout="radial"]')!.click();
    expectRowDisabled(root, 'orient', 'orthogonal');
    expectRowDisabled(root, 'edgeShape', 'Radial');
    expectRowDisabled(root, 'edgeForkPosition', 'orthogonal polyline');
    expectRowEnabled(root, 'curveness');
  });

  it('preserves heatmap color scale controls when legend bar is hidden and gates labelPlacement/cellShape', () => {
    const { root } = mountDetail('heatmap');

    // Switching cellShape to circle disables borderRadius
    const cellShape = getRowControl<HTMLSelectElement>(root, 'cellShape');
    cellShape.value = 'circle';
    cellShape.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'borderRadius', 'rectangular');

    // Switching legend.labelPlacement to 'none' disables minLabel, maxLabel, fontSize, enableTooltip
    const labelPlacement = getRowControl<HTMLSelectElement>(root, 'legend.labelPlacement');
    labelPlacement.value = 'none';
    labelPlacement.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'legend.minLabel', 'ends');
    expectRowDisabled(root, 'legend.maxLabel', 'ends');
    expectRowDisabled(root, 'legend.fontSize', 'labelPlacement is none');
    expectRowDisabled(root, 'legend.enableTooltip', 'labelPlacement is none');

    // Switching legend.type to discrete -> ticks -> continuous resets labelPlacement to 'ends'
    const legendType = getRowControl<HTMLSelectElement>(root, 'legend.type');
    legendType.value = 'discrete';
    legendType.dispatchEvent(new Event('change'));
    labelPlacement.value = 'ticks';
    labelPlacement.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'legend.minLabel', 'ends');
    expectRowEnabled(root, 'legend.fontSize');

    legendType.value = 'continuous';
    legendType.dispatchEvent(new Event('change'));
    expect(labelPlacement.value).toBe('ends');
    expectRowEnabled(root, 'legend.minLabel');

    // Disabling legend.enabled keeps color-scale controls (type/min/max) enabled while disabling visual legend rows
    const legendEnabled = getRowControl<HTMLInputElement>(root, 'legend.enabled');
    legendEnabled.checked = false;
    legendEnabled.dispatchEvent(new Event('change'));
    expectRowEnabled(root, 'legend.type');
    expectRowEnabled(root, 'legend.min');
    expectRowEnabled(root, 'legend.max');
    expectRowDisabled(root, 'legend.position', 'legend.enabled');
    expectRowDisabled(root, 'legend.labelPlacement', 'legend.enabled');
  });

  it('disables dependent attribute sections when Optional Features are unchecked', () => {
    const { root } = mountDetail('bar');

    const tooltipFeature = root.querySelector<HTMLInputElement>('.feature-picker input[value="tooltip"]')!;
    const zoomFeature = root.querySelector<HTMLInputElement>('.feature-picker input[value="zoom"]')!;
    const selectionFeature = root.querySelector<HTMLInputElement>('.feature-picker input[value="selection"]')!;

    tooltipFeature.checked = false;
    tooltipFeature.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'tooltip.enabled', 'Optional Features');

    zoomFeature.checked = false;
    zoomFeature.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'view.zoomable', 'Optional Features');
    expectRowDisabled(root, 'view.controlsPosition', 'Optional Features');

    selectionFeature.checked = false;
    selectionFeature.dispatchEvent(new Event('change'));
    expectRowDisabled(root, 'selection.enabled', 'Optional Features');

    // Re-enabling restores controls
    tooltipFeature.checked = true;
    tooltipFeature.dispatchEvent(new Event('change'));
    zoomFeature.checked = true;
    zoomFeature.dispatchEvent(new Event('change'));
    selectionFeature.checked = true;
    selectionFeature.dispatchEvent(new Event('change'));

    expectRowEnabled(root, 'tooltip.enabled');
    expectRowEnabled(root, 'view.zoomable');
    expectRowEnabled(root, 'selection.enabled');
  });

  it('never throws when evaluating dependency states across every catalog chart default config', () => {
    for (const entry of CHART_CATALOG) {
      const config = entry.createDefaultConfig('light');
      const vState = makeVState();
      const specs = getAllAttributesForChart(entry);
      for (const spec of specs) {
        const reason = getAttributeDisabledReason(spec, {
          chartId: entry.id,
          config,
          vState
        });
        expect(reason === undefined || typeof reason === 'string').toBe(true);
      }
    }
  });
});

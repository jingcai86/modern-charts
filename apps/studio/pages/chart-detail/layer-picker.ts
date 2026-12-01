import type { LayerInput } from '../../../../src/index';
import { createCheckboxPicker } from './checkbox-picker';

interface LayerChoice {
  value: string;
  display?: string;
  title?: string;
}

function buildLayerChoices(
  defaultLayers: readonly string[],
  chartId?: string
): LayerChoice[] {
  const choices: LayerChoice[] = defaultLayers.map((value) => ({ value }));

  if (chartId === 'bar' && !defaultLayers.includes('outerLabels')) {
    const labelsIdx = choices.findIndex((c) => c.value === 'labels');
    const insertAt = labelsIdx >= 0 ? labelsIdx + 1 : choices.length;
    choices.splice(insertAt, 0, {
      value: 'outerLabels',
      display: 'outerLabels*',
      title: 'Optional built-in layer (rendered inside labels when config.layers is omitted; hidden when omitted from explicit config.layers)'
    });
  }

  if (chartId === 'heatmap' && !defaultLayers.includes('markers')) {
    const insertIdx = choices.findIndex(
      (c) => c.value === 'labels' || c.value === 'legends'
    );
    const markerChoice: LayerChoice = {
      value: 'markers',
      display: 'markers*',
      title: 'Optional built-in layer (auto-inserted when markers are configured)'
    };
    if (insertIdx >= 0) {
      choices.splice(insertIdx, 0, markerChoice);
    } else {
      choices.push(markerChoice);
    }
  }

  return choices;
}

function resolveImplicitLayers(
  defaultLayers: readonly string[],
  options: { chartId?: string; hasMarkers?: boolean; hasOuterLabels?: boolean; hasLegend?: boolean }
): string[] {
  const next = [...defaultLayers];
  if (options.hasLegend === false) {
    const legendIdx = next.indexOf('legends');
    if (legendIdx >= 0) next.splice(legendIdx, 1);
  }
  if (options.chartId === 'bar' && options.hasOuterLabels && !next.includes('outerLabels')) {
    const labelsIdx = next.indexOf('labels');
    if (labelsIdx >= 0) next.splice(labelsIdx + 1, 0, 'outerLabels');
    else next.push('outerLabels');
  }
  if (options.chartId === 'heatmap' && options.hasMarkers && !next.includes('markers')) {
    const insertIdx = next.findIndex((l) => l === 'labels' || l === 'legends');
    if (insertIdx >= 0) next.splice(insertIdx, 0, 'markers');
    else next.push('markers');
  }
  return next;
}

export function createLayerPicker(
  defaultLayers: readonly string[],
  onLayersChanged: (layers: LayerInput<any>[]) => void,
  chartId?: string
) {
  const choices = buildLayerChoices(defaultLayers, chartId);
  const orderedNames = choices.map((c) => c.value);
  let selectedLayers: readonly LayerInput<any>[] = defaultLayers;
  let layerOrder: LayerInput<any>[] = [...defaultLayers];

  function changeLayer(name: string, checked: boolean): void {
    if (checked && !layerOrder.includes(name)) {
      const following = orderedNames
        .slice(orderedNames.indexOf(name) + 1)
        .find((layer) => layerOrder.includes(layer));
      const index =
        following === undefined ? layerOrder.length : layerOrder.indexOf(following);
      layerOrder.splice(index, 0, name);
    }

    // Keep unchecked layers in the order so re-enabling them restores their positions.
    const next = layerOrder.filter((layer) =>
      layer === name ? checked : selectedLayers.includes(layer)
    );
    selectedLayers = next;
    onLayersChanged(next);
  }

  const picker = createCheckboxPicker(
    'detail-layer-picker',
    {
      title: 'Active Layers',
      tooltip:
        'Choose which built-in layers the chart draws. Starred layers (*) are optional built-in layers (off by default unless configured).',
      guide: { id: 'layers', label: 'Layers guide' }
    },
    choices,
    changeLayer
  );
  picker.element.classList.add('layer-picker');

  return {
    ...picker,
    sync(
      layers?: readonly LayerInput<any>[],
      options: { hasMarkers?: boolean; hasOuterLabels?: boolean; hasLegend?: boolean } | boolean = {}
    ) {
      const normalized =
        typeof options === 'boolean' ? { hasMarkers: options } : options;
      const base =
        layers ?? resolveImplicitLayers(defaultLayers, { chartId, ...normalized });
      const next =
        normalized.hasLegend === false && base.includes('legends')
          ? base.filter((layer) => layer !== 'legends')
          : base;
      if (next !== selectedLayers) {
        selectedLayers = next;
        layerOrder = [...next];
      }
      picker.sync((value) => selectedLayers.includes(value));
    }
  };
}

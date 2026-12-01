import type { LayerInput } from '../../../../src/index';
import { createCheckboxPicker } from './checkbox-picker';

export function createLayerPicker(
  defaultLayers: readonly string[],
  onLayersChanged: (layers: LayerInput<any>[]) => void
) {
  let selectedLayers: readonly LayerInput<any>[] = defaultLayers;
  let layerOrder: LayerInput<any>[] = [...defaultLayers];

  function changeLayer(name: string, checked: boolean): void {
    if (checked && !layerOrder.includes(name)) {
      const following = defaultLayers.slice(defaultLayers.indexOf(name) + 1)
        .find(layer => layerOrder.includes(layer));
      const index = following === undefined ? layerOrder.length : layerOrder.indexOf(following);
      layerOrder.splice(index, 0, name);
    }

    // Keep unchecked layers in the order so re-enabling them restores their positions.
    const next = layerOrder.filter(layer => layer === name ? checked : selectedLayers.includes(layer));
    selectedLayers = next;
    onLayersChanged(next);
  }

  const picker = createCheckboxPicker(
    'detail-layer-picker',
    {
      title: 'Active Layers',
      tooltip: 'Choose which built-in layers the chart draws. Your choices update the generated markup.',
      guide: { id: 'custom-layers', label: 'Layers guide' }
    },
    defaultLayers.map(value => ({ value })),
    changeLayer
  );
  picker.element.classList.add('layer-picker');

  return {
    ...picker,
    sync(layers?: readonly LayerInput<any>[]) {
      const next = layers ?? defaultLayers;
      if (next !== selectedLayers) {
        selectedLayers = next;
        layerOrder = [...next];
      }
      picker.sync(value => selectedLayers.includes(value));
    }
  };
}

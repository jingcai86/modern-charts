import type { LayerInput } from '../../../../src/index';

export function createLayerPicker(
  defaultLayers: readonly string[],
  onLayersChanged: (layers: LayerInput<any>[]) => void
) {
  const element = document.createElement('details');
  element.className = 'layer-picker';
  element.innerHTML = `
    <summary id="detail-layer-picker-label" class="layer-picker-trigger">
      Active Layers <span aria-hidden="true">▾</span>
    </summary>
    <fieldset class="layer-picker-options" aria-labelledby="detail-layer-picker-label"></fieldset>
  `;
  const trigger = element.querySelector('summary')!;
  const options = element.querySelector('fieldset')!;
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

  const inputs = defaultLayers.map(name => {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = name;
    checkbox.addEventListener('change', () => changeLayer(name, checkbox.checked));
    const code = document.createElement('code');
    code.setAttribute('translate', 'no');
    code.textContent = name;
    label.append(checkbox, code);
    options.append(label);
    return checkbox;
  });

  element.addEventListener('keydown', event => {
    if (event.key === 'Escape' && element.open) {
      event.preventDefault();
      element.open = false;
      trigger.focus();
    }
  });
  element.addEventListener('focusout', event => {
    if (!(event.relatedTarget instanceof Node) || !element.contains(event.relatedTarget)) {
      element.open = false;
    }
  });

  return {
    element,
    sync(layers?: readonly LayerInput<any>[]) {
      const next = layers ?? defaultLayers;
      if (next !== selectedLayers) {
        selectedLayers = next;
        layerOrder = [...next];
      }
      for (const input of inputs) input.checked = selectedLayers.includes(input.value);
    },
    setDisabled(disabled: boolean) {
      options.disabled = disabled;
    }
  };
}

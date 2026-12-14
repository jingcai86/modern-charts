import type { ChartAttributeSpec } from '../../catalog';
import { studioInterfaceText } from '../../state/interface-language';

/**
 * True when the control's effective value equals the spec's declared library
 * default. Controls at their default get the `is-at-default` class so Studio
 * can color their value: dropdowns, boolean toggles, and slider badges render
 * muted at the default and in amber when set explicitly (see
 * styles/attributes.css). Free-text inputs are never colored. Object defaults
 * are never colored: strict equality cannot judge them reliably and a false
 * "default" hint is worse than none.
 */
function isAtDefaultValue(spec: ChartAttributeSpec, val: any): boolean {
  const def = spec.defaultValue;
  if (val === 'auto' || val === undefined) return def === undefined || def === 'auto';
  if (val === null || def === null) return val === def;
  if (typeof def === 'number') return Number(val) === def;
  if (typeof def === 'boolean') return Boolean(val) === def;
  if (typeof def === 'string') return String(val) === def;
  return false;
}

export function createAttributeControl(
  spec: ChartAttributeSpec,
  options: {
    getAttributeValue: (spec: ChartAttributeSpec) => any;
    setAttributeValue: (spec: ChartAttributeSpec, value: any) => void;
    controlSyncCallbacks: Map<string, () => void>;
  }
): HTMLElement {
  const { getAttributeValue, setAttributeValue: setConfigValue, controlSyncCallbacks } = options;
  const controlCell = document.createElement('div');
  controlCell.className = 'attr-control-cell';

  // Recompute the default-vs-explicit coloring on every value update. User edits
  // must refresh it immediately — the registered sync callback below only runs
  // on external refreshes (presets, undo, programmatic config changes). Only the
  // enumerable controls (dropdown, boolean, slider, color, number) participate;
  // free-text and markup controls are never marked.
  const refreshDefaultStyling = (): void => {
    const colorable =
      spec.control !== 'text' && spec.control !== 'markup';
    controlCell.classList.toggle(
      'is-at-default',
      colorable && isAtDefaultValue(spec, getAttributeValue(spec))
    );
  };
  const setAttributeValue = (targetSpec: ChartAttributeSpec, value: any): void => {
    setConfigValue(targetSpec, value);
    refreshDefaultStyling();
  };

  const currentVal = getAttributeValue(spec);

  if (spec.control === 'boolean') {
    const label = document.createElement('label');
    label.className = 'toggle-switch';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = Boolean(currentVal);
    if (spec.label) {
      checkbox.setAttribute('aria-label', spec.label);
    }
    const stateSpan = document.createElement('span');
    stateSpan.textContent = checkbox.checked ? 'true' : 'false';

    checkbox.addEventListener('change', () => {
      stateSpan.textContent = checkbox.checked ? 'true' : 'false';
      setAttributeValue(spec, checkbox.checked);
    });

    controlSyncCallbacks.set(spec.configPath, () => {
      const v = Boolean(getAttributeValue(spec));
      checkbox.checked = v;
      stateSpan.textContent = v ? 'true' : 'false';
    });

    label.appendChild(checkbox);
    label.appendChild(stateSpan);
    controlCell.appendChild(label);
  } else if (spec.control === 'range') {
    const wrap = document.createElement('div');
    wrap.className = 'attr-range-wrap';
    const range = document.createElement('input');
    range.type = 'range';
    const initNum = Number(currentVal ?? spec.defaultValue);
    range.min = String(
      Number.isFinite(initNum) ? Math.min(spec.min ?? 0, initNum) : (spec.min ?? 0)
    );
    range.max = String(
      Number.isFinite(initNum) ? Math.max(spec.max ?? 100, initNum) : (spec.max ?? 100)
    );
    range.step = String(spec.step ?? 1);
    range.value = String(currentVal ?? spec.defaultValue);

    const valBadge = document.createElement('span');
    valBadge.className = 'attr-range-val';
    valBadge.textContent = String(range.value);

    range.addEventListener('input', () => {
      const num = Number(range.value);
      valBadge.textContent = String(num);
      setAttributeValue(spec, num);
    });

    controlSyncCallbacks.set(spec.configPath, () => {
      const v = getAttributeValue(spec);
      const nextNum = Number(v ?? spec.defaultValue);
      if (Number.isFinite(nextNum)) {
        if (nextNum > Number(range.max)) range.max = String(nextNum);
        if (nextNum < Number(range.min)) range.min = String(nextNum);
      }
      range.value = String(v ?? spec.defaultValue);
      valBadge.textContent = String(range.value);
    });

    wrap.appendChild(range);
    wrap.appendChild(valBadge);
    controlCell.appendChild(wrap);
  } else if (spec.control === 'number') {
    const input = document.createElement('input');
    input.type = 'number';
    if (spec.min !== undefined) input.min = String(spec.min);
    if (spec.max !== undefined) input.max = String(spec.max);
    if (spec.step !== undefined) input.step = String(spec.step);
    input.value =
      currentVal === 'auto' || currentVal === undefined
        ? ''
        : String(currentVal);
    input.placeholder = 'auto';

    input.addEventListener('input', () => {
      const raw = input.value.trim();
      const emptyValue = spec.defaultValue === undefined ? undefined : 'auto';
      const parsed = raw === '' ? emptyValue : Number(raw);
      setAttributeValue(
        spec,
        typeof parsed === 'number' && !Number.isFinite(parsed) ? emptyValue : parsed
      );
    });

    controlSyncCallbacks.set(spec.configPath, () => {
      const v = getAttributeValue(spec);
      input.value = v === 'auto' || v === undefined ? '' : String(v);
    });

    controlCell.appendChild(input);
  } else if (spec.control === 'select') {
    const select = document.createElement('select');
    if (spec.label) {
      select.setAttribute('aria-label', spec.label);
    }
    (spec.options ?? []).forEach((opt) => {
      const optionEl = document.createElement('option');
      optionEl.value = opt.value;
      optionEl.textContent = opt.label;
      if (String(currentVal) === opt.value) {
        optionEl.selected = true;
      }
      select.appendChild(optionEl);
    });

    const syncSelection = () => {
      select.value = String(getAttributeValue(spec));
    };
    select.addEventListener('change', () => {
      setAttributeValue(spec, select.value);
    });
    controlSyncCallbacks.set(spec.configPath, syncSelection);

    controlCell.appendChild(select);
  } else if (spec.control === 'color') {
    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.value = String(currentVal || '#ef4444');
    colorInput.style.width = '44px';
    colorInput.style.height = '30px';
    colorInput.style.border = 'none';
    colorInput.style.background = 'transparent';
    colorInput.style.cursor = 'pointer';

    const hexLabel = document.createElement('span');
    hexLabel.className = 'attr-range-val';
    hexLabel.textContent = colorInput.value;

    colorInput.addEventListener('input', () => {
      hexLabel.textContent = colorInput.value;
      setAttributeValue(spec, colorInput.value);
    });

    controlSyncCallbacks.set(spec.configPath, () => {
      const v = String(getAttributeValue(spec) || '#ef4444');
      colorInput.value = v;
      hexLabel.textContent = v;
    });

    controlCell.appendChild(colorInput);
    controlCell.appendChild(hexLabel);
  } else if (spec.control === 'markup') {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'See markup';
    button.setAttribute('aria-controls', 'detail-html-preview');
    button.addEventListener('click', () => {
      document.getElementById('detail-html-preview')?.focus();
    });
    controlCell.appendChild(button);
  } else {
    const textInput = document.createElement('input');
    textInput.type = 'text';
    textInput.value = String(currentVal ?? '');
    if (spec.configPath === 'i18n.locale') textInput.placeholder = 'Studio language';

    textInput.addEventListener('input', () => {
      const isLocale = spec.configPath === 'i18n.locale';
      const isTimeZone = spec.configPath === 'i18n.timeZone';
      if (isLocale || isTimeZone) {
        const value = textInput.value.trim();
        let validationMessage = '';
        if (value) {
          try {
            if (isLocale) {
              Intl.getCanonicalLocales(value);
            } else {
              new Intl.DateTimeFormat('en-US', { timeZone: value });
            }
          } catch {
            validationMessage = isLocale
              ? 'Enter a valid locale, such as en-US or ar-EG.'
              : 'Enter a valid IANA time zone, such as Europe/Berlin.';
          }
        }
        textInput.setCustomValidity(studioInterfaceText(validationMessage));
        if (validationMessage) {
          textInput.setAttribute('aria-invalid', 'true');
          return;
        }
        textInput.removeAttribute('aria-invalid');
      }
      setAttributeValue(spec, textInput.value);
    });

    controlSyncCallbacks.set(spec.configPath, () => {
      const v = getAttributeValue(spec);
      textInput.value = String(v ?? '');
      textInput.setCustomValidity('');
      textInput.removeAttribute('aria-invalid');
    });

    controlCell.appendChild(textInput);
  }

  // Keep the default-vs-explicit coloring in sync with external refreshes too
  // (the user-edit path already refreshes via the setAttributeValue wrapper).
  const registeredSync = controlSyncCallbacks.get(spec.configPath);
  if (registeredSync) {
    controlSyncCallbacks.set(spec.configPath, () => {
      registeredSync();
      refreshDefaultStyling();
    });
  }
  refreshDefaultStyling();
  return controlCell;
}

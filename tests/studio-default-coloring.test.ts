import { describe, expect, it } from 'vitest';
import { createAttributeControl } from '../apps/studio/pages/chart-detail/attribute-control';
import type { ChartAttributeSpec } from '../apps/studio/catalog';

function setup(specOverrides: Partial<ChartAttributeSpec>, initial?: any) {
  const spec = {
    configPath: 'test.attr',
    attrName: 'test-attr',
    category: 'Chart-Specific' as const,
    control: 'boolean' as const,
    description: 'test',
    defaultValue: true,
    ...specOverrides
  } as ChartAttributeSpec;
  const state = { value: initial === undefined ? spec.defaultValue : initial };
  const controlSyncCallbacks = new Map<string, () => void>();
  const control = createAttributeControl(spec, {
    getAttributeValue: () => state.value,
    setAttributeValue: (_spec, value) => {
      state.value = value;
    },
    controlSyncCallbacks
  });
  return { control, state, controlSyncCallbacks };
}

describe('Studio attribute default-value coloring', () => {
  it('marks boolean controls at the library default and unmarks them when changed', () => {
    const { control } = setup({ control: 'boolean', defaultValue: true });
    expect(control.classList.contains('is-at-default')).toBe(true);

    const checkbox = control.querySelector('input[type="checkbox"]') as HTMLInputElement;

    // A user edit must refresh the coloring immediately — no external sync() call.
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change'));
    expect(control.classList.contains('is-at-default')).toBe(false);

    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));
    expect(control.classList.contains('is-at-default')).toBe(true);
  });

  it('refreshes the coloring through the registered sync callback for external updates', () => {
    const { control, controlSyncCallbacks } = setup({ control: 'boolean', defaultValue: true });
    const sync = controlSyncCallbacks.get('test.attr')!;
    const checkbox = control.querySelector('input[type="checkbox"]') as HTMLInputElement;

    // External refresh path: state changes without a control event.
    checkbox.checked = true;
    sync();
    expect(control.classList.contains('is-at-default')).toBe(true);
  });

  it('marks range and select controls by strict value equality', () => {
    const range = setup({ control: 'range', defaultValue: 5, min: 0, max: 20 }, 5);
    expect(range.control.classList.contains('is-at-default')).toBe(true);
    const rangeSync = range.controlSyncCallbacks.get('test.attr')!;
    range.state.value = 9;
    rangeSync();
    expect(range.control.classList.contains('is-at-default')).toBe(false);
    range.state.value = '5'; // stringly-typed equality still counts as default
    rangeSync();
    expect(range.control.classList.contains('is-at-default')).toBe(true);

    const select = setup(
      {
        control: 'select',
        defaultValue: 'bottom',
        options: [
          { label: 'Bottom', value: 'bottom' },
          { label: 'Top', value: 'top' }
        ]
      },
      'bottom'
    );
    expect(select.control.classList.contains('is-at-default')).toBe(true);
    select.state.value = 'top';
    select.controlSyncCallbacks.get('test.attr')!();
    expect(select.control.classList.contains('is-at-default')).toBe(false);
  });

  it('treats an empty auto number input as the default and never colors object defaults', () => {
    const autoNumber = setup({ control: 'number', defaultValue: undefined }, 'auto');
    expect(autoNumber.control.classList.contains('is-at-default')).toBe(true);
    autoNumber.state.value = 12;
    autoNumber.controlSyncCallbacks.get('test.attr')!();
    expect(autoNumber.control.classList.contains('is-at-default')).toBe(false);

    const objectDefault = setup({ control: 'select', defaultValue: { a: 1 } }, { a: 1 });
    expect(objectDefault.control.classList.contains('is-at-default')).toBe(false);
  });

  it('keeps the wrapped sync callback functional (value still updates the DOM)', () => {
    const { control, controlSyncCallbacks } = setup({ control: 'boolean', defaultValue: true });
    const checkbox = control.querySelector('input[type="checkbox"]') as HTMLInputElement;
    const stateSpan = control.querySelector('.toggle-switch > span') as HTMLElement;
    expect(checkbox.checked).toBe(true);
    expect(stateSpan.textContent).toBe('true');

    // Drive through setAttributeValue + the wrapped sync, as the panel does.
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change'));
    expect(stateSpan.textContent).toBe('false');
    controlSyncCallbacks.get('test.attr')!();
    expect(checkbox.checked).toBe(false);
    expect(control.classList.contains('is-at-default')).toBe(false);
  });
});
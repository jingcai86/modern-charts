import type { GuideId } from '../../guides/types';

const documentsWithPickerDismissal = new WeakSet<Document>();

function wirePickerDismissal(ownerDocument: Document): void {
  if (documentsWithPickerDismissal.has(ownerDocument)) return;
  documentsWithPickerDismissal.add(ownerDocument);

  ownerDocument.addEventListener('pointerdown', event => {
    const path = event.composedPath();
    for (const picker of ownerDocument.querySelectorAll<HTMLDetailsElement>('details.checkbox-picker[open]')) {
      if (!path.includes(picker)) picker.open = false;
    }
  }, { capture: true, passive: true });
}

export function createCheckboxPicker<T extends string>(
  id: string,
  { title, tooltip: tooltipText, guide }: {
    title: string;
    tooltip: string;
    guide: { id: GuideId; label: string };
  },
  choices: readonly { value: T; label?: string; display?: string; title?: string }[],
  onChange: (value: T, checked: boolean) => void
) {
  const element = document.createElement('details');
  element.className = 'checkbox-picker';
  wirePickerDismissal(element.ownerDocument);

  const trigger = document.createElement('summary');
  trigger.id = `${id}-label`;
  trigger.className = 'checkbox-picker-trigger';
  const tooltip = document.createElement('div');
  tooltip.id = `${id}-tooltip`;
  tooltip.className = 'section-info-popover chart-action-tooltip picker-help';
  tooltip.setAttribute('popover', 'hint');
  tooltip.setAttribute('role', 'group');
  tooltip.setAttribute('aria-labelledby', trigger.id);
  const description = document.createElement('p');
  description.id = `${tooltip.id}-description`;
  description.textContent = tooltipText;
  const link = document.createElement('a');
  link.href = `#/guide/${guide.id}`;
  link.textContent = guide.label;
  tooltip.append(description, link);
  trigger.dataset.infoTarget = tooltip.id;
  trigger.setAttribute('aria-describedby', description.id);

  const chevron = document.createElement('span');
  chevron.setAttribute('aria-hidden', 'true');
  chevron.textContent = '▾';
  trigger.append(title, chevron);

  const options = document.createElement('fieldset');
  options.className = 'checkbox-picker-options';
  options.setAttribute('aria-labelledby', trigger.id);
  const inputs = choices.map(({ value, label, display, title }) => {
    const row = document.createElement('label');
    if (title) row.title = title;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = value;
    checkbox.addEventListener('change', () => onChange(value, checkbox.checked));
    const caption = document.createElement(label ? 'span' : 'code');
    caption.setAttribute('translate', 'no');
    caption.textContent = label ?? display ?? value;
    row.append(checkbox, caption);
    options.append(row);
    return { value, checkbox };
  });
  element.append(trigger, options);

  element.addEventListener('keydown', event => {
    if (event.key === 'Escape' && element.open) {
      event.preventDefault();
      trigger.focus();
      element.open = false;
    }
  });
  element.addEventListener('focusout', event => {
    // A label press can blur the previous control before its native click activates the checkbox.
    if (event.relatedTarget instanceof Node && !element.contains(event.relatedTarget)) {
      element.open = false;
    }
  });

  return {
    element,
    tooltip,
    sync(isChecked: (value: T) => boolean) {
      for (const { value, checkbox } of inputs) checkbox.checked = isChecked(value);
    },
    setDisabled(disabled: boolean) {
      options.disabled = disabled;
    }
  };
}

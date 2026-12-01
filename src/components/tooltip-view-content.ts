import type { ChartI18n } from '../core/i18n';
import { replaceTemplatePlaceholders } from '../core/template';
import type { TooltipPayload } from '../core/types';

function formatValue(value: unknown, i18n: ChartI18n): string {
  return typeof value === 'number'
    ? i18n.formatNumber(value, { useGrouping: false })
    : String(value ?? '');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveTemplateValue(
  payload: TooltipPayload,
  key: string,
  i18n: ChartI18n
): string {
  if (key === 'chartType') return String(payload.chartType ?? '');
  if (key === 'target') return String(payload.target ?? '');
  if (key === 'title') return String(payload.title ?? '');
  if (key === 'label') return String(payload.label ?? '');
  if (key === 'seriesId') return String(payload.seriesId ?? '');
  if (key === 'category') return String(payload.category ?? '');
  if (key === 'value') return String(payload.value ?? '');
  if (key === 'formattedValue')
    return payload.formattedValue ?? formatValue(payload.value, i18n);
  if (key === 'color') return String(payload.color ?? '');
  if (key === 'percentage')
    return payload.percentage !== undefined
      ? i18n.formatPercent(payload.percentage / 100, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1
        })
      : '';
  if (key === 'badge') return String(payload.badge ?? '');
  if (
    key.startsWith('datum.') &&
    payload.datum &&
    typeof payload.datum === 'object'
  ) {
    const field = key.slice(6);
    if (
      field !== '__proto__' &&
      field !== 'constructor' &&
      field !== 'prototype' &&
      Object.prototype.hasOwnProperty.call(payload.datum, field)
    ) {
      return String((payload.datum as Record<string, unknown>)[field] ?? '');
    }
  }
  return '';
}

export function interpolateTooltipTemplate(
  template: string,
  payload: TooltipPayload,
  i18n: ChartI18n
): string {
  return replaceTemplatePlaceholders(template, (key) =>
    escapeHtml(resolveTemplateValue(payload, key, i18n))
  );
}

export function buildDefaultTooltipContent(
  payload: TooltipPayload,
  i18n: ChartI18n
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'mc-tooltip-default-content';

  if (payload.items && payload.items.length > 0) {
    for (const item of payload.items) {
      const row = document.createElement('div');
      row.className = 'mc-tooltip-row';
      row.setAttribute('part', 'row');

      const left = document.createElement('span');
      left.className = 'mc-tooltip-row-left';

      if (item.color) {
        const swatch = document.createElement('span');
        swatch.className = 'mc-tooltip-swatch';
        swatch.setAttribute('part', 'swatch');
        swatch.style.background = item.color;
        left.appendChild(swatch);
      }

      const lbl = document.createElement('span');
      lbl.className = 'mc-tooltip-label';
      lbl.setAttribute('part', 'label');
      lbl.textContent = `${item.label}:`;
      left.appendChild(lbl);

      const val = document.createElement('strong');
      val.className = 'mc-tooltip-value';
      val.setAttribute('part', 'value');
      const valText =
        item.formattedValue !== undefined
          ? item.formattedValue
          : formatValue(item.value, i18n);
      val.textContent = item.badge ? `${valText} ${item.badge}` : valText;

      row.append(left, val);
      wrapper.appendChild(row);
    }
  } else if (
    payload.label !== undefined ||
    payload.value !== undefined ||
    payload.formattedValue !== undefined
  ) {
    const row = document.createElement('div');
    row.className = 'mc-tooltip-row';
    row.setAttribute('part', 'row');

    const left = document.createElement('span');
    left.className = 'mc-tooltip-row-left';

    if (payload.color) {
      const swatch = document.createElement('span');
      swatch.className = 'mc-tooltip-swatch';
      swatch.setAttribute('part', 'swatch');
      swatch.style.background = payload.color;
      left.appendChild(swatch);
    }

    if (payload.label) {
      const lbl = document.createElement('span');
      lbl.className = 'mc-tooltip-label';
      lbl.setAttribute('part', 'label');
      lbl.textContent = `${payload.label}:`;
      left.appendChild(lbl);
    }

    const val = document.createElement('strong');
    val.className = 'mc-tooltip-value';
    val.setAttribute('part', 'value');
    val.textContent =
      payload.formattedValue !== undefined
        ? payload.formattedValue
        : formatValue(payload.value, i18n);

    row.append(left, val);
    wrapper.appendChild(row);
  } else if (payload.defaultHtml) {
    wrapper.innerHTML = payload.defaultHtml;
  }

  if (payload.badge) {
    const badgeEl = document.createElement('div');
    badgeEl.className = 'mc-tooltip-badge';
    badgeEl.setAttribute('part', 'badge');
    badgeEl.textContent = payload.badge;
    wrapper.appendChild(badgeEl);
  }

  return wrapper;
}

export function renderStructuredTooltip(
  payload: TooltipPayload,
  headerEl: HTMLElement,
  bodyEl: HTMLElement,
  i18n: ChartI18n
): void {
  const isSoloTitleText =
    Boolean(payload.title) &&
    !payload.label &&
    !payload.color &&
    !payload.badge &&
    !payload.defaultHtml &&
    (!payload.items || payload.items.length === 0) &&
    (payload.value === undefined ||
      String(payload.formattedValue ?? payload.value) === payload.title);

  headerEl.classList.toggle('mc-tooltip-header--solo', isSoloTitleText);

  if (payload.title) {
    headerEl.hidden = false;
    headerEl.textContent = payload.title;
  } else {
    headerEl.hidden = true;
    headerEl.textContent = '';
  }

  bodyEl.replaceChildren();
  if (isSoloTitleText) {
    bodyEl.hidden = true;
  } else {
    bodyEl.hidden = false;
    bodyEl.replaceChildren(buildDefaultTooltipContent(payload, i18n));
  }
}

import { normalizeTooltipPosition } from '../../../../src/components/mc-tooltip';
import type { ChartConfig, ChartMargin } from '../../../../src/index';
import { getLegendMarginSide, getLegendPlacementAlign, isLegendPosition } from '../../../../src/core/legend-layout';
import {
  SVG_ICON_PRESETS,
  getAttributeDisabledReason,
  getAttributeOptionDependency,
  isClearSelectionDisabled,
  syncRelatedAttributes,
  type ChartAttributeSpec,
  type ChartCatalogEntry
} from '../../catalog';
import { getLegendPositionOption } from '../../catalog/legend-position-options';
import {
  buildMarkersForVirtualState,
  type ChartVirtualState
} from '../../state/config-store';
import type { BootstrapFeatures } from '../../utils/bootstrap-code';
import { rememberGuideCallbackSource } from '../../guides/callback-source-registry';
import { formatConfigAsJsObject } from '../../utils/code-sync';
import { setStudioCopyMessage } from '../../state/interface-copy';
import { escapeHtml } from '../../utils/html';
import { getByPath, setByPath } from '../../utils/object-path';
import { getLabelOverrides } from '../../utils/label-config';
import { createAttributeControl } from './attribute-control';
import {
  renderChartActionButton,
  renderResetDefaultButton,
  renderSectionInfoTooltip,
  wireSectionInfoTooltips
} from './section-info';

export interface AttributePanelHandle {
  element: HTMLElement;
  syncAllControls: () => void;
  syncDependentStates: () => void;
  syncMarginControls: () => void;
}

const heatmapExampleColors = ['#312e81', '#2563eb', '#06b6d4', '#14b8a6', '#facc15'];
const heatmapExampleRamp = () => heatmapExampleColors;
rememberGuideCallbackSource(heatmapExampleRamp, `() => ${formatConfigAsJsObject(heatmapExampleColors)}`);

function stripInlineAnnotations(text: string, annotation: RegExp): string {
  const parts = text.split(annotation);
  return parts.map((part, index) => index === parts.length - 1 ? part : part.trimEnd()).join('');
}

function renderCenterLabelBadge(chartTag: string): string {
  const example = `<${chartTag} inner-radius="0.52">
  <mc-label for="center"
    format="{{totalLabel}}&#10;{{formattedTotal}}">
  </mc-label>
</${chartTag}>`;
  return `
    <button type="button" class="attr-html-badge attr-component-badge"
      data-info-target="pie-center-label-info" data-info-click="open"
      aria-describedby="pie-center-label-info" translate="no">&lt;mc-label&gt;</button>
    <div id="pie-center-label-info" class="section-info-popover" popover="hint" role="tooltip">
      <span>Use this HTML in your app with the center layer enabled.</span>
      <pre class="attr-component-example" dir="ltr" translate="no"><code>${escapeHtml(example)}</code></pre>
    </div>
  `;
}

/**
 * Renders the collapsible attribute and config panel with search.
 */
export function createAttributePanel(opts: {
  entry: ChartCatalogEntry;
  config: ChartConfig<any>;
  vState: ChartVirtualState;
  allAttributes: ChartAttributeSpec[];
  getFeatures?: () => Partial<BootstrapFeatures>;
  getActiveLayers?: () => readonly string[];
  getResolvedMargin?: () => ChartMargin | undefined;
  onConfigChanged: () => void;
  onResetDefault: () => void;
  onRandomize?: () => void;
  onClearSelection?: () => void;
}): AttributePanelHandle {
  const {
    entry,
    config,
    vState,
    allAttributes,
    getFeatures,
    getActiveLayers,
    getResolvedMargin,
    onConfigChanged,
    onResetDefault,
    onRandomize,
    onClearSelection
  } = opts;
  type AttributeScope = 'specific' | 'common';
  const specificPaths = new Set(entry.specificAttributes.map((spec) => spec.configPath));
  const scopeFor = (spec: ChartAttributeSpec): AttributeScope =>
    specificPaths.has(spec.configPath) ? 'specific' : 'common';
  const commonCategoryOrder: ChartAttributeSpec['category'][] = [
    'Sizing & Layout',
    'Theme Layer (<mc-theme-layer>)',
    'Universal Label (<mc-label>)',
    'Legend (<mc-legend>)',
    'Tooltip (<mc-tooltip>)',
    'View & Zoom (<mc-view-layer>)',
    'Selection',
    'Marker & Threshold (<mc-marker-layer>)',
    'Animation (<mc-animation-layer>)',
    'Accessibility (<mc-aria-layer>)',
    'Internationalization'
  ];
  const scopes = [
    {
      id: 'specific' as const,
      label: 'Chart-specific'
    },
    {
      id: 'common' as const,
      label: 'Common'
    }
  ].map((scope) => ({
    ...scope,
    specs: allAttributes.filter((spec) => scopeFor(spec) === scope.id)
  }));

  const attributesSection = document.createElement('div');
  attributesSection.className = 'panel-card attributes-panel-card';
  attributesSection.innerHTML = `
    <div class="attributes-section-header">
      <div class="panel-title-group">
        <h2 class="panel-title">Attributes &amp; Config</h2>
        ${renderSectionInfoTooltip(
          `detail-attrs-info-${entry.id}`,
          'More about Attributes & Config',
          `Interactive controls for chart-specific options and shared layers on <code>&lt;${escapeHtml(entry.tagName)}&gt;</code>. Changes update the live chart and HTML markup immediately.`
        )}
        <p class="attr-defaults-note" id="attr-defaults-note-${entry.id}"><span class="attr-swatch attr-swatch-explicit" aria-hidden="true"></span>Non-default (set explicitly)</p>
      </div>
      <div class="attributes-header-actions">
        ${renderChartActionButton({
          id: 'btn-detail-randomize-data',
          label: 'Randomize Data',
          tooltip: 'Replace the chart data with randomized values',
          icon: '🎲',
          primary: true
        })}
        ${renderResetDefaultButton('btn-reset-default-attrs')}
        <input
          type="text"
          id="attr-search-input"
          class="attr-search-input"
          placeholder="Filter attributes..."
          aria-label="Filter attributes"
          aria-controls="attributes-categories-grid"
        />
      </div>
    </div>
    <div class="attributes-accordion-list" id="attributes-categories-grid"></div>
  `;

  const categoriesGrid = attributesSection.querySelector(
    '#attributes-categories-grid'
  ) as HTMLElement;

  const categories = scopes.flatMap((scope) => {
    if (!scope.specs.length) return [];
    const group = document.createElement('section');
    group.className = 'attr-scope-group';
    group.dataset.scope = scope.id;
    group.setAttribute('aria-labelledby', `attr-scope-${scope.id}-title`);
    group.innerHTML = `
      <h3 class="attr-scope-title" id="attr-scope-${scope.id}-title">${scope.label}</h3>
      <div class="attr-scope-categories"></div>
    `;
    categoriesGrid.appendChild(group);
    const container = group.querySelector('.attr-scope-categories') as HTMLElement;
    const names = Array.from(new Set(scope.specs.map((spec) => spec.category)));
    if (scope.id === 'common') {
      const rank = (name: ChartAttributeSpec['category']) => {
        const index = commonCategoryOrder.indexOf(name);
        return index < 0 ? commonCategoryOrder.length : index;
      };
      names.sort((a, b) => rank(a) - rank(b));
    }
    return names.map((name) => ({
      name,
      scope,
      container,
      specs: scope.specs.filter((spec) => spec.category === name)
    }));
  });

  const emptyState = document.createElement('p');
  emptyState.className = 'attr-empty-state';
  emptyState.hidden = true;
  emptyState.setAttribute('role', 'status');
  emptyState.setAttribute('aria-live', 'polite');
  emptyState.textContent = 'No matching attributes.';
  categoriesGrid.appendChild(emptyState);

  const controlSyncCallbacks = new Map<string, () => void>();
  const dependencyRows: Array<{
    row: HTMLElement;
    spec: ChartAttributeSpec;
    controlCell: HTMLElement;
    reasonEl: HTMLElement;
  }> = [];
  let clearSelectionBtn: HTMLButtonElement | undefined;
  const isHeatmapColorScheme = (spec: ChartAttributeSpec) =>
    entry.id === 'heatmap' && spec.configPath === 'colorScheme';

  function syncDependentStates(): void {
    const ctx = {
      chartId: entry.id,
      config,
      vState,
      features: getFeatures?.(),
      activeLayers: getActiveLayers?.()
    };
    for (const item of dependencyRows) {
      const disabledReason = getAttributeDisabledReason(item.spec, ctx);
      const choice = getAttributeOptionDependency(item.spec, ctx);
      if (choice) {
        const select = item.controlCell.querySelector('select');
        if (select) {
          for (const option of select.options) {
            option.disabled = choice.disabledValues.includes(option.value);
          }
          if (choice.disabledValues.includes(select.value)) select.value = choice.fallbackValue;
        }
      }
      const reason = disabledReason ?? choice?.reason;
      const reasonKey = reason?.values
        ? [reason.message, ...reason.values].join(' ')
        : reason?.message;
      if (item.row.dataset.disabledReason === reasonKey) continue;

      const disabled = Boolean(disabledReason);
      item.row.classList.toggle('is-disabled', disabled);
      if (reasonKey) item.row.dataset.disabledReason = reasonKey;
      else delete item.row.dataset.disabledReason;
      if (reason?.values) {
        setStudioCopyMessage(item.reasonEl, reason.message, reason.values);
      } else {
        item.reasonEl.textContent = reason?.message ?? '';
      }
      item.reasonEl.hidden = !reason;
      item.controlCell
        .querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>(
          'input, select, button'
        )
        .forEach((control) => {
          control.disabled = disabled;
          if (reason) {
            control.setAttribute('aria-describedby', item.reasonEl.id);
          } else {
            control.removeAttribute('aria-describedby');
          }
        });
    }
    if (clearSelectionBtn) {
      clearSelectionBtn.disabled = isClearSelectionDisabled(config, ctx.features);
    }
  }

  function getAttributeValue(spec: ChartAttributeSpec): any {
    if (isHeatmapColorScheme(spec)) {
      return typeof config.colorScheme === 'function' ? 'custom' : 'theme';
    }
    if (spec.configPath.startsWith('__')) {
      return (vState as any)[spec.configPath] ?? spec.defaultValue;
    }
    if (spec.configPath === 'tooltip.position') {
      const tooltip = typeof config.tooltip === 'object' ? config.tooltip : undefined;
      return normalizeTooltipPosition(tooltip?.position) ??
        normalizeTooltipPosition(config.tooltipPosition) ??
        spec.defaultValue;
    }
    if (spec.configPath === 'labelOverflow.strategy' && typeof config.labelOverflow === 'string') {
      return config.labelOverflow;
    }
    if (spec.configPath === 'tooltip.enabled' && typeof config.tooltip === 'boolean') {
      return config.tooltip;
    }
    if (spec.configPath === 'outerLabels.enabled' && typeof config.outerLabels === 'boolean') {
      return config.outerLabels;
    }
    if (spec.configPath === 'view.showControls') {
      return config.view?.showControls ?? (config.view !== undefined && config.view.enabled !== false);
    }
    if (spec.configPath.startsWith('legend.')) {
      const legend = config.legend;
      if (spec.configPath === 'legend.enabled' && typeof legend === 'boolean') return legend;
      const options = typeof legend === 'object' ? legend : undefined;
      if (spec.configPath === 'legend.position') {
        return getLegendPositionOption(options?.position, entry.id === 'heatmap' ? options?.align : undefined);
      }
      if (spec.configPath === 'legend.align' && entry.id === 'heatmap') {
        const position = isLegendPosition(options?.position) ? options.position : 'bottom';
        return getLegendPlacementAlign(position, options?.align);
      }
      if (
        spec.configPath.startsWith('legend.padding.') &&
        typeof legend === 'object' &&
        typeof legend?.padding === 'number'
      ) {
        return legend.padding;
      }
    }
    if (spec.configPath === 'selection.enabled') {
      if (typeof config.selection === 'boolean') return config.selection;
      if (
        typeof config.selection === 'object' &&
        config.selection?.enabled !== undefined
      ) {
        return config.selection.enabled;
      }
      if (config.selectable !== undefined) return config.selectable;
    }
    if (spec.configPath === 'selection.mode') {
      if (
        typeof config.selection === 'object' &&
        config.selection?.mode !== undefined
      ) {
        return config.selection.mode;
      }
      if (config.selectionMode !== undefined) return config.selectionMode;
    }
    if (spec.configPath.startsWith('view.controlsPadding.') && typeof config.view?.controlsPadding === 'number') {
      return config.view.controlsPadding;
    }
    if (spec.configPath.startsWith('margin.')) {
      const side = spec.configPath.split('.')[1] as keyof ChartMargin;
      const resolved = getResolvedMargin?.()?.[side];
      if (resolved !== undefined) return resolved;
    }
    const val = getByPath(config, spec.configPath);
    return val !== undefined ? val : spec.defaultValue;
  }

  function setLegendValue(path: string, value: unknown): void {
    const legend = config.legend;
    if (typeof legend === 'boolean') {
      config.legend = { enabled: legend };
    } else if (typeof legend?.padding === 'number' && path.startsWith('legend.padding.')) {
      const p = legend.padding;
      config.legend = { ...legend, padding: { top: p, right: p, bottom: p, left: p } };
    }

    if (entry.id === 'heatmap' && path.startsWith('legend.tickFormat.') && (value === '' || value === undefined)) {
      const format = getByPath(config, 'legend.tickFormat');
      if (!format || typeof format !== 'object') return;
      const options = { ...format };
      delete options[path.split('.')[2]];
      setByPath(config, 'legend.tickFormat', Object.keys(options).length ? options : undefined);
      return;
    }

    if (entry.id === 'heatmap' && path === 'legend.align') {
      // Named slots set their own alignment. Editing alignment switches to the same bare side.
      const position = getByPath(config, 'legend.position');
      setByPath(config, 'legend.position', getLegendMarginSide(isLegendPosition(position) ? position : 'bottom'));
      setByPath(config, path, value);
      controlSyncCallbacks.get('legend.position')?.();
      return;
    }

    if (entry.id === 'heatmap' && path === 'legend.position' && isLegendPosition(value)) {
      const options = typeof config.legend === 'object' && config.legend ? { ...config.legend } : {};
      delete options.align;
      config.legend = { ...options, position: value };
      controlSyncCallbacks.get('legend.align')?.();
      return;
    }

    const clearsLabel =
      entry.id === 'heatmap' && value === '' && (path === 'legend.minLabel' || path === 'legend.maxLabel');
    setByPath(config, path, clearsLabel ? undefined : value);
  }

  function setAttributeValue(spec: ChartAttributeSpec, rawVal: any): void {
    if (spec.configPath.startsWith('labelOverflow.') && typeof config.labelOverflow === 'string') {
      config.labelOverflow = { strategy: config.labelOverflow };
    }

    if (isHeatmapColorScheme(spec)) {
      setByPath(config, 'colorScheme', rawVal === 'custom' ? heatmapExampleRamp : 'theme');
    } else if (spec.configPath.startsWith('__')) {
      (vState as any)[spec.configPath] = rawVal;
      if (spec.configPath === '__labelIconPreset') {
        const iconSvg = SVG_ICON_PRESETS[String(rawVal)];
        const labels = getLabelOverrides(config);
        const index = labels.findIndex(label => !label.target || label.target === 'all');
        const nextLabel = { ...labels[index] };
        if (iconSvg) {
          nextLabel.renderMode = 'foreignObject';
          nextLabel.icon = iconSvg;
          nextLabel.iconPosition = 'start';
        } else {
          delete nextLabel.icon;
        }
        if (index !== -1) {
          labels[index] = nextLabel;
        } else if (iconSvg) {
          labels.unshift({ ...nextLabel, target: 'all' });
        }
        config.labels = labels;
      } else {
        config.markers = buildMarkersForVirtualState(entry, vState);
      }
    } else if (
      spec.configPath === 'i18n.locale' ||
      spec.configPath === 'i18n.timeZone' ||
      spec.configPath === 'i18n.direction'
    ) {
      const value = String(rawVal).trim();
      if (value) {
        setByPath(config, spec.configPath, value);
      } else {
        const i18n = getByPath(config, 'i18n');
        if (i18n && typeof i18n === 'object') {
          delete i18n[spec.configPath.split('.')[1]];
        }
      }
    } else if (spec.configPath === 'tooltip.position' && rawVal === '') {
      delete config.tooltipPosition;
      if (config.tooltip && typeof config.tooltip === 'object') {
        delete config.tooltip.position;
      }
    } else if (
      (spec.configPath === 'labelOverflow.maxWidth' ||
        spec.configPath === 'labelOverflow.maxChars') &&
      Number(rawVal) <= 0
    ) {
      if (config.labelOverflow && typeof config.labelOverflow === 'object') {
        const key = spec.configPath.split('.')[1] as 'maxWidth' | 'maxChars';
        delete (config.labelOverflow as Record<string, any>)[key];
      }
    } else if (spec.configPath.startsWith('legend.')) {
      setLegendValue(spec.configPath, rawVal);
    } else if (spec.configPath.startsWith('view.controlsPadding.')) {
      if (typeof config.view?.controlsPadding === 'number') {
        const p = config.view.controlsPadding;
        config.view = { ...config.view, controlsPadding: { top: p, right: p, bottom: p, left: p } };
      }
      setByPath(config, spec.configPath, rawVal);
    } else if (spec.configPath.startsWith('selection.')) {
      if (typeof config.selection === 'boolean') {
        config.selection = { enabled: config.selection };
      }
      setByPath(config, spec.configPath, rawVal);
    } else if (spec.configPath === 'autoSize') {
      const wasOff = config.autoSize === false;
      setByPath(config, 'autoSize', rawVal);
      // Re-enabling autoSize releases stale manual margins so auto-layout recalculates all 4 sides.
      if (rawVal === true && wasOff && config.margin) {
        delete config.margin;
      }
    } else {
      setByPath(config, spec.configPath, rawVal);
    }

    const syncedPaths = syncRelatedAttributes(spec, rawVal, {
      chartId: entry.id,
      config,
      vState,
      features: getFeatures?.()
    });
    for (const syncedPath of syncedPaths) {
      controlSyncCallbacks.get(syncedPath)?.();
    }
    onConfigChanged();
  }

  categories.forEach(({ name: categoryName, scope, container, specs: specsInCat }, catIdx) => {
    const catDetails = document.createElement('details');
    catDetails.className = 'attr-category-accordion';
    catDetails.dataset.category = categoryName;
    catDetails.dataset.scope = scope.id;
    if (catIdx === 0) {
      catDetails.open = true;
    }

    const isHeatmapColorLegend = entry.id === 'heatmap' && categoryName === 'Legend (<mc-legend>)';
    const cleanCatTitle = isHeatmapColorLegend
      ? 'Color legend'
      : categoryName === 'Chart-Specific'
      ? 'Chart options'
      : stripInlineAnnotations(categoryName, /\(<mc-[a-z0-9-]+>\)/);
    const info = isHeatmapColorLegend
      ? renderSectionInfoTooltip(
          'detail-color-legend-info',
          'More about the heatmap color legend',
          'Use Continuous for a gradient or Discrete for ranges that share a color. The same scale colors both the cells and the legend.'
        )
      : '';
    catDetails.innerHTML = `
      <summary class="attr-category-summary">
        <div class="attr-category-summary-left">
          <span class="attr-chevron" aria-hidden="true">▸</span>
          <span class="attr-category-name">${escapeHtml(cleanCatTitle)}</span>
          ${info}
        </div>
      </summary>
      <div class="attr-list"></div>
    `;

    const attrList = catDetails.querySelector('.attr-list') as HTMLElement;

    specsInCat.forEach((spec) => {
      const row = document.createElement('div');
      row.className = 'attr-row';
      row.dataset.scope = scope.id;
      row.dataset.configPath = spec.configPath;
      const hasCenterLabelBadge = entry.id === 'pie' && spec.configPath === 'centerLabel';
      row.dataset.searchText =
        `${spec.configPath} ${spec.attrName} ${spec.description} ${spec.category}`.toLowerCase() +
        (hasCenterLabelBadge ? ' <mc-label>' : '');

      const cleanAttrBadge = stripInlineAnnotations(spec.attrName, /\/\s*mc-[a-z-]+\[[^[\]]+\]/)
        .replace(/^mc-[a-z-]+\[([^\]]+)\]$/, '$1');
      const displayTitle =
        spec.label ??
        (spec.configPath.startsWith('__')
          ? spec.configPath.replace('__', '')
          : spec.configPath);
      const metaDiv = document.createElement('div');
      metaDiv.className = 'attr-meta';
      metaDiv.innerHTML = `
        <div class="attr-names">
          <span class="attr-config-path">${escapeHtml(displayTitle)}</span>
          <span class="attr-html-badge">${escapeHtml(cleanAttrBadge)}</span>
          ${hasCenterLabelBadge ? renderCenterLabelBadge(entry.tagName) : ''}
        </div>
      `;
      const name = metaDiv.querySelector<HTMLElement>('.attr-config-path')!;
      name.id = `detail-attr-name-${entry.id}-${dependencyRows.length}`;
      name.title = spec.description;
      if (!spec.label) name.dataset.studioLiteral = '';
      if (cleanAttrBadge !== 'config only') {
        metaDiv.querySelector<HTMLElement>('.attr-html-badge')!.dataset.studioLiteral = '';
      }

      const reasonEl = document.createElement('span');
      reasonEl.className = 'attr-disabled-reason';
      reasonEl.id = `detail-attr-reason-${entry.id}-${dependencyRows.length}`;
      reasonEl.hidden = true;
      metaDiv.appendChild(reasonEl);

      const controlCell = createAttributeControl(spec, {
        getAttributeValue,
        setAttributeValue,
        controlSyncCallbacks
      });

      const field = controlCell.querySelector('input, select');
      if (field && !field.hasAttribute('aria-label')) {
        field.setAttribute('aria-labelledby', name.id);
      }

      dependencyRows.push({ row, spec, controlCell, reasonEl });
      row.appendChild(metaDiv);
      row.appendChild(controlCell);
      attrList.appendChild(row);
    });

    if (categoryName === 'Selection') {
      const actionsRow = document.createElement('div');
      actionsRow.className = 'attr-category-actions';
      actionsRow.style.padding = '4px 0 2px';
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.id = 'btn-detail-clear-selection';
      clearBtn.dataset.action = 'clear-selection';
      clearBtn.textContent = 'Clear selection';
      clearBtn.addEventListener('click', () => {
        onClearSelection?.();
      });
      clearSelectionBtn = clearBtn;
      actionsRow.appendChild(clearBtn);
      attrList.appendChild(actionsRow);
    }

    container.appendChild(catDetails);
  });

  const cards = Array.from(categoriesGrid.querySelectorAll<HTMLDetailsElement>(
    '.attr-category-accordion'
  ));
  const searchInput = attributesSection.querySelector(
    '#attr-search-input'
  ) as HTMLInputElement;
  let beforeSearchOpen: Map<HTMLDetailsElement, boolean> | undefined;

  function filterAttributes(): void {
    const query = searchInput.value.trim().toLowerCase();
    if (query && !beforeSearchOpen) {
      beforeSearchOpen = new Map(cards.map((card) => [card, card.open]));
    }
    let hasMatches = false;
    cards.forEach((card) => {
      const rows = Array.from(card.querySelectorAll<HTMLElement>('.attr-row'));
      let cardHasMatches = false;
      rows.forEach((row) => {
        let matches = true;
        if (query) {
          const name = row.querySelector<HTMLElement>('.attr-config-path');
          const searchText = `${row.dataset.searchText} ${name?.textContent ?? ''} ${name?.title ?? ''}`.toLowerCase();
          matches = searchText.includes(query);
        }
        row.hidden = !matches;
        if (matches) cardHasMatches = true;
      });
      card.hidden = !cardHasMatches;
      hasMatches ||= cardHasMatches;
      if (query && cardHasMatches) {
        card.open = true;
      } else if (!query && beforeSearchOpen) {
        card.open = beforeSearchOpen.get(card) ?? card.open;
      }
    });
    if (!query) beforeSearchOpen = undefined;
    categoriesGrid.querySelectorAll<HTMLElement>('.attr-scope-group').forEach((group) => {
      group.hidden = !Array.from(group.querySelectorAll<HTMLDetailsElement>('.attr-category-accordion'))
        .some((card) => !card.hidden);
    });
    emptyState.hidden = hasMatches;
  }

  searchInput.addEventListener('input', filterAttributes);

  attributesSection
    .querySelector('#btn-detail-randomize-data')
    ?.addEventListener('click', () => {
      onRandomize?.();
    });

  attributesSection
    .querySelector('#btn-reset-default-attrs')
    ?.addEventListener('click', onResetDefault);

  wireSectionInfoTooltips(attributesSection);
  syncDependentStates();

  const syncMarginControls = () => {
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      controlSyncCallbacks.get(`margin.${side}`)?.();
    }
  };

  return {
    element: attributesSection,
    syncAllControls: () => {
      controlSyncCallbacks.forEach((syncFn) => syncFn());
      syncDependentStates();
    },
    syncDependentStates,
    syncMarginControls
  };
}

import type { ChartConfig, ChartMargin, LayerInput } from '../../../../src/index';
import { parseColorToRgb } from '../../../../src/core/theme-palette';
import type { ChartAttributeSpec, ChartCatalogEntry } from '../../catalog';
import type { GuideCallbackCompiler } from '../../guides/callback-config';
import { getRememberedGuideCallback } from '../../guides/callback-source-registry';
import { createCopyControl } from '../../guides/guide-code-block';
import { escapeHtml } from '../../utils/html';
import { getGlobalThemeMode, STUDIO_PALETTES } from '../../state/theme';
import { formatBootstrap, parseMarkupBootstrap, type BootstrapFeatures } from '../../utils/bootstrap-code';
import { createCheckboxPicker } from './checkbox-picker';
import { describeLargeHeatmapData, readLargeHeatmapData } from './dense-heatmap';
import { createLayerPicker } from './layer-picker';
import {
  renderSectionInfoTooltip,
  wireSectionInfoTooltips
} from './section-info';
import {
  applyHtmlAttributeToConfig,
  findChartConfigBlock,
  extractTagAttributes,
  generateWebComponentHtmlSnippet,
  parseConfigObjectLiteral,
  restoreSerializedFunctions
} from '../../utils/code-sync';

export interface CodeEditorPanelHandle {
  element: HTMLElement;
  syncFromConfig: (
    config: ChartConfig<any>,
    features?: BootstrapFeatures,
    resolvedMargin?: ChartMargin
  ) => void;
  isEditorFocused: () => boolean;
}

const FEATURE_CHOICES = [
  { value: 'selection', label: 'Item selection' },
  { value: 'csvExport', label: 'CSV export' },
  { value: 'imageExport', label: 'Image export' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'chartState', label: 'Loading & empty overlay' },
  { value: 'tooltip', label: 'Tooltips' }
] as const satisfies readonly { value: keyof BootstrapFeatures; label: string }[];

function validateColorRamp(compile: GuideCallbackCompiler): GuideCallbackCompiler {
  return (source, bindings, path, onError) => {
    const run = compile(source, bindings, path, onError);
    return (...args) => {
      const colors = run(...args);
      if (!Array.isArray(colors) || !colors.length || !colors.every((color) =>
        typeof color === 'string' && parseColorToRgb(color)
      )) {
        throw new TypeError('Return an array of hex, RGB, or HSL colors.');
      }
      return colors;
    };
  };
}

function validateCenterFormatter(compile: GuideCallbackCompiler): GuideCallbackCompiler {
  return (source, bindings, path, onError) => {
    const run = compile(source, bindings, path, onError);
    return (...args) => {
      const text = run(...args);
      if (typeof text !== 'string') throw new TypeError('Return a string for the center label.');
      return text;
    };
  };
}

function isCenterFormatter(path: readonly string[], parent?: Readonly<Record<string, unknown>>): boolean {
  return parent?.target === 'center' &&
    path.length === 3 &&
    path[0] === 'labels' &&
    /^\d+$/.test(path[1]) &&
    path[2] === 'formatter';
}

function hasOuterLabelsEnabled(cfg: ChartConfig<any>): boolean {
  return cfg.outerLabels === true || (typeof cfg.outerLabels === 'object' && cfg.outerLabels?.enabled === true);
}

function isLegendActiveInConfig(cfg: ChartConfig<any>, chartId: string): boolean {
  if (cfg.legend === false) return false;
  if (typeof cfg.legend === 'object' && cfg.legend?.enabled === false) return false;
  if (chartId === 'gauge' && cfg.legend === undefined && !Array.isArray(cfg.data)) {
    return false;
  }
  return true;
}

/**
 * Renders the two-way Web Component HTML Markup and `chart.config` editor.
 */
export function createCodeEditorPanel(opts: {
  entry: ChartCatalogEntry;
  config: ChartConfig<any>;
  features: BootstrapFeatures;
  allAttributes: ChartAttributeSpec[];
  defaultLayers: readonly string[];
  resolvedMargin?: ChartMargin;
  onMarkupEdited: (nextConfig: ChartConfig<any>, features?: BootstrapFeatures) => void;
  onLayersChanged: (layers: LayerInput<any>[]) => void;
  onFeaturesChanged: (features: BootstrapFeatures) => void;
}): CodeEditorPanelHandle {
  const {
    entry,
    config,
    allAttributes,
    defaultLayers,
    resolvedMargin: initialResolvedMargin,
    onMarkupEdited,
    onLayersChanged,
    onFeaturesChanged
  } = opts;
  const isHeatmap = entry.id === 'heatmap';
  const supportsCallbackEditing = isHeatmap || entry.id === 'pie';

  const editorCard = document.createElement('section');
  editorCard.className = 'panel-card';
  editorCard.innerHTML = `
    <div class="panel-header">
      <div class="panel-title-group">
        <h2 class="panel-title">Web Component HTML Markup</h2>
        ${renderSectionInfoTooltip(
          `detail-markup-info-${entry.id}`,
          'More about Web Component HTML Markup',
          `Live-editable Web Component HTML markup. Edit attributes on <code>&lt;${escapeHtml(entry.tagName)}&gt;</code> or any field (including <code>data</code>) inside <code>chart.config</code> — changes reflect on the live chart immediately.`
        )}
      </div>
      <div class="markup-pickers"></div>
    </div>

    <p style="margin:0;font-size:0.8rem;color:#f87171;" id="editor-helper-desc" hidden></p>

    <textarea
      id="detail-html-preview"
      class="config-editor-textarea"
      spellcheck="false"
      aria-label="Live editable Web Component HTML markup"
    ></textarea>
  `;

  const htmlPreviewBox = editorCard.querySelector(
    '#detail-html-preview'
  ) as HTMLTextAreaElement;
  const editorHelperDesc = editorCard.querySelector(
    '#editor-helper-desc'
  ) as HTMLElement;
  const layerPicker = createLayerPicker(defaultLayers, onLayersChanged, entry.id);
  let features = opts.features;
  const featurePicker = createCheckboxPicker(
    'detail-feature-picker',
    {
      title: 'Optional Features',
      tooltip: 'Choose features such as zoom, CSV export, and item selection. Your choices update the chart and its registration code.',
      guide: { id: 'bootstrapping', label: 'Feature Bootstrapping & Lazy Loading guide' }
    },
    FEATURE_CHOICES,
    (feature, checked) => onFeaturesChanged({ ...features, [feature]: checked })
  );
  featurePicker.element.classList.add('feature-picker');
  const pickers = editorCard.querySelector('.markup-pickers')!;
  pickers.append(
    layerPicker.element, layerPicker.tooltip, featurePicker.element, featurePicker.tooltip,
    createCopyControl(htmlPreviewBox.id, 'Copy HTML markup')
  );
  const runButton = document.createElement('button');
  runButton.type = 'button';
  runButton.className = 'guide-reset-btn';
  runButton.textContent = 'Run callback edits';
  runButton.setAttribute('aria-controls', htmlPreviewBox.id);
  runButton.hidden = true;
  if (supportsCallbackEditing) editorHelperDesc.before(runButton);

  let lastSyncedTagAttrs: Map<string, string>;
  let lastInheritedMargin: Partial<ChartMargin> | null = null;
  let editVersion = 0;
  let callbackParser: typeof import('../../guides/callback-config') | undefined;
  const MARGIN_SIDES = ['top', 'right', 'bottom', 'left'] as const;

  function clearConfigError(): void {
    editorHelperDesc.textContent = '';
    editorHelperDesc.hidden = true;
    layerPicker.setDisabled(false);
    featurePicker.setDisabled(false);
  }

  function showEditorError(message: string, heading = 'Waiting for valid chart.config: '): void {
    const detail = document.createElement('span');
    detail.setAttribute('translate', 'no');
    detail.textContent = message;
    editorHelperDesc.replaceChildren(heading, detail);
    editorHelperDesc.hidden = false;
    layerPicker.setDisabled(true);
    featurePicker.setDisabled(true);
  }

  const syncFromConfig = (
    nextCfg: ChartConfig<any>,
    nextFeatures = features,
    resolvedMargin?: ChartMargin
  ): void => {
    editVersion++;
    runButton.hidden = true;
    features = nextFeatures;
    // Include Studio's generated colors and live resolved margins so the snippet
    // always reflects the chart's actual layout while keeping inherited sides clean.
    const inheritedMargin: Partial<ChartMargin> = {};
    let displayMargin: ChartMargin | undefined;
    if (resolvedMargin) {
      displayMargin = {
        top: resolvedMargin.top,
        right: resolvedMargin.right,
        bottom: resolvedMargin.bottom,
        left: resolvedMargin.left
      };
      for (const side of MARGIN_SIDES) {
        if (nextCfg.margin?.[side] === undefined) {
          inheritedMargin[side] = resolvedMargin[side];
        }
      }
      lastInheritedMargin = Object.keys(inheritedMargin).length > 0 ? inheritedMargin : null;
    } else {
      lastInheritedMargin = null;
    }
    const snippetConfig: ChartConfig<any> = {
      ...nextCfg,
      ...(nextCfg.palette === 'neutral' && !nextCfg.colors?.length
        ? { colors: STUDIO_PALETTES.neutral }
        : {}),
      ...(displayMargin ? { margin: displayMargin } : {})
    };
    const generatedData = isHeatmap ? describeLargeHeatmapData(snippetConfig.data) : undefined;
    const nextSnippet = generateWebComponentHtmlSnippet(
      entry,
      generatedData ? { ...snippetConfig, data: undefined } : snippetConfig,
      getGlobalThemeMode(),
      formatBootstrap(entry.id, features),
      supportsCallbackEditing ? (callback) => {
        if (isHeatmap && callback !== snippetConfig.colorScheme) return undefined;
        return getRememberedGuideCallback(callback)?.source;
      } : undefined,
      { ...generatedData, imageExport: features.imageExport }
    );
    htmlPreviewBox.value = nextSnippet;
    lastSyncedTagAttrs = extractTagAttributes(nextSnippet, entry.tagName);
    layerPicker.sync(nextCfg.layers, {
      hasMarkers: Boolean(nextCfg.markers?.length),
      hasOuterLabels: hasOuterLabelsEnabled(nextCfg),
      hasLegend: isLegendActiveInConfig(nextCfg, entry.id)
    });
    featurePicker.sync(feature => features[feature]);
    clearConfigError();
  };

  syncFromConfig(config, features, initialResolvedMargin);

  function applyMarkup(compileCallback?: GuideCallbackCompiler): void {
    const version = ++editVersion;
    const rawMarkup = htmlPreviewBox.value;
    runButton.hidden = true;
    let nextCfg: ChartConfig<any> = { ...config };
    try {
      const configBlock = callbackParser
        ? callbackParser.findGuideConfigBlock(rawMarkup)
        : findChartConfigBlock(rawMarkup);
      if (configBlock === null && /\bchart\.config\s*=/.test(rawMarkup)) {
        throw new SyntaxError('Expected a complete config object');
      }
      if (configBlock !== null) {
        if (callbackParser) {
          const result = callbackParser.parseGuideConfig(configBlock.literal, config, {
            allowCallback: isHeatmap
              ? (path) => path.length === 1 && path[0] === 'colorScheme'
              : isCenterFormatter,
            compileCallback,
            onCallbackError: (error) => {
              if (editorCard.isConnected) showEditorError(error instanceof Error ? error.message : 'Could not run callback edits');
            }
          });
          if (result.hasPendingCallbacks) {
            editorHelperDesc.hidden = true;
            layerPicker.setDisabled(true);
            featurePicker.setDisabled(true);
            runButton.hidden = false;
            return;
          }
          nextCfg = result.config;
        } else {
          nextCfg = restoreSerializedFunctions(parseConfigObjectLiteral(configBlock.literal), config);
        }
        if (isHeatmap) {
          const data = readLargeHeatmapData(rawMarkup.slice(configBlock.end), config.data);
          if (data !== undefined || nextCfg.data === undefined) nextCfg.data = data ?? config.data;
        }
        // Treat previewed auto-resolved margin sides as inherited unless the user edited them.
        if (
          lastInheritedMargin &&
          nextCfg.margin &&
          typeof nextCfg.margin === 'object'
        ) {
          const explicitMargin: Partial<ChartMargin> = { ...nextCfg.margin };
          for (const side of MARGIN_SIDES) {
            if (
              lastInheritedMargin[side] !== undefined &&
              explicitMargin[side] === lastInheritedMargin[side]
            ) {
              delete explicitMargin[side];
            }
          }
          if (Object.keys(explicitMargin).length === 0) {
            delete nextCfg.margin;
          } else {
            nextCfg.margin = explicitMargin;
          }
        }
        // Treat the generated array as inherited unless the user edits its colors.
        if (
          config.palette === 'neutral' &&
          !config.colors?.length &&
          Array.isArray(nextCfg.colors) &&
          nextCfg.colors.length === STUDIO_PALETTES.neutral.length &&
          nextCfg.colors.every((color, index) => color === STUDIO_PALETTES.neutral[index])
        ) {
          delete nextCfg.colors;
        }
      }
    } catch (error) {
      if (supportsCallbackEditing && !callbackParser && (rawMarkup.includes('=>') || /\bfunction\b/.test(rawMarkup))) {
        void import('../../guides/callback-config').then((parser) => {
          if (version !== editVersion || !editorCard.isConnected) return;
          callbackParser = parser;
          applyMarkup();
        }).catch((loadError: unknown) => {
          if (version === editVersion && editorCard.isConnected) {
            showEditorError(loadError instanceof Error ? loadError.message : 'Could not read callback edits');
          }
        });
        return;
      }
      showEditorError(error instanceof Error ? error.message : 'Syntax error');
      return;
    }

    const currentTagAttrs = extractTagAttributes(rawMarkup, entry.tagName);
    for (const [attrName, attrVal] of currentTagAttrs) {
      if (attrName === 'id') continue;
      if (lastSyncedTagAttrs.get(attrName) !== attrVal) {
        applyHtmlAttributeToConfig(nextCfg, attrName, attrVal, allAttributes);
      }
    }
    if (lastSyncedTagAttrs.has('loading') && !currentTagAttrs.has('loading')) {
      delete nextCfg.loading;
    }
    if (nextCfg.layers !== undefined && !Array.isArray(nextCfg.layers)) {
      showEditorError('layers must be an array');
      return;
    }
    let nextFeatures: BootstrapFeatures | undefined;
    try {
      nextFeatures = parseMarkupBootstrap(rawMarkup, entry.id);
    } catch (err) {
      showEditorError(err instanceof Error ? err.message : 'Syntax error', 'Waiting for valid chart registration: ');
      return;
    }
    lastSyncedTagAttrs = currentTagAttrs;
    layerPicker.sync(nextCfg.layers, {
      hasMarkers: Boolean(nextCfg.markers?.length),
      hasOuterLabels: hasOuterLabelsEnabled(nextCfg),
      hasLegend: isLegendActiveInConfig(nextCfg, entry.id)
    });
    if (nextFeatures) {
      features = nextFeatures;
      featurePicker.sync(feature => features[feature]);
    }
    clearConfigError();
    onMarkupEdited(nextCfg, nextFeatures);
  }

  htmlPreviewBox.addEventListener('input', () => applyMarkup());
  runButton.addEventListener('click', async () => {
    const version = editVersion;
    runButton.disabled = true;
    htmlPreviewBox.focus();
    try {
      const { loadGuideCallbackCompiler } = await import('../../guides/callback-runtime');
      const compile = await loadGuideCallbackCompiler();
      if (version === editVersion && editorCard.isConnected) {
        applyMarkup(isHeatmap ? validateColorRamp(compile) : validateCenterFormatter(compile));
      }
    } catch (error) {
      if (version === editVersion && editorCard.isConnected) {
        showEditorError(error instanceof Error ? error.message : 'Could not run callback edits');
      }
    } finally {
      runButton.disabled = false;
    }
  });

  wireSectionInfoTooltips(editorCard);

  return {
    element: editorCard,
    syncFromConfig,
    isEditorFocused: () => document.activeElement === htmlPreviewBox
  };
}

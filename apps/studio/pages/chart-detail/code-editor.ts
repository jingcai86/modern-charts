import type { ChartConfig, LayerInput } from '../../../../src/index';
import type { ChartAttributeSpec, ChartCatalogEntry } from '../../catalog';
import { escapeHtml } from '../../utils/html';
import { getGlobalThemeMode, STUDIO_PALETTES } from '../../state/theme';
import { formatBootstrap, parseMarkupBootstrap, type BootstrapFeatures } from '../../utils/bootstrap-code';
import { createCheckboxPicker } from './checkbox-picker';
import { createLayerPicker } from './layer-picker';
import {
  renderChartActionButton,
  renderSectionInfoTooltip,
  wireSectionInfoTooltips
} from './section-info';
import {
  applyHtmlAttributeToConfig,
  extractChartConfigBlock,
  extractTagAttributes,
  generateWebComponentHtmlSnippet,
  parseConfigObjectLiteral,
  restoreSerializedFunctions
} from '../../utils/code-sync';

export interface CodeEditorPanelHandle {
  element: HTMLElement;
  syncFromConfig: (config: ChartConfig<any>, features?: BootstrapFeatures) => void;
}

const FEATURE_CHOICES = [
  { value: 'selection', label: 'Item selection' },
  { value: 'csvExport', label: 'CSV export' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'chartState', label: 'Loading & empty overlay' },
  { value: 'tooltip', label: 'Tooltips' }
] as const satisfies readonly { value: keyof BootstrapFeatures; label: string }[];

/**
 * Renders the two-way Web Component HTML Markup and `chart.config` editor.
 */
export function createCodeEditorPanel(opts: {
  entry: ChartCatalogEntry;
  config: ChartConfig<any>;
  features: BootstrapFeatures;
  allAttributes: ChartAttributeSpec[];
  defaultLayers: readonly string[];
  onMarkupEdited: (nextConfig: ChartConfig<any>, features?: BootstrapFeatures) => void;
  onLayersChanged: (layers: LayerInput<any>[]) => void;
  onFeaturesChanged: (features: BootstrapFeatures) => void;
  onRandomizeData: () => void;
  onResetDefault: () => void;
}): CodeEditorPanelHandle {
  const {
    entry,
    config,
    allAttributes,
    defaultLayers,
    onMarkupEdited,
    onLayersChanged,
    onFeaturesChanged,
    onRandomizeData,
    onResetDefault
  } = opts;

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
      <div class="markup-actions">
        ${renderChartActionButton({
          id: 'btn-editor-randomize-data',
          label: 'Randomize Data',
          tooltip: 'Replace the chart data with randomized values',
          icon: '🎲',
          primary: true
        })}
        ${renderChartActionButton({
          id: 'btn-reset-config',
          label: 'Reset Default',
          tooltip: 'Restore default chart settings and sample data',
          icon: '↺'
        })}
      </div>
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
  const layerPicker = createLayerPicker(defaultLayers, onLayersChanged);
  let features = opts.features;
  const featurePicker = createCheckboxPicker(
    'detail-feature-picker', 'Optional Features', FEATURE_CHOICES,
    (feature, checked) => onFeaturesChanged({ ...features, [feature]: checked })
  );
  featurePicker.element.classList.add('feature-picker');
  editorCard.querySelector('.markup-pickers')!.append(layerPicker.element, featurePicker.element);
  editorCard.querySelector('#btn-editor-randomize-data')!.addEventListener('click', onRandomizeData);
  editorCard.querySelector('#btn-reset-config')!.addEventListener('click', onResetDefault);
  let lastSyncedTagAttrs: Record<string, string> = {};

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

  const syncFromConfig = (nextCfg: ChartConfig<any>, nextFeatures = features): void => {
    features = nextFeatures;
    // Include Studio's generated colors so the snippet works as a standalone example.
    const snippetConfig = nextCfg.palette === 'neutral' && !nextCfg.colors?.length
      ? { ...nextCfg, colors: STUDIO_PALETTES.neutral }
      : nextCfg;
    const nextSnippet = generateWebComponentHtmlSnippet(
      entry,
      snippetConfig,
      getGlobalThemeMode(),
      formatBootstrap(entry.id, features)
    );
    htmlPreviewBox.value = nextSnippet;
    lastSyncedTagAttrs = extractTagAttributes(nextSnippet, entry.tagName);
    layerPicker.sync(nextCfg.layers);
    featurePicker.sync(feature => features[feature]);
    clearConfigError();
  };

  syncFromConfig(config);

  htmlPreviewBox.addEventListener('input', () => {
    const rawMarkup = htmlPreviewBox.value;
    const configBlock = extractChartConfigBlock(rawMarkup);
    if (configBlock === null && /\bchart\.config\s*=/.test(rawMarkup)) {
      showEditorError('Expected a complete config object');
      return;
    }
    const currentTagAttrs = extractTagAttributes(rawMarkup, entry.tagName);

    let nextCfg: ChartConfig<any> = { ...config };

    if (configBlock !== null) {
      try {
        nextCfg = restoreSerializedFunctions(parseConfigObjectLiteral(configBlock), config);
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
      } catch (err: any) {
        showEditorError(err?.message ?? 'Syntax error');
        return;
      }
    }

    for (const [attrName, attrVal] of Object.entries(currentTagAttrs)) {
      if (attrName === 'id') continue;
      if (lastSyncedTagAttrs[attrName] !== attrVal) {
        applyHtmlAttributeToConfig(nextCfg, attrName, attrVal, allAttributes);
      }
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
    layerPicker.sync(nextCfg.layers);
    if (nextFeatures) {
      features = nextFeatures;
      featurePicker.sync(feature => features[feature]);
    }
    clearConfigError();
    onMarkupEdited(nextCfg, nextFeatures);
  });

  wireSectionInfoTooltips(editorCard);

  return {
    element: editorCard,
    syncFromConfig
  };
}

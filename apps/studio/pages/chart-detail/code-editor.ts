import type { ChartConfig, LayerInput } from '../../../../src/index';
import type { ChartAttributeSpec, ChartCatalogEntry } from '../../catalog';
import { escapeHtml } from '../../utils/html';
import { getGlobalThemeMode, STUDIO_PALETTES } from '../../state/theme';
import { createLayerPicker } from './layer-picker';
import {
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
  syncFromConfig: (config: ChartConfig<any>) => void;
}

/**
 * Renders the two-way Web Component HTML Markup and `chart.config` editor.
 */
export function createCodeEditorPanel(opts: {
  entry: ChartCatalogEntry;
  config: ChartConfig<any>;
  allAttributes: ChartAttributeSpec[];
  defaultLayers: readonly string[];
  onMarkupEdited: (nextConfig: ChartConfig<any>) => void;
  onLayersChanged: (layers: LayerInput<any>[]) => void;
}): CodeEditorPanelHandle {
  const {
    entry,
    config,
    allAttributes,
    defaultLayers,
    onMarkupEdited,
    onLayersChanged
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
  editorCard.querySelector('.panel-header')!.append(layerPicker.element);
  let lastSyncedTagAttrs: Record<string, string> = {};

  function clearConfigError(): void {
    editorHelperDesc.textContent = '';
    editorHelperDesc.hidden = true;
    layerPicker.setDisabled(false);
  }

  function showConfigError(message: string): void {
    const detail = document.createElement('span');
    detail.setAttribute('translate', 'no');
    detail.textContent = message;
    editorHelperDesc.replaceChildren('Waiting for valid chart.config: ', detail);
    editorHelperDesc.hidden = false;
    layerPicker.setDisabled(true);
  }

  const syncFromConfig = (nextCfg: ChartConfig<any>): void => {
    // Include Studio's generated colors so the snippet works as a standalone example.
    const snippetConfig = nextCfg.palette === 'neutral' && !nextCfg.colors?.length
      ? { ...nextCfg, colors: STUDIO_PALETTES.neutral }
      : nextCfg;
    const nextSnippet = generateWebComponentHtmlSnippet(
      entry,
      snippetConfig,
      getGlobalThemeMode()
    );
    htmlPreviewBox.value = nextSnippet;
    lastSyncedTagAttrs = extractTagAttributes(nextSnippet, entry.tagName);
    layerPicker.sync(nextCfg.layers);
    clearConfigError();
  };

  syncFromConfig(config);

  htmlPreviewBox.addEventListener('input', () => {
    const rawMarkup = htmlPreviewBox.value;
    const configBlock = extractChartConfigBlock(rawMarkup);
    if (configBlock === null && /\bchart\.config\s*=/.test(rawMarkup)) {
      showConfigError('Expected a complete config object');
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
        showConfigError(err?.message ?? 'Syntax error');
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
      showConfigError('layers must be an array');
      return;
    }
    lastSyncedTagAttrs = currentTagAttrs;
    layerPicker.sync(nextCfg.layers);
    clearConfigError();
    onMarkupEdited(nextCfg);
  });

  wireSectionInfoTooltips(editorCard);

  return {
    element: editorCard,
    syncFromConfig
  };
}

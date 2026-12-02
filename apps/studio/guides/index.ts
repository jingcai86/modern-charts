import {
  registerModernCharts,
  type MCBaseChart,
  type ThemeModePreference
} from '../../../src/index';
import { STUDIO_BOOTSTRAP_OPTIONS } from '../chart-loader';
import { renderGuideHeader } from './shared';
import { renderCustomLayersGuide } from './custom-layers';
import { renderThemesGuide } from './themes';
import { renderD3Guide } from './d3';
import { renderCustomLabelsGuide } from './custom-labels';
import { renderTooltipsGuide } from './tooltips';
import { renderTruncationGuide } from './truncation';
import { renderEventsGuide } from './events';
import { renderAccessibilityGuide } from './accessibility';
import { renderAutoSizeGuide } from './auto-size';
import { renderSsrGuide } from './ssr';
import { renderI18nGuide } from './i18n';
import { renderDynamicUpdatesGuide } from './dynamic-updates';
import { renderChartStateGuide } from './chart-state';
import { renderPatternsGuide } from './patterns';
import { renderViewZoomGuide } from './view-zoom';
import { renderCsvExportGuide } from './csv-export';
import { renderImageExportGuide } from './image-export';
import { renderSelectionGuide } from './selection';
import { renderBootstrappingGuide } from './bootstrapping';
import { renderWebGLGuide } from './webgl';
import type { GuideId } from './types';

export { GUIDES_CATALOG, type GuideId, type GuideMeta } from './types';

export function renderGuidePage(
  root: HTMLElement,
  guideId: GuideId,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const body = document.createElement('div');
  body.className = 'guide-body-stack';
  root.replaceChildren(renderGuideHeader(guideId), body);
  if (guideId !== 'bootstrapping') {
    void registerModernCharts(STUDIO_BOOTSTRAP_OPTIONS);
  }

  switch (guideId) {
    case 'layers':
      return renderCustomLayersGuide(body, themeMode);
    case 'themes':
      return renderThemesGuide(body, themeMode);
    case 'd3':
      return renderD3Guide(body, themeMode);
    case 'custom-labels':
      return renderCustomLabelsGuide(body, themeMode);
    case 'tooltips':
      return renderTooltipsGuide(body, themeMode);
    case 'truncation':
      return renderTruncationGuide(body, themeMode);
    case 'events':
      return renderEventsGuide(body, themeMode);
    case 'accessibility':
      return renderAccessibilityGuide(body, themeMode);
    case 'auto-size':
      return renderAutoSizeGuide(body, themeMode);
    case 'ssr':
      return renderSsrGuide(body, themeMode);
    case 'i18n':
      return renderI18nGuide(body, themeMode);
    case 'dynamic-updates':
      return renderDynamicUpdatesGuide(body, themeMode);
    case 'chart-state':
      return renderChartStateGuide(body, themeMode);
    case 'patterns':
      return renderPatternsGuide(body, themeMode);
    case 'view-zoom':
      return renderViewZoomGuide(body, themeMode);
    case 'csv-export':
      return renderCsvExportGuide(body, themeMode);
    case 'image-export':
      return renderImageExportGuide(body, themeMode);
    case 'selection':
      return renderSelectionGuide(body, themeMode);
    case 'bootstrapping':
      return renderBootstrappingGuide(body, themeMode);
    case 'webgl':
      return renderWebGLGuide(body, themeMode);
  }
}

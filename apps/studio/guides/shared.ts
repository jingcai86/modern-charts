import { escapeHtml } from '../utils/html';
import { GUIDE_INTRODUCTIONS } from './introductions';
import { GUIDES_CATALOG, type GuideId } from './types';

export { escapeHtml } from '../utils/html';

export { createCodeBlock } from './guide-code-block';
export { createLiveCodeEditor, createLiveConfigEditor } from './guide-live-editor';
export type { LiveCodeEditorHandle, LiveCodeEditorOptions, LiveConfigEditorHandle, LiveConfigEditorOptions } from './guide-live-editor';
export { createLiveCssEditor, createLiveHtmlEditor, sanitizeChartChildren } from './guide-markup-editors';
export type { LiveCssEditorOptions, LiveHtmlEditorOptions, ParsedSafeChartMarkup } from './guide-markup-editors';

// ============================================================================
// Guide Hero Header
// ============================================================================
export function renderGuideHeader(activeId: GuideId): HTMLElement {
  const meta = GUIDES_CATALOG.find((g) => g.id === activeId)!;
  const header = document.createElement('section');
  header.className = 'guide-hero';
  const featureDefault = meta.featureDefault === undefined
    ? ''
    : ` <a href="#/guide/bootstrapping" class="guide-hero-feature-default guide-hero-feature-default--${meta.featureDefault ? 'on' : 'off'}" title="Open Feature Bootstrapping & Lazy Loading guide">Default bootstrap included: <code>${meta.featureDefault}</code> ↗</a>`;

  header.innerHTML = `
    <div class="guide-hero-copy">
      <h1 class="guide-hero-title">${meta.icon} ${escapeHtml(meta.title)}${featureDefault}</h1>
      <p class="guide-hero-summary">${escapeHtml(GUIDE_INTRODUCTIONS[activeId])}</p>
    </div>
  `;
  return header;
}

import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { renderCustomLabelsGuide } from './custom-labels';
import { renderLabelCssGuide } from './labels-css';
import { appendLabelOverflowExample } from './custom-labels-overflow';
import { appendGuideTabs } from './guide-tabs';
import { renderLabelsConfigGuide } from './labels-config';
import { renderHtmlLabelsGuide } from './labels-html';
import { renderLabelsOverview } from './labels-overview';
import { renderTruncationGuide } from './truncation';

export function renderLabelsGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference,
  initialTab?: string
): MCBaseChart<any>[] {
  const overview = document.createElement('div');
  const overflow = document.createElement('div');
  const config = document.createElement('div');
  const html = document.createElement('div');
  const css = document.createElement('div');
  const customization = document.createElement('div');

  const charts = [
    renderLabelsOverview(overview, themeMode),
    ...renderTruncationGuide(overflow, themeMode),
    appendLabelOverflowExample(overflow, themeMode),
    ...renderLabelsConfigGuide(config, themeMode),
    ...renderHtmlLabelsGuide(html, themeMode),
    ...renderLabelCssGuide(css, themeMode),
    ...renderCustomLabelsGuide(customization, themeMode)
  ];

  appendGuideTabs(container, {
    name: 'Labels',
    initialTab,
    legacyIds: {},
    tabs: [
      { id: 'overview', label: 'Overview', cards: [...overview.children] as HTMLElement[] },
      { id: 'overflow', label: 'Overflowing Text', cards: [...overflow.children] as HTMLElement[] },
      { id: 'config', label: 'Config', group: 'api', cards: [...config.children] as HTMLElement[] },
      { id: 'html', label: 'HTML Templates', group: 'api', cards: [...html.children] as HTMLElement[] },
      { id: 'css', label: 'CSS', group: 'api', cards: [...css.children] as HTMLElement[] },
      { id: 'customization', label: 'Custom Labels', cards: [...customization.children] as HTMLElement[] }
    ]
  });
  return charts;
}

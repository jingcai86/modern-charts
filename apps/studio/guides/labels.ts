import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { renderCustomLabelsGuide } from './custom-labels';
import { appendLabelOverflowExample } from './custom-labels-overflow';
import { appendGuideTabs } from './guide-tabs';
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
  const html = document.createElement('div');
  const customization = document.createElement('div');
  renderLabelsOverview(overview);

  const charts = [
    ...renderTruncationGuide(overflow, themeMode),
    appendLabelOverflowExample(overflow, themeMode),
    ...renderHtmlLabelsGuide(html, themeMode),
    ...renderCustomLabelsGuide(customization, themeMode)
  ];

  appendGuideTabs(container, {
    name: 'Labels',
    initialTab,
    legacyIds: {},
    tabs: [
      { id: 'overview', label: 'Overview', cards: [...overview.children] as HTMLElement[] },
      { id: 'overflow', label: 'Truncation & Overflow', cards: [...overflow.children] as HTMLElement[] },
      { id: 'html', label: 'HTML Labels', cards: [...html.children] as HTMLElement[] },
      { id: 'customization', label: 'Custom Labels', cards: [...customization.children] as HTMLElement[] }
    ]
  });
  return charts;
}

import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { appendBrandThemeExample } from './themes-brand';
import { appendColorGenerator } from './themes-color-generator';
import { appendGradientGenerator } from './themes-gradients';
import { appendHeatmapColorsExample } from './themes-heatmap';
import { appendPaletteComparison } from './themes-palettes';

export function renderThemesGuide(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any>[] {
  const explanation = document.createElement('section');
  explanation.className = 'panel-card guide-section';
  explanation.innerHTML = `
    <h2 class="panel-title">Color and Theme are independent</h2>
    <p class="guide-prose">The <strong>Color</strong> menu sets the default chart palette. <strong>Theme</strong> switches Studio and chart surfaces between System, Light, and Dark.</p>
    <p class="guide-prose">The examples below let you override that default with their own palette, custom colors, or gradients.
      Their live editors show the exact chart configuration. Change <code>palette</code> for design-system colors or Neutral grayscale,
      <code>themeMode</code> for appearance, and <code>colors</code> or <code>theme</code> for custom styling.</p>
  `;
  container.appendChild(explanation);

  const paletteCharts = appendPaletteComparison(container, themeMode);
  const colorChart = appendColorGenerator(container, themeMode);
  const gradientChart = appendGradientGenerator(container, themeMode);
  const brandChart = appendBrandThemeExample(container);
  const heatmapChart = appendHeatmapColorsExample(container, themeMode);

  // Theme Token Table
  const tokenCard = document.createElement('section');
  tokenCard.className = 'panel-card guide-section';
  tokenCard.innerHTML = `
    <h2 class="panel-title">ChartTheme Token Reference</h2>
    <div class="guide-table-wrap">
      <table class="guide-table">
        <thead><tr><th>Token</th><th>Type</th><th>Controls</th></tr></thead>
        <tbody>
          <tr><td><code>palette</code></td><td><code>'shadcn' | 'material' | 'bootstrap' | 'antd' | string</code></td><td>20-color built-in palette name or a seed color string such as <code>'#2563eb'</code> for a generated light-to-dark ramp.</td></tr>
          <tr><td><code>colors</code></td><td><code>string[]</code></td><td>Explicit series color array (e.g. <code>generateColorPalette('#2563eb', 20)</code>). Overrides <code>palette</code>.</td></tr>
          <tr><td><code>gradient</code></td><td><code>boolean | GradientDirection | ChartGradientConfig</code></td><td>Auto-generates directional SVG linear gradients from <code>palette</code>, <code>colors[]</code>, or a seed color — adapting to vertical/horizontal layouts and flipping direction on negative bars (<code>reverseOnNegative: true</code>).</td></tr>
          <tr><td><code>background</code></td><td><code>string</code></td><td>Chart SVG canvas background fill.</td></tr>
          <tr><td><code>textColor</code> / <code>mutedTextColor</code></td><td><code>string</code></td><td>Titles, data labels, and secondary axis tick labels.</td></tr>
          <tr><td><code>fontFamily</code> / <code>fontSize</code></td><td><code>string | number</code></td><td>Base font passed to both SVG labels and <code>@chenglou/pretext</code> measurement.</td></tr>
          <tr><td><code>axisColor</code></td><td><code>string</code></td><td>Axis baselines and tick marks.</td></tr>
          <tr><td><code>gridColor</code> / <code>gridStrokeDasharray</code></td><td><code>string</code></td><td>Gridline stroke color and dash pattern (e.g. <code>'4 4'</code> or <code>'none'</code>).</td></tr>
          <tr><td><code>tooltipBackground</code> / <code>tooltipTextColor</code> / <code>tooltipBorderColor</code></td><td><code>string</code></td><td>Floating interactive tooltip surface styling.</td></tr>
        </tbody>
      </table>
    </div>
  `;
  container.appendChild(tokenCard);

  return [...paletteCharts, colorChart, gradientChart, brandChart, heatmapChart];
}

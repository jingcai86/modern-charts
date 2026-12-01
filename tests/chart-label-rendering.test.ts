import { describe, it, expect, beforeAll } from 'vitest';
import {
  LabelEngine,
  createDefaultTheme,
  MCBarChart,
  MCLabelElement,
  registerModernCharts
} from '../src/index';
import { SAMPLE_BAR_DATA } from '../apps/studio/sample-data';

beforeAll(async () => {
  await registerModernCharts();
});

describe('Universal <mc-label> & @chenglou/pretext LabelEngine (Including <foreignObject> Icons)', () => {
  const theme = createDefaultTheme('dark', 'shadcn');

  it('calculates natural width and wraps multiline text via @chenglou/pretext without DOM reflow', () => {
    const engine = new LabelEngine();
    const single = engine.measure('Revenue', { maxWidth: 200 }, theme);
    expect(single.lineCount).toBe(1);
    expect(single.naturalWidth).toBeGreaterThan(20);

    const multi = engine.measure(
      'Quarterly Infrastructure Throughput Growth Analysis',
      { maxWidth: 95, overflow: 'wrap' },
      theme
    );
    expect(multi.lineCount).toBeGreaterThan(1);
    expect(multi.lines.length).toBe(multi.lineCount);
    expect(multi.boxHeight).toBeGreaterThan(single.boxHeight);

    const truncDefault = engine.measure(
      'Quarterly Infrastructure Throughput Growth Analysis',
      { maxWidth: 95 },
      theme
    );
    expect(truncDefault.truncated).toBe(true);
    expect(truncDefault.lineCount).toBe(1);
    expect(truncDefault.displayText.endsWith('…')).toBe(true);
    expect(truncDefault.width).toBeLessThanOrEqual(95);
  });

  it('renders <foreignObject> containing inline SVG icons and accounts for icon dimensions via @chenglou/pretext', () => {
    const engine = new LabelEngine();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const svgIcon = `<svg class="alert-icon" width="14" height="14" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>`;

    const textOnly = engine.measure('Server Latency', {}, theme);
    const withIcon = engine.measure(
      'Server Latency',
      { icon: svgIcon, iconSize: 14, iconGap: 6 },
      theme
    );
    expect(withIcon.iconExtraWidth).toBe(20);
    expect(withIcon.boxWidth).toBeGreaterThanOrEqual(textOnly.boxWidth + 20);

    const foGroup = engine.renderLabel(
      svg,
      {
        text: 'Server Latency',
        x: 100,
        y: 60,
        type: 'data',
        renderMode: 'foreignObject',
        icon: svgIcon,
        iconSize: 14,
        iconGap: 6
      },
      theme
    );
    expect(foGroup).not.toBeNull();
    const fo = foGroup?.querySelector('foreignObject');
    expect(fo).not.toBeNull();
    expect(fo?.querySelector('.mc-fo-label-icon svg.alert-icon')).not.toBeNull();
    expect(fo?.querySelector('.mc-fo-label-text')?.textContent).toBe(
      'Server Latency'
    );
  });

  it('allows injecting a raw <foreignObject> containing icons via <mc-label> or labelRenderer', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const bar = document.createElement('mc-bar-chart') as MCBarChart;
    bar.setAttribute('width', '600');
    bar.setAttribute('height', '360');
    bar.setAttribute('index-by', 'quarter');
    bar.setAttribute('keys', 'Cloud,Edge');

    const labelConfig = document.createElement('mc-label') as MCLabelElement;
    labelConfig.setAttribute('for', 'all');
    labelConfig.setAttribute('mode', 'foreignObject');
    labelConfig.innerHTML = `
      <template>
        <foreignObject>
          <div class="custom-fo-with-icon">
            <svg class="injected-svg-icon" width="12" height="12" viewBox="0 0 12 12"><rect width="12" height="12"/></svg>
            <b class="fo-universal">{{text}}</b>
          </div>
        </foreignObject>
      </template>
    `;
    bar.appendChild(labelConfig);

    container.appendChild(bar);
    bar.data = SAMPLE_BAR_DATA;

    const allLabels = bar.shadowRoot?.querySelectorAll('.mc-label') ?? [];
    expect(allLabels.length).toBeGreaterThan(5);

    const foLabels =
      bar.shadowRoot?.querySelectorAll('.mc-label foreignObject') ?? [];
    expect(foLabels.length).toBe(allLabels.length);
    expect(
      foLabels[0].querySelector('svg.injected-svg-icon')
    ).not.toBeNull();
    expect(Number(foLabels[0].getAttribute('width'))).toBeGreaterThan(20);

    container.remove();
  });
});

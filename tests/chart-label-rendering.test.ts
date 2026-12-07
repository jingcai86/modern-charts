import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { Window } from 'happy-dom';
import {
  LabelEngine,
  createDefaultTheme,
  MCBarChart,
  MCLabelElement,
  MCPieChart,
  registerModernCharts
} from '../src/index';
import { resolveChartLabelOverrides } from '../src/core/chart-visual-config';
import { SAMPLE_BAR_DATA } from '../apps/testbed/fixtures/sample-data';

beforeAll(async () => {
  await registerModernCharts();
});

afterEach(() => document.body.replaceChildren());

describe('Chart label override resolution', () => {
  it('copies supplied overflow fields and uses the HTML strategy when config is absent', () => {
    const chart = document.createElement('div');
    chart.setAttribute('label-overflow', ' Wrap ');
    const fields = {
      maxWidth: 84,
      maxChars: 9,
      maxLines: 2,
      ellipsis: '',
      maxRotation: 0,
      enableTooltip: false,
      tooltip: false
    };
    const overflow = { strategy: 'wrap-truncate', ...fields } as const;

    expect(resolveChartLabelOverrides(chart, { labelOverflow: overflow })).toStrictEqual([
      { target: 'all', overflow, ...fields }
    ]);
    expect(resolveChartLabelOverrides(chart, {})).toStrictEqual([
      { target: 'all', overflow: { strategy: 'wrap' } }
    ]);
    expect(resolveChartLabelOverrides(chart, { labelOverflow: {} })).toEqual([]);
  });

  it('reads attributes before custom element upgrade and skips unrelated children', async () => {
    const isolated = new Window();
    try {
      const chart = isolated.document.createElement('div') as unknown as HTMLElement;
      chart.innerHTML = `
        <mc-label for="center" mode="foreignObject" max-width="90" max-chars="12"
          color="#fff" bg-color="#000" text-style="text-decoration: underline"
          text-part="center-text"></mc-label>
        <mc-truncate for="arc" strategy="rotate" max-width="70" max-chars="8"
          max-rotation="-30" enable-tooltip="false"></mc-truncate>
        <div for="title"></div>
        <mc-label></mc-label>
        <mc-truncate strategy="invalid"></mc-truncate>
      `;

      expect(resolveChartLabelOverrides(chart, {})).toEqual([
        {
          target: 'center',
          renderMode: 'foreignObject',
          maxWidth: 90,
          maxChars: 12,
          color: '#fff',
          background: '#000',
          textStyle: 'text-decoration: underline',
          textPart: 'center-text'
        },
        {
          target: 'arc',
          overflow: { strategy: 'rotate' },
          maxWidth: 70,
          maxChars: 8,
          maxRotation: -30,
          enableTooltip: false
        },
        { target: 'all' },
        { target: 'all' }
      ]);
    } finally {
      await isolated.happyDOM.close();
    }
  });
});

describe('Chart label text styling', () => {
  function mountBar() {
    const chart = document.createElement('mc-bar-chart') as MCBarChart;
    chart.config = {
      width: 600, height: 360, animate: false,
      indexBy: 'quarter', keys: ['Cloud'], data: SAMPLE_BAR_DATA,
      enableLabels: true
    };
    document.body.append(chart);
    return chart;
  }

  it('uses SVG by default and renders rich markup only for labels with foreignObject mode', () => {
    const chart = mountBar();
    chart.setAttribute('label-mode', 'foreignObject');
    const label = { target: 'data', templateHtml: '<b class="rich-value">{{text}}</b>' } as const;
    const dataLabel = () => chart.shadowRoot!.querySelector('.mc-label--data')!;
    const axisLabel = () => chart.shadowRoot!.querySelector('[data-label-id="x-tick-0"]')!;

    chart.setConfig({ ...chart.config, labels: [label] });
    expect(dataLabel().getAttribute('data-label-mode')).toBe('svg');
    expect(dataLabel().querySelector('text')).not.toBeNull();
    expect(dataLabel().querySelector('foreignObject')).toBeNull();

    chart.setConfig({ ...chart.config, labels: [{ ...label, renderMode: 'foreignObject' }] });
    expect(dataLabel().getAttribute('data-label-mode')).toBe('foreignObject');
    expect(dataLabel().querySelector('foreignObject .rich-value')).not.toBeNull();
    expect(axisLabel().getAttribute('data-label-mode')).toBe('svg');
  });

  it('selects custom rendering by callback and preserves the built-in mode when delegated to defaultRender', () => {
    const chart = mountBar();
    chart.setConfig({
      ...chart.config,
      labelRenderer: (descriptor) => descriptor.type === 'axis-tick' ? '<span class="custom-axis">Axis</span>' : undefined,
      labels: [
        {
          target: 'data',
          renderer: (_descriptor, _measured, defaultRender) => {
            const label = defaultRender();
            label.classList.add('delegated');
            return label;
          }
        },
        { target: 'data', renderMode: 'foreignObject' }
      ]
    });
    const axisLabel = chart.shadowRoot!.querySelector('[data-label-id="x-tick-0"]')!;
    const dataLabel = chart.shadowRoot!.querySelector('.mc-label--data')!;
    expect(axisLabel.getAttribute('data-label-mode')).toBe('custom');
    expect(axisLabel.querySelector('foreignObject .custom-axis')).not.toBeNull();
    expect(dataLabel.getAttribute('data-label-mode')).toBe('foreignObject');
    expect(dataLabel.classList.contains('delegated')).toBe(true);
    expect(dataLabel.querySelector('foreignObject .mc-fo-label-text')).not.toBeNull();
    expect(dataLabel.querySelector('.mc-label')).toBeNull();
  });

  it('applies labels in order between shared overflow and declarative overrides', () => {
    const chart = mountBar();
    const declarativeLabel = document.createElement('mc-label');
    declarativeLabel.setAttribute('for', 'axis-tick');
    declarativeLabel.setAttribute('text-part', 'declarative-axis');
    chart.append(declarativeLabel);

    chart.config = {
      ...chart.config,
      labelOverflow: { maxChars: 20 },
      labels: [
        { target: undefined, fontSize: 13 },
        { target: 'data', textPart: 'first-value' },
        { target: 'data', textPart: 'current-value' },
        { target: 'axis-tick', textPart: 'config-axis' }
      ]
    };

    const overrides = chart.resolveLabelOverrides();
    expect(overrides.map(({ target }) => target)).toEqual(['all', 'all', 'data', 'data', 'axis-tick', 'axis-tick']);
    expect(overrides[0].maxChars).toBe(20);
    const dataText = chart.shadowRoot!.querySelector('.mc-label--data text');
    expect(dataText?.getAttribute('font-size')).toBe('13px');
    expect(dataText?.getAttribute('part')).toBe('current-value');
    expect(chart.shadowRoot!.querySelector('[data-label-id="x-tick-0"] text')?.getAttribute('part')).toBe('declarative-axis');
  });

  it('clears configured label overrides when labels is an empty array', () => {
    const chart = mountBar();
    const baseConfig = chart.config;
    const parts = () => chart.shadowRoot!.querySelector('.mc-label--data text')!.getAttribute('part');

    chart.setConfig({ ...baseConfig, labels: [{ target: 'data', textPart: 'data-value' }] });
    expect(parts()).toBe('data-value');

    chart.setConfig({ ...baseConfig, labels: [] });
    expect(chart.resolveLabelOverrides()).toEqual([]);
    expect(parts()).toBeNull();
  });

  it('reads only labels arrays and skips malformed entries in JSON config', () => {
    const chart = mountBar();
    const baseConfig = chart.config;
    const override = { target: 'data', textPart: 'data-value' };

    chart.setAttribute('config', JSON.stringify({ ...baseConfig, label: override }));
    expect(chart.resolveLabelOverrides()).toEqual([]);

    chart.setAttribute('config', JSON.stringify({ ...baseConfig, labels: override }));
    expect(chart.resolveLabelOverrides()).toEqual([]);

    chart.setAttribute('config', JSON.stringify({ ...baseConfig, labels: [null, 'data', [], override] }));
    expect(chart.resolveLabelOverrides()).toEqual([override]);
  });

  it('applies styles and multiple parts to the selected target and updates them without affecting other labels', () => {
    const chart = mountBar();
    chart.setConfig({
      ...chart.config,
      labels: [{ target: 'data', textStyle: 'fill: rgb(12, 34, 56); font-weight: 700', textPart: 'sales-value emphasized' }]
    });
    const dataText = () => chart.shadowRoot!.querySelector<SVGTextElement>('.mc-label--data text')!;
    const axisText = () => chart.shadowRoot!.querySelector<SVGTextElement>('[data-label-id="x-tick-0"] text')!;
    expect(dataText()).not.toBeNull();
    expect(dataText().style.fill).toBe('rgb(12, 34, 56)');
    expect(dataText().style.fontWeight).toBe('700');
    expect(dataText().getAttribute('part')).toBe('sales-value emphasized');
    expect(axisText()).not.toBeNull();
    expect(axisText().getAttribute('part') ?? '').not.toContain('sales-value');
    expect(axisText().style.fill).not.toBe('rgb(12, 34, 56)');

    chart.setConfig({ ...chart.config, labels: [{ target: 'data', textStyle: 'fill: rgb(90, 80, 70)', textPart: 'updated-value' }] });
    expect(dataText().style.fill).toBe('rgb(90, 80, 70)');
    expect(dataText().getAttribute('part')).toBe('updated-value');
    chart.setConfig({ ...chart.config, labels: [{ target: 'data' }] });
    expect(dataText().style.fill).toBe('');
    expect(dataText().getAttribute('part') ?? '').not.toContain('updated-value');
  });

  it('styles the generated HTML text span while retaining its text and leaving SVG targets alone', () => {
    const chart = mountBar();
    chart.setConfig({ ...chart.config, labels: [{
      target: 'data', renderMode: 'foreignObject', textStyle: 'color: rgb(12, 34, 56); font-weight: 700', textPart: 'html-value'
    }] });
    const label = chart.shadowRoot!.querySelector('.mc-label--data foreignObject .mc-fo-label-text') as HTMLSpanElement;
    expect(label).not.toBeNull();
    expect(label.textContent).toBeTruthy();
    expect(label.style.color).toBe('rgb(12, 34, 56)');
    expect(label.style.fontWeight).toBe('700');
    expect(label.getAttribute('part')).toBe('html-value');
    expect(chart.shadowRoot!.querySelector('[data-label-id="x-tick-0"] text')).not.toBeNull();
  });

  it('reads and updates text-style and text-part from a declarative target override', async () => {
    const chart = mountBar();
    const override = document.createElement('mc-label') as MCLabelElement;
    override.setAttribute('for', 'axis-tick');
    override.setAttribute('text-style', 'fill: rgb(20, 40, 60)');
    override.setAttribute('text-part', 'axis-ticks');
    chart.append(override);
    const tick = () => chart.shadowRoot!.querySelector<SVGTextElement>('[data-label-id="x-tick-0"] text')!;
    await vi.waitFor(() => {
      expect(tick().style.fill).toBe('rgb(20, 40, 60)');
      expect(tick().getAttribute('part')).toBe('axis-ticks');
    });
    override.setAttribute('text-style', 'fill: rgb(60, 40, 20)');
    override.setAttribute('text-part', 'updated-tick');
    await vi.waitFor(() => {
      expect(tick().style.fill).toBe('rgb(60, 40, 20)');
      expect(tick().getAttribute('part')).toBe('updated-tick');
    });
    const data = chart.shadowRoot!.querySelector('.mc-label--data text')!;
    expect(data.getAttribute('part') ?? '').not.toContain('updated-tick');
  });

  it('applies styling to the generated text element for curved pie labels', () => {
    const chart = document.createElement('mc-pie-chart') as MCPieChart;
    chart.config = {
      width: 600, height: 500, animate: false, labelOrientation: 'curved',
      data: [{ id: 'cloud', value: 60 }, { id: 'edge', value: 40 }],
      labels: [{ target: 'arc', textStyle: 'fill: rgb(12, 34, 56)', textPart: 'curved-value' }]
    };
    document.body.append(chart);
    const text = chart.shadowRoot!.querySelector<SVGTextElement>('[data-label-id="arc-label-0"] text')!;
    expect(text?.querySelector('textPath')).not.toBeNull();
    expect(text.style.fill).toBe('rgb(12, 34, 56)');
    expect(text.getAttribute('part')).toBe('curved-value');
    const linkText = chart.shadowRoot!.querySelector('[data-label-id="arc-link-label-0"] text');
    expect(linkText).not.toBeNull();
    expect(linkText!.getAttribute('part') ?? '').not.toContain('curved-value');
  });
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
    const ignoredIcon = engine.measure('Server Latency', { icon: svgIcon }, theme);
    expect(ignoredIcon.boxWidth).toBe(textOnly.boxWidth);
    expect(engine.renderLabel(svg, { text: '', x: 0, y: 0, type: 'data', icon: svgIcon }, theme)).toBeNull();
    const withIcon = engine.measure(
      'Server Latency',
      { renderMode: 'foreignObject', icon: svgIcon, iconSize: 14, iconGap: 6 },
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

  it('renders a raw <foreignObject> containing icons from an explicit <mc-label> template', () => {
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

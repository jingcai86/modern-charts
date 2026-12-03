import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { registerPieChart, type MCPieChart } from '../src/entries/pie';
import { registerSunburstChart, type MCSunburstChart } from '../src/entries/sunburst';
import { installRendererHarness, type RendererTestHarness } from './helpers/renderer-harness';

let harness: RendererTestHarness | undefined;

beforeAll(async () => {
  await registerPieChart({ features: { selection: true } });
  await registerSunburstChart({ features: { selection: true, webgl: true } });
});

afterEach(() => {
  document.body.replaceChildren();
  harness?.restore();
  harness = undefined;
});

function createPie(config: MCPieChart['config'] = {}) {
  const chart = document.createElement('mc-pie-chart') as MCPieChart;
  chart.config = {
    width: 600,
    height: 500,
    animate: false,
    data: [
      { id: 'cloud', label: 'Cloud infrastructure', value: 60 },
      { id: 'storage', label: 'Data storage and backups', value: 40 }
    ],
    ...config
  };
  document.body.append(chart);
  return chart;
}

function curveText(root: ShadowRoot, labelId: string): SVGTextPathElement {
  const textPath = root.querySelector<SVGTextPathElement>(`[data-label-id="${labelId}"] textPath`);
  expect(textPath).not.toBeNull();
  const id = textPath!.getAttribute('href')?.slice(1);
  expect(id).toBeTruthy();
  expect(root.getElementById(id!)?.getAttribute('d')).toMatch(/[aA]/);
  return textPath!;
}

it('uses horizontal Pie/Donut labels by default and reacts to the orientation attribute', () => {
  const chart = createPie({ padAngle: 0 });
  const root = chart.shadowRoot!;
  const transform = () => root.querySelector('[data-label-id="arc-label-0"]')?.getAttribute('transform');
  expect(transform()).not.toContain('rotate');
  chart.setAttribute('label-orientation', 'radial');
  expect(transform()).toContain('rotate(18)');
  chart.setAttribute('label-orientation', 'tangential');
  expect(transform()).toContain('rotate(-72)');

  chart.setAttribute('label-orientation', 'curved');
  expect(curveText(root, 'arc-label-0').textContent).toBe('60%');
  expect(root.querySelector('[data-label-id="arc-link-label-0"] textPath')).toBeNull();
  expect(root.querySelector('.mc-layer--center textPath')).toBeNull();
});

it.each([0, 0.52])('formats and selects curved in-sector labels at inner radius %s', innerRadius => {
  const chart = createPie({
    innerRadius,
    labelOrientation: 'curved',
    labels: [{ target: 'arc', formatter: '{{label}}' }],
    labelOverflow: { strategy: 'truncate', maxChars: 11, enableTooltip: true },
    selection: { enabled: true }
  });
  const root = chart.shadowRoot!;
  const textPath = curveText(root, 'arc-label-0');
  expect(textPath.textContent).toContain('…');
  const label = textPath.closest('.mc-label--interactive')!;
  expect(label.getAttribute('data-full-text')).toBe('Cloud infrastructure');

  const tooltip = vi.fn();
  chart.addEventListener('mc-tooltip-show', tooltip);
  label.dispatchEvent(new MouseEvent('mouseenter'));
  expect(tooltip.mock.calls[0]?.[0].detail.title).toBe('Cloud infrastructure');

  textPath.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(chart.selectedIds).toEqual(['cloud']);
  expect(chart.selectedItems[0].element?.classList.contains('mc-pie-arc')).toBe(true);
  textPath.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(chart.selectedIds).toEqual([]);
});

it.each(['svg', 'webgl'] as const)('renders selectable Sunburst curves with the %s renderer', renderer => {
  harness = installRendererHarness(renderer);
  const chart = document.createElement('mc-sunburst-chart') as MCSunburstChart;
  chart.setAttribute('label-orientation', 'curved');
  chart.config = {
    width: 600,
    height: 500,
    renderer,
    animate: false,
    selection: { enabled: true },
    labelOverflow: { strategy: 'truncate', maxChars: 11, enableTooltip: true },
    data: {
      name: 'Platform',
      children: [
        { name: 'Observability platform', value: 60 },
        { name: 'Infrastructure services', value: 39.9 },
        { name: 'Tiny', value: 0.1 }
      ]
    }
  };
  document.body.append(chart);

  expect(chart.activeRenderer).toBe(renderer);
  const root = chart.shadowRoot!;
  const textPath = curveText(root, 'sunburst-label-0');
  const next = curveText(root, 'sunburst-label-1');
  expect(textPath.getAttribute('href')).not.toBe(next.getAttribute('href'));
  expect(root.querySelector('[data-label-id="sunburst-label-2"]')).toBeNull();
  expect(root.querySelector('[data-label-id="sunburst-center-label"] textPath')).toBeNull();

  textPath.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(chart.selectedIds).toEqual(['Observability platform']);
  next.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(chart.selectedIds).toEqual(['Infrastructure services']);
});

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { registerModernCharts } from '../src/index';
import { renderDynamicUpdatesGuide } from '../apps/studio/guides/dynamic-updates';
import { createStudioCopyTranslator } from '../apps/studio/state/interface-copy';
import chinese from '../apps/studio/state/interface-messages/zh-CN.json';
import { formatConfigAssignment, parseConfigObjectLiteral } from '../apps/studio/utils/code-sync';

function mountDynamicUpdatesGuide() {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  const root = document.createElement('div');
  document.body.appendChild(root);
  return { root, charts: renderDynamicUpdatesGuide(root, 'dark') };
}

describe('Dynamic Updates guide', () => {
  beforeAll(async () => {
    await registerModernCharts();
  });

  afterEach(() => {
    document.body.replaceChildren();
    localStorage.clear();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('starts the guide stream on mount and grows the sliding window on each tick', () => {
    const { root, charts: [streamChart] } = mountDynamicUpdatesGuide();
    const toggle = root.querySelector<HTMLButtonElement>('#btn-stream-toggle')!;
    const badge = root.querySelector('#stream-window-badge')!;
    const editor = root.querySelector<HTMLTextAreaElement>('#guide-dyn-stream-code textarea')!;
    const pointKeys = () => streamChart.data[0].data.map((point: { x: string }) => point.x);

    expect(toggle.textContent).toContain('Pause Stream');
    const config = parseConfigObjectLiteral(editor.value);
    editor.value = formatConfigAssignment({ ...config, curve: 'linear' });
    editor.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(999);
    expect(pointKeys()).toHaveLength(8);
    vi.advanceTimersByTime(1);
    expect(pointKeys().at(-1)).toBe('t9');
    expect(parseConfigObjectLiteral(editor.value)).toMatchObject({
      curve: 'linear',
      data: streamChart.data
    });
    vi.advanceTimersByTime(5_000);
    expect(pointKeys()).toHaveLength(12);
    expect(pointKeys()[0]).toBe('t3');
    expect(badge.textContent).toContain('Latest: t14');

    toggle.click();
    expect(toggle.textContent).toContain('Start 1s Stream');
    const pausedPoints = pointKeys();
    vi.advanceTimersByTime(2_000);
    expect(pointKeys()).toEqual(pausedPoints);

    toggle.click();
    expect(toggle.textContent).toContain('Pause Stream');
    const resumedPoints = pointKeys();
    vi.advanceTimersByTime(1_000);
    expect(pointKeys()).not.toEqual(resumedPoints);
  });

  it('cancels the running stream when navigating away from the guide', async () => {
    const { root, charts: [streamChart] } = mountDynamicUpdatesGuide();
    const lastData = streamChart.data;
    expect(vi.getTimerCount()).toBe(1);

    root.replaceChildren();
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(2_000);
    expect(streamChart.data).toBe(lastData);
  });

  it('localizes every chart tab and its live dataset editor in Simplified Chinese', async () => {
    const { root, charts } = mountDynamicUpdatesGuide();
    const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('#guide-dyn-tablist [role="tab"]'));
    const names = ['柱状图', '饼图', '折线图', '热力图', '雷达图', '旭日图', '桑基图', '散点图', '矩形树图', '仪表盘'];
    const editor = root.querySelector<HTMLTextAreaElement>('#guide-dyn-ex2-code textarea')!;
    const title = root.querySelector('#guide-dyn-ex2-code .guide-code-title')!;
    const applyCopy = createStudioCopyTranslator(root);
    const initialSource = editor.value;

    try {
      applyCopy(chinese);
      expect(tabs.map(tab => tab.textContent)).toEqual(names);
      expect(editor.value).toBe(initialSource);

      for (const [index, tab] of tabs.entries()) {
        tab.click();
        const expectedTitle = `${names[index]}实时数据集`;
        await vi.waitFor(() => {
          expect(title.textContent).toBe(expectedTitle);
          expect(editor.getAttribute('aria-label')).toBe(`编辑${expectedTitle}`);
        });
        expect(parseConfigObjectLiteral(editor.value)).toEqual({ data: charts[index + 1].data });
      }

      const gaugeSource = editor.value;
      applyCopy({});
      expect(title.textContent).toBe('Gauge Live Dataset (Live)');
      expect(editor.getAttribute('aria-label')).toBe('Live editable Gauge Live Dataset (Live)');
      expect(editor.value).toBe(gaugeSource);
    } finally {
      applyCopy({});
    }
  });

  it('renders tabs for all 10 chart types, animates add/remove/randomize, and persists the selected tab in localStorage', async () => {
    const { root, charts: [, bar, pie] } = mountDynamicUpdatesGuide();
    const tabs = Array.from(
      root.querySelectorAll<HTMLButtonElement>('#guide-dyn-tablist [role="tab"]')
    );
    expect(tabs.map((tab) => tab.dataset.chartTab)).toEqual([
      'bar',
      'pie',
      'line',
      'heatmap',
      'radar',
      'sunburst',
      'sankey',
      'scatter',
      'treemap',
      'gauge'
    ]);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    const readBar = () => bar.shadowRoot!.querySelector<SVGRectElement>(
      '.mc-bar-rect[data-index="Q1"][data-key="Cloud"]'
    )!;
    const readSlice = () => pie.shadowRoot!.querySelector<SVGPathElement>(
      '.mc-pie-arc[data-id="Compute"]'
    )!;
    const barHeight = readBar().getAttribute('height');
    const slicePath = readSlice().getAttribute('d');
    const quarterKeys = bar.data.map((row: { quarter: string }) => row.quarter);
    const sliceKeys = pie.data.map((row: { id: string }) => row.id);
    vi.spyOn(Math, 'random').mockReturnValue(0.25);

    const addBtn = root.querySelector<HTMLButtonElement>('#btn-dyn-add')!;
    const removeBtn = root.querySelector<HTMLButtonElement>('#btn-dyn-remove')!;
    const randomizeBtn = root.querySelector<HTMLButtonElement>('#btn-dyn-randomize')!;
    const editor = root.querySelector<HTMLTextAreaElement>('#guide-dyn-ex2-code textarea')!;

    expect(addBtn.textContent).toBe('+ Add Quarter');
    randomizeBtn.click();

    expect(bar.data.map((row: { quarter: string }) => row.quarter)).toEqual(quarterKeys);
    expect(bar.data[0].Cloud).toBe(123);
    expect(parseConfigObjectLiteral(editor.value)).toEqual({ data: bar.data });

    const movingBar = readBar().parentElement!;
    expect(readBar().getAttribute('height')).not.toBe(barHeight);
    expect(movingBar.getAttribute('transform')).toBeTruthy();

    addBtn.click();
    expect(bar.data).toHaveLength(5);
    removeBtn.click();
    expect(bar.data).toHaveLength(4);

    // Switch to Pie tab -> persists in localStorage and animates Pie randomize/add/remove
    root.querySelector<HTMLButtonElement>('#dyn-tab-pie')!.click();
    expect(localStorage.getItem('modern-charts-studio-dynamic-chart-tab')).toBe('pie');
    expect(addBtn.textContent).toBe('+ Add Slice');
    randomizeBtn.click();
    expect(pie.data.map((row: { id: string }) => row.id)).toEqual(sliceKeys);
    expect(pie.data[0].value).toBe(195);
    expect(parseConfigObjectLiteral(editor.value)).toEqual({ data: pie.data });
    expect(readSlice().getAttribute('d')).toBe(slicePath);

    await vi.waitFor(() => {
      expect(movingBar.hasAttribute('transform')).toBe(false);
      expect(readSlice().getAttribute('d')).not.toBe(slicePath);
    });

    // Exercise add, remove, randomize, empty toggle, and reset across the remaining 8 chart tabs
    const resetBtn = root.querySelector<HTMLButtonElement>(
      '#guide-dyn-ex2-code .guide-reset-btn'
    )!;
    const emptyBtn = root.querySelector<HTMLButtonElement>('#btn-dyn-empty')!;
    for (const tabId of [
      'line',
      'heatmap',
      'radar',
      'sunburst',
      'sankey',
      'scatter',
      'treemap',
      'gauge'
    ] as const) {
      root.querySelector<HTMLButtonElement>(`#dyn-tab-${tabId}`)!.click();
      expect(localStorage.getItem('modern-charts-studio-dynamic-chart-tab')).toBe(tabId);
      randomizeBtn.click();
      addBtn.click();
      removeBtn.click();
      emptyBtn.click();
      emptyBtn.click();
      resetBtn.click();
    }

    // Exercise keyboard navigation (ArrowRight, ArrowLeft, Home, End) and beforematch on tabs
    tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(tabs[tabs.length - 1].getAttribute('aria-selected')).toBe('true');
    tabs[tabs.length - 1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    const piePanel = root.querySelector<HTMLElement>('[aria-labelledby="dyn-tab-pie"]')!;
    piePanel.dispatchEvent(new Event('beforematch'));
    expect(localStorage.getItem('modern-charts-studio-dynamic-chart-tab')).toBe('pie');

    // Re-mounting the guide restores the stored active tab from localStorage
    document.body.replaceChildren();
    const remounted = mountDynamicUpdatesGuide();
    expect(
      remounted.root
        .querySelector<HTMLButtonElement>('#dyn-tab-pie')
        ?.getAttribute('aria-selected')
    ).toBe('true');
  });
});

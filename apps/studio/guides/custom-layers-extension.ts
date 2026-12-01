import {
  type BarChartConfig,
  type BarDatum,
  type BuiltInLayerExtensionContext,
  type ComputedBarItemModel,
  type MCBarChart,
  type ThemeModePreference
} from '../../../src/entries/bar';
import { getGlobalPalette } from '../state/theme';
import { formatGuideConfigAssignment } from './callback-config';
import { guideCallback } from './callback-source';
import { createCodeBlock, createLiveConfigEditor } from './shared';

const chartId = 'guide-extended-bars';

const initialData: BarDatum[] = [
  { quarter: 'Q1', Sales: 44 },
  { quarter: 'Q2', Sales: 82 },
  { quarter: 'Q3', Sales: 56 },
  { quarter: 'Q4', Sales: 93 }
];

const shiftedData: BarDatum[] = [
  { quarter: 'Q1', Sales: 81 },
  { quarter: 'Q2', Sales: 64 },
  { quarter: 'Q3', Sales: 79 },
  { quarter: 'Q4', Sales: 58 }
];

const outlineTargetBars = guideCallback(function outlineTargetBars(
  ctx: BuiltInLayerExtensionContext<BarDatum[], ComputedBarItemModel>
) {
  for (const { item, mark } of ctx.items) {
    if (item.value < 75) continue;
    mark.setAttribute('stroke', ctx.theme.textColor);
    mark.setAttribute('stroke-width', '2');
    mark.setAttribute('vector-effect', 'non-scaling-stroke');
  }
});

const baseChartConfig: BarChartConfig = {
  title: 'Quarterly Sales',
  autoSize: true,
  indexBy: 'quarter',
  keys: ['Sales'],
  yScale: { min: 0, max: 100 },
  data: initialData,
  layerExtensions: {
    bars: outlineTargetBars
  }
};

const standaloneScript = `import { registerBarChart } from 'modern-charts/bar';

await registerBarChart();

const chart = document.getElementById('${chartId}');
${formatGuideConfigAssignment(baseChartConfig)}

// Later updates re-run the extension automatically while keeping keyed transitions:
// chart.data = [
//   { quarter: 'Q1', Sales: 81 },
//   { quarter: 'Q2', Sales: 64 },
//   { quarter: 'Q3', Sales: 79 },
//   { quarter: 'Q4', Sales: 58 }
// ];`;

const standaloneExampleCode = `<mc-bar-chart id="${chartId}" style="height: 380px"></mc-bar-chart>

<script type="module">
${standaloneScript.split('\n').map((line) => (line ? `  ${line}` : line)).join('\n')}
</script>`;

const extensionPatternsCode = `// 1. Chain multiple extensions on the same built-in layer key
chart.config = {
  ...baseConfig,
  layerExtensions: {
    bars: [outlineTargetBars, addPeakStarBadge],
    labels: (ctx) => {
      for (const { item, mark } of ctx.items) {
        if (item.value >= 75) mark.setAttribute('font-weight', '800');
      }
    }
  }
};

// 2. Imperative registration (survives chart.data = ... updates; returns a disposer)
const dispose = chart.extendLayer('bars', (ctx) => {
  for (const { item, mark } of ctx.items) {
    if (item.value >= 75) mark.setAttribute('stroke-dasharray', '4 2');
  }
});
// Later: dispose(); or chart.clearLayerExtensions('bars');

// 3. Declarative HTML layer extension
const barsLayer = chart.querySelector('mc-chart-layer[name="bars"]');
if (barsLayer) {
  barsLayer.extension = outlineTargetBars;
}`;

export function createLayerExtensionLiveContent(
  themeMode: ThemeModePreference
): { content: HTMLElement; chart: MCBarChart } {
  const wrap = document.createElement('div');
  wrap.className = 'layers-accordion-body';
  wrap.innerHTML = `
    <div class="panel-header">
      <div>
        <p class="guide-prose" style="margin:0;">
          Pass <code>layerExtensions</code> in <code>chart.config</code> using the built-in layer key (<code>bars</code> on <code>&lt;mc-bar-chart&gt;</code>) to decorate bars without subclassing or replacing <code>chart.config.layers</code>.
        </p>
      </div>
      <div class="guide-controls-row">
        <button type="button" id="btn-layer-ext-toggle" class="btn-primary">Shift Values Across 75</button>
        <button type="button" id="btn-layer-ext-reset">Reset Values</button>
      </div>
    </div>
    <p class="guide-prose">
      <strong>When it runs:</strong> Immediately after the built-in <code>bars</code> layer paints on every render and data update, inside the same <code>ctx.layerGroup</code> and before later layers (<code>markers</code>, <code>labels</code>, <code>legends</code>) draw.
    </p>
    <p class="guide-prose">
      <strong>Callback parameters:</strong> The callback receives a <code>BuiltInLayerExtensionContext</code> containing all <code>ChartRenderContext</code> fields plus <code>ctx.layerName</code> and typed <code>ctx.items</code> entries of <code>{ item, mark, group, index }</code>.
    </p>
    <p class="guide-prose">
      <strong>Choosing which bars to decorate:</strong> Inspect computed fields on <code>item</code> (such as <code>item.value &gt;= 75</code>, <code>item.indexValue</code>, <code>item.key</code>, or <code>item.datum</code>) and apply attributes to <code>mark</code> (or append per-bar SVG inside <code>group</code>). Built-in rendering order, keyed transitions, tooltips, keyboard focus, and selection stay intact.
    </p>
    <div class="guide-example-grid">
      <div class="guide-chart-stage"></div>
      <div class="guide-live-config-slot"></div>
    </div>
  `;

  const chart = document.createElement('mc-bar-chart') as MCBarChart;
  chart.id = chartId;
  chart.style.height = '100%';

  let currentConfig: BarChartConfig = {
    ...baseChartConfig,
    data: initialData.map((row) => ({ ...row }))
  };
  let isShifted = false;

  const applyConfig = (nextCfg: BarChartConfig) => {
    currentConfig = nextCfg;
    chart.setConfig({
      ...nextCfg,
      themeMode,
      palette: getGlobalPalette()
    });
  };
  applyConfig(currentConfig);

  const editor = createLiveConfigEditor({
    title: 'Built-in Layer Extension Config (Live)',
    initialConfig: currentConfig,
    hint: 'Edit Sales values across 75 (e.g. Q1: 80 or Q2: 60) or edit the callback threshold to watch bars transition and outlines update live.',
    onConfigChange: (nextCfg) => {
      applyConfig(nextCfg as BarChartConfig);
    },
    onReset: () => {
      isShifted = false;
      toggleBtn.textContent = 'Shift Values Across 75';
      const resetCfg: BarChartConfig = {
        ...baseChartConfig,
        data: initialData.map((row) => ({ ...row }))
      };
      applyConfig(resetCfg);
      editor.syncConfig(resetCfg, { resetBaseline: false });
    }
  });

  const toggleBtn = wrap.querySelector<HTMLButtonElement>('#btn-layer-ext-toggle')!;
  const resetBtn = wrap.querySelector<HTMLButtonElement>('#btn-layer-ext-reset')!;

  toggleBtn.addEventListener('click', () => {
    isShifted = !isShifted;
    const nextData = (isShifted ? shiftedData : initialData).map((row) => ({ ...row }));
    const nextCfg: BarChartConfig = {
      ...currentConfig,
      data: nextData
    };
    applyConfig(nextCfg);
    editor.syncConfig(nextCfg, { resetBaseline: false });
    toggleBtn.textContent = isShifted ? 'Restore Initial Values' : 'Shift Values Across 75';
  });

  resetBtn.addEventListener('click', () => {
    isShifted = false;
    toggleBtn.textContent = 'Shift Values Across 75';
    const resetCfg: BarChartConfig = {
      ...baseChartConfig,
      data: initialData.map((row) => ({ ...row }))
    };
    applyConfig(resetCfg);
    editor.syncConfig(resetCfg, { resetBaseline: false });
  });

  wrap.querySelector('.guide-chart-stage')!.append(chart);
  wrap.querySelector('.guide-live-config-slot')!.append(editor.element);
  return { content: wrap, chart };
}

export function createLayerExtensionCopyableContent(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'layers-accordion-body';
  wrap.innerHTML = `
    <p class="guide-prose">
      Copy this standalone HTML and ES module snippet into any page bundled with <code>modern-charts</code>. Reassigning <code>chart.data</code> re-runs <code>layerExtensions.bars</code> automatically while preserving keyed transitions.
    </p>
  `;
  wrap.append(
    createCodeBlock(standaloneExampleCode, 'Complete Copyable Example (HTML + ESM)')
  );
  return wrap;
}

export function createLayerExtensionApiDetailsContent(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'layers-accordion-body';
  wrap.innerHTML = `
    <p class="guide-prose">
      Built-in layer extensions work on every built-in layer key across all 10 charts (see <strong>Overview &amp; Keys</strong> for the complete key table). Use whichever registration style matches your architecture:
    </p>
    <ul class="layers-note-list">
      <li><strong><code>config.layerExtensions</code>:</strong> Pass a single callback or an array of callbacks per key (for example <code>bars: [extA, extB]</code>). Setting <code>chart.layerExtensions = { ... }</code> updates extensions directly and re-renders.</li>
      <li><strong><code>chart.extendLayer(key, fn)</code>:</strong> Imperatively attach an extension that survives subsequent <code>chart.data = …</code> updates. It returns a disposer function (<code>dispose()</code>), and <code>chart.clearLayerExtensions(key?)</code> removes imperative extensions in bulk.</li>
      <li><strong><code>&lt;mc-chart-layer name="bars"&gt;.extension</code>:</strong> Attach an extension directly on a declarative chart layer element.</li>
      <li><strong><code>mark</code> vs. <code>group</code>:</strong> Mutate visual attributes (<code>stroke</code>, <code>stroke-width</code>, <code>opacity</code>, CSS classes) on <code>mark</code>. If you append an extra per-item SVG shape (like a peak dot or star), append it to <code>group</code> with <code>pointer-events="none"</code> so it animates together with the item during keyed transitions and clears cleanly on re-render.</li>
      <li><strong>Transition safety &amp; partial thresholds:</strong> Exiting transition ghosts are automatically excluded from <code>ctx.items</code>. When a bar partially crosses a threshold marker, <code>mark</code> is the logical <code>&lt;g&gt;</code> host wrapping clipped segments.</li>
      <li><strong>When to use a custom overlay instead:</strong> Use a separate custom layer in <code>chart.config.layers</code> (see the <strong>Custom Overlays</strong> tab) for chart-level annotations like reference bands, cross-bar callouts, or floating alert badges that need their own z-order independent of individual marks.</li>
    </ul>
  `;
  wrap.append(
    createCodeBlock(extensionPatternsCode, 'Chaining, Imperative, and Declarative Extension Patterns')
  );
  return wrap;
}

export function appendLayerExtensionExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBarChart {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  const heading = document.createElement('h2');
  heading.className = 'panel-title';
  heading.textContent = 'Example 2: Extend a Built-in Layer';
  const { content, chart } = createLayerExtensionLiveContent(themeMode);
  const copyable = createLayerExtensionCopyableContent();
  section.append(heading, content, copyable);
  container.append(section);
  return chart;
}

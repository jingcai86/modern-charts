import type { MCBaseChart, ThemeModePreference } from '../../../src/index';
import { createLiveConfigEditor } from './shared';

export function appendStreamingLineExample(
  container: HTMLElement,
  themeMode: ThemeModePreference
): MCBaseChart<any> {
  const ex1 = document.createElement('section');
  ex1.className = 'panel-card guide-section';
  ex1.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">Example 1: Real-Time Sliding-Window Streaming (<code>chart.data = nextSeries</code>)</h2>
        <p class="guide-prose" style="margin:4px 0 0;">
          Appends a new telemetry point every second and drops the oldest once the window exceeds 12 samples —
          or edit <code>data</code>, <code>animate</code>, and <code>curve</code> directly in the live config editor.
        </p>
      </div>
      <div class="guide-controls-row" style="flex-wrap:wrap;gap:8px;">
        <button type="button" id="btn-stream-toggle" class="btn-primary">▶ Start 1s Stream</button>
        <button type="button" id="btn-stream-step">+ Push 1 Point</button>
        <button type="button" id="btn-stream-reset">↻ Reset</button>
        <label style="font-size:0.82rem;color:var(--text-muted);font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="chk-stream-animate" checked />
          <code>animate</code>
        </label>
        <span id="stream-window-badge" class="comp-pill" translate="no">Window: 8/12 · Latest: t8</span>
      </div>
    </div>
    <div class="guide-example-grid">
      <div class="guide-chart-stage" id="guide-dyn-stream-chart"></div>
      <div id="guide-dyn-stream-code"></div>
    </div>
  `;
  container.appendChild(ex1);

  const streamChart = document.createElement('mc-line-chart') as MCBaseChart<any>;
  ex1.querySelector('#guide-dyn-stream-chart')!.appendChild(streamChart);

  const WINDOW_SIZE = 12;
  let tickSeq = 0;
  let cpuVal = 48;
  let memVal = 62;

  const makeInitialSeries = () => {
    tickSeq = 0;
    cpuVal = 48;
    memVal = 62;
    const cpuPts: Array<{ x: string; y: number }> = [];
    const memPts: Array<{ x: string; y: number }> = [];
    for (let i = 0; i < 8; i++) {
      tickSeq += 1;
      cpuVal = Math.max(15, Math.min(92, Math.round(cpuVal + (Math.random() - 0.48) * 14)));
      memVal = Math.max(25, Math.min(95, Math.round(memVal + (Math.random() - 0.5) * 8)));
      cpuPts.push({ x: `t${tickSeq}`, y: cpuVal });
      memPts.push({ x: `t${tickSeq}`, y: memVal });
    }
    return [
      { id: 'CPU %', data: cpuPts },
      { id: 'Memory %', data: memPts }
    ];
  };

  let streamSeries = makeInitialSeries();
  let streamTimer: ReturnType<typeof setInterval> | null = null;

  const chkStreamAnim = ex1.querySelector('#chk-stream-animate') as HTMLInputElement;
  const btnStreamToggle = ex1.querySelector('#btn-stream-toggle') as HTMLButtonElement;
  const btnStreamStep = ex1.querySelector('#btn-stream-step') as HTMLButtonElement;
  const btnStreamReset = ex1.querySelector('#btn-stream-reset') as HTMLButtonElement;
  const streamBadge = ex1.querySelector('#stream-window-badge') as HTMLElement;

  const updateStreamBadge = () => {
    const pts = streamSeries[0]?.data ?? [];
    const latest = pts[pts.length - 1]?.x ?? '—';
    streamBadge.textContent = `Window: ${pts.length}/${WINDOW_SIZE} · Latest: ${latest}`;
  };

  const buildStreamConfig = () => ({
    title: `Live Telemetry Feed (${WINDOW_SIZE}-Sample Sliding Window)`,
    palette: 'antd',
    animate: chkStreamAnim.checked,
    motionConfig: 'default',
    enableArea: true,
    areaOpacity: 0.16,
    curve: 'monotoneX',
    data: streamSeries
  });
  let streamConfig: Record<string, any> = buildStreamConfig();

  const applyStreamConfig = (cfg: Record<string, any>) => {
    streamConfig = cfg;
    if (Array.isArray(cfg.data)) {
      streamSeries = cfg.data;
    }
    updateStreamBadge();
    streamChart.setConfig({
      autoSize: true,
      themeMode,
      yScale: { type: 'linear', min: 0, max: 100 },
      margin: { top: 44, right: 24, bottom: 72, left: 48 },
      layers: ['grid', 'axes', 'areas', 'lines', 'points', 'slices', 'legends'],
      ...cfg
    });
  };

  const streamObserver = new MutationObserver(() => {
    if (!streamChart.isConnected) stopStream();
  });

  const stopStream = () => {
    if (streamTimer !== null) {
      clearInterval(streamTimer);
      streamTimer = null;
    }
    streamObserver.disconnect();
    btnStreamToggle.textContent = '▶ Start 1s Stream';
    btnStreamToggle.classList.add('btn-primary');
  };

  applyStreamConfig(streamConfig);

  const editor1 = createLiveConfigEditor({
    title: 'Sliding-Window Stream Config (Live)',
    initialConfig: streamConfig,
    hint: 'Edit data points, animate, curve, or palette — stream updates sync back automatically when editor is unfocused.',
    onConfigChange: (nextCfg) => {
      if (typeof nextCfg.animate === 'boolean') {
        chkStreamAnim.checked = nextCfg.animate;
      }
      applyStreamConfig(nextCfg);
    },
    onReset: () => {
      stopStream();
      chkStreamAnim.checked = true;
      streamSeries = makeInitialSeries();
      const resetCfg = buildStreamConfig();
      applyStreamConfig(resetCfg);
      editor1.syncConfig(resetCfg);
    }
  });
  ex1.querySelector('#guide-dyn-stream-code')!.appendChild(editor1.element);

  const pushNextPoint = () => {
    tickSeq += 1;
    cpuVal = Math.max(12, Math.min(95, Math.round(cpuVal + (Math.random() - 0.48) * 16)));
    memVal = Math.max(22, Math.min(96, Math.round(memVal + (Math.random() - 0.5) * 9)));
    const prev0 = streamSeries[0]?.data ?? [];
    const prev1 = streamSeries[1]?.data ?? [];
    streamSeries = [
      {
        id: streamSeries[0]?.id ?? 'CPU %',
        data: [...prev0, { x: `t${tickSeq}`, y: cpuVal }].slice(-WINDOW_SIZE)
      },
      {
        id: streamSeries[1]?.id ?? 'Memory %',
        data: [...prev1, { x: `t${tickSeq}`, y: memVal }].slice(-WINDOW_SIZE)
      }
    ];
    updateStreamBadge();
    streamChart.data = streamSeries;
    streamConfig = { ...streamConfig, data: streamSeries };
    editor1.syncConfig(streamConfig, {
      preserveFocus: true,
      resetBaseline: false
    });
  };

  const startStream = () => {
    btnStreamToggle.textContent = '⏸ Pause Stream';
    btnStreamToggle.classList.remove('btn-primary');
    // Replacing the guide or its contents clears the timer during navigation.
    streamObserver.observe(container, { childList: true });
    if (container.parentNode) streamObserver.observe(container.parentNode, { childList: true });
    streamTimer = setInterval(() => {
      if (!streamChart.isConnected) {
        stopStream();
        return;
      }
      pushNextPoint();
    }, 1000);
  };

  btnStreamToggle.addEventListener('click', () => {
    if (streamTimer !== null) {
      stopStream();
      return;
    }
    pushNextPoint();
    startStream();
  });

  btnStreamStep.addEventListener('click', pushNextPoint);
  btnStreamReset.addEventListener('click', () => {
    stopStream();
    streamSeries = makeInitialSeries();
    const resetCfg = buildStreamConfig();
    applyStreamConfig(resetCfg);
    editor1.syncConfig(resetCfg);
  });
  chkStreamAnim.addEventListener('change', () => {
    const nextCfg = { ...streamConfig, animate: chkStreamAnim.checked };
    applyStreamConfig(nextCfg);
    editor1.syncConfig(nextCfg);
  });
  startStream();

  return streamChart;
}

import { lazyTemplate } from './dom';
import { baseChartStyles } from './chart-styles';

const getBaseChartTemplate = lazyTemplate(`
  <div class="mc-chart-container" part="container">
    <svg class="mc-chart-svg" part="svg" role="img" xmlns="http://www.w3.org/2000/svg" aria-labelledby="mc-svg-title" aria-describedby="mc-svg-desc">
      <title id="mc-svg-title">Interactive Chart</title>
      <desc id="mc-svg-desc">Data visualization rendered by modern-charts web component</desc>
      <defs class="mc-chart-defs"></defs>
      <g class="mc-chart-viewport">
        <g class="mc-chart-root"></g>
      </g>
    </svg>
    <div class="mc-focus-ring" part="focus-ring" aria-hidden="true" hidden></div>
    <div class="mc-view-controls" part="controls zoom-controls" data-position="bottom-right" hidden>
      <button type="button" class="mc-view-btn" part="zoom-button zoom-in" data-zoom="in" aria-label="Zoom in"><slot name="zoom-in-icon">+</slot></button>
      <button type="button" class="mc-view-btn" part="zoom-button zoom-out" data-zoom="out" aria-label="Zoom out"><slot name="zoom-out-icon">−</slot></button>
      <button type="button" class="mc-view-btn" part="zoom-button zoom-reset" data-zoom="reset" aria-label="Reset zoom" title="Reset">
        <slot name="zoom-reset-icon">
          <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false">
            <path d="M12.5 5.5A5 5 0 1 0 13 9m-.5-7v3.5H9" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </slot>
      </button>
      <slot name="zoom-controls-extra"></slot>
    </div>
    <mc-chart-state
      class="mc-chart-state"
      part="state-host"
      exportparts="state, state-indicator, state-message"
      hidden
    >
      <slot name="loading" slot="loading"></slot>
      <slot name="empty" slot="empty"></slot>
    </mc-chart-state>
    <slot name="tooltip" class="mc-tooltip-slot"></slot>
    <div class="mc-aria-live visually-hidden" role="status" aria-live="polite" aria-atomic="true"></div>
    <div class="mc-aria-table-container visually-hidden"></div>
    <div class="mc-internal-subcomponents" hidden>
      <mc-theme-layer data-internal></mc-theme-layer>
      <mc-scale-layer data-internal></mc-scale-layer>
      <mc-view-layer data-internal zoomable="false" pannable="false"></mc-view-layer>
      <mc-animation-layer data-internal></mc-animation-layer>
      <mc-aria-layer data-internal></mc-aria-layer>
      <mc-marker-layer data-internal></mc-marker-layer>
    </div>
    <slot class="mc-config-slot" style="display:none"></slot>
  </div>
`);

let sharedChartSheet: CSSStyleSheet | null = null;
function getBaseChartStyleSheet(): CSSStyleSheet | null {
  if (sharedChartSheet) return sharedChartSheet;
  if (
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype
  ) {
    sharedChartSheet = new CSSStyleSheet();
    sharedChartSheet.replaceSync(baseChartStyles);
  }
  return sharedChartSheet;
}

export function attachChartShadow(chart: HTMLElement): void {
  const shadow = chart.attachShadow({ mode: 'open' });
  const sheet = getBaseChartStyleSheet();
  if (sheet && 'adoptedStyleSheets' in shadow) {
    shadow.adoptedStyleSheets = [sheet];
  }
  shadow.append(getBaseChartTemplate().content.cloneNode(true));
}

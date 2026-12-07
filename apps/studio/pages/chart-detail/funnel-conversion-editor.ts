import type { ChartConfig, FunnelDatum } from '../../../../src/index';
import {
  SAMPLE_FUNNEL_DATA,
  SAMPLE_FUNNEL_ZERO_STAGE_DATA
} from '../../sample-data';
import { setStudioCopyMessage } from '../../state/interface-copy';
import { getStudioLanguage, type StudioLanguage } from '../../state/language';
import { escapeHtml } from '../../utils/html';

export interface FunnelConversionEditorController {
  readonly element: HTMLElement;
  sync(config: ChartConfig<any>): void;
}

export function localizeFunnelConversionPercentages(
  root: ParentNode,
  locale: StudioLanguage
): void {
  const percentages = root.querySelectorAll<HTMLElement>('[data-funnel-conversion-ratio]');
  if (percentages.length === 0) return;

  const options = { style: 'percent', useGrouping: false } as const;
  const wholePercent = new Intl.NumberFormat(locale, options);
  const decimalPercent = new Intl.NumberFormat(locale, {
    ...options,
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
  for (const percentage of percentages) {
    const ratio = Number(percentage.dataset.funnelConversionRatio);
    percentage.textContent = (ratio === 0 || ratio === 1 ? wholePercent : decimalPercent).format(ratio);
  }
}

function setConversionBadge(element: HTMLElement, message: string, ratio: number | null): void {
  setStudioCopyMessage(element, message, ['—']);
  if (ratio !== null && Number.isFinite(ratio)) {
    element.querySelector('bdi')!.dataset.funnelConversionRatio = String(ratio);
  }
}

/**
 * Interactive editable conversion editor for the Funnel Chart Studio detail page.
 * Lets users directly edit stage counts, switch presets (including zero-stage handling),
 * and see live overall ("From first") and step ("From prev") conversion rates update.
 */
export function createFunnelConversionEditor(
  onUpdate: (mutator: (cfg: ChartConfig<any>) => void) => void
): FunnelConversionEditorController {
  const wrapper = document.createElement('div');
  wrapper.className = 'funnel-conversion-editor';
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-label', 'Editable Funnel Conversion Stages');
  wrapper.style.cssText =
    'display:flex;flex-direction:column;gap:8px;padding:10px 12px;margin:0 0 10px;border:1px solid var(--border-subtle);border-radius:10px;background:var(--bg-elevated);';

  const header = document.createElement('div');
  header.style.cssText =
    'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;';
  header.innerHTML = `
    <span style="font-size:0.8rem;font-weight:700;color:var(--text-main);">Editable Conversion Stages</span>
    <div style="display:flex;flex-wrap:wrap;gap:6px;" role="group" aria-label="Funnel conversion presets">
      <button type="button" class="chart-example-button" data-funnel-preset="saas" style="margin:0;">SaaS Funnel</button>
      <button type="button" class="chart-example-button" data-funnel-preset="zero-stage" style="margin:0;">Zero-Stage Case</button>
      <button type="button" class="chart-example-button" data-funnel-preset="horizontal" style="margin:0;">Horizontal Layout</button>
    </div>
  `;

  const stagesGrid = document.createElement('div');
  stagesGrid.style.cssText =
    'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;';

  wrapper.append(header, stagesGrid);

  header.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>(
      'button[data-funnel-preset]'
    );
    if (!btn) return;
    const preset = btn.dataset.funnelPreset;
    if (preset === 'saas') {
      onUpdate((cfg) => {
        cfg.data = SAMPLE_FUNNEL_DATA.map((d) => ({ ...d }));
        cfg.layout = 'vertical';
      });
    } else if (preset === 'zero-stage') {
      onUpdate((cfg) => {
        cfg.data = SAMPLE_FUNNEL_ZERO_STAGE_DATA.map((d) => ({ ...d }));
      });
    } else if (preset === 'horizontal') {
      onUpdate((cfg) => {
        cfg.layout = cfg.layout === 'horizontal' ? 'vertical' : 'horizontal';
      });
    }
  });

  const sync = (config: ChartConfig<any>): void => {
    const stages: FunnelDatum[] = Array.isArray(config.data) ? config.data : [];
    const firstVal =
      stages.length > 0 && Number.isFinite(Number(stages[0].value)) && Number(stages[0].value) > 0
        ? Number(stages[0].value)
        : 0;

    const layoutBtn = header.querySelector<HTMLButtonElement>(
      'button[data-funnel-preset="horizontal"]'
    );
    if (layoutBtn) {
      layoutBtn.textContent =
        config.layout === 'horizontal' ? 'Vertical Layout' : 'Horizontal Layout';
    }

    const frag = document.createDocumentFragment();
    let prevVal = 0;

    stages.forEach((stage, index) => {
      const value =
        Number.isFinite(Number(stage.value)) && Number(stage.value) > 0
          ? Number(stage.value)
          : 0;
      const fromFirst = firstVal > 0 ? value / firstVal : null;
      const fromPrev =
        index === 0
          ? value > 0
            ? 1
            : null
          : prevVal > 0
          ? value / prevVal
          : null;
      prevVal = value;

      const labelText = stage.label || stage.id;
      const inputId = `funnel-stage-input-${index}`;

      const card = document.createElement('label');
      card.setAttribute('for', inputId);
      card.style.cssText =
        'display:flex;flex-direction:column;gap:4px;padding:6px 8px;border:1px solid var(--border-subtle);border-radius:8px;background:var(--bg-card);font-size:0.74rem;';
      card.innerHTML = `
        <span style="font-weight:700;color:var(--text-main);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(labelText)}</span>
        <input
          id="${inputId}"
          type="number"
          min="0"
          step="50"
          value="${value}"
          data-stage-index="${index}"
          style="width:100%;box-sizing:border-box;padding:3px 6px;border:1px solid var(--border-subtle);border-radius:6px;background:var(--bg-code);color:var(--text-main);font:inherit;font-variant-numeric:tabular-nums;"
        />
        <span style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 4px;color:var(--text-muted);font-size:0.69rem;font-variant-numeric:tabular-nums;">
          <span class="funnel-from-first" title="Conversion from first stage"></span>
          <span class="funnel-from-previous" title="Conversion from previous stage"></span>
        </span>
      `;

      setConversionBadge(card.querySelector<HTMLElement>('.funnel-from-first')!, '1st: {{0}}', fromFirst);
      setConversionBadge(card.querySelector<HTMLElement>('.funnel-from-previous')!, 'Prev: {{0}}', fromPrev);
      const input = card.querySelector<HTMLInputElement>('input')!;
      input.addEventListener('change', () => {
        const nextVal = Math.max(0, Number(input.value) || 0);
        onUpdate((cfg) => {
          const list = Array.isArray(cfg.data)
            ? cfg.data.map((d) => ({ ...d }))
            : [];
          if (list[index]) {
            list[index].value = nextVal;
            cfg.data = list;
          }
        });
      });

      frag.appendChild(card);
    });

    localizeFunnelConversionPercentages(frag, getStudioLanguage());
    stagesGrid.replaceChildren(frag);
  };

  return { element: wrapper, sync };
}

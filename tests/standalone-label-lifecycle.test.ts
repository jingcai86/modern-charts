import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { registerModernCharts, type MCLabelElement, type MCTruncateElement } from '../src/index';

beforeAll(async () => {
  await registerModernCharts();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('standalone label and truncation updates', () => {
  it('reserves space for rotated lines and exposes the original text with a tooltip when truncated', () => {
    const truncate = document.createElement('mc-truncate') as MCTruncateElement;
    const fullText = 'Global Cloud Platform Infrastructure';
    truncate.text = fullText;
    truncate.strategy = 'rotate-wrap-truncate';
    truncate.maxWidth = 80;
    truncate.maxLines = 2;
    truncate.maxRotation = -45;
    truncate.enableTooltip = true;
    document.body.append(truncate);

    const text = truncate.shadowRoot!.querySelector('.mc-truncate-text')!;
    const host = truncate.shadowRoot!.querySelector<HTMLElement>('.mc-truncate-host')!;
    const tooltip = truncate.getTooltipElement()!;
    expect(truncate.lastResult).toMatchObject({ truncated: true, appliedRotation: -45 });
    expect(text.textContent?.split('\n')).toHaveLength(2);
    expect(text.textContent).toMatch(/…$/);
    expect(text.getAttribute('aria-label')).toBe(fullText);
    expect(host.style.minHeight).toBe(`${Math.ceil((truncate.lastResult!.width + 32) / Math.SQRT2)}px`);
    text.dispatchEvent(new FocusEvent('focus'));
    expect(tooltip.hidden).toBe(true);
    text.dispatchEvent(new MouseEvent('mouseenter', { clientX: 40, clientY: 20 }));
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.shadowRoot?.querySelector('[part="header"]')?.textContent).toBe(fullText);

    truncate.strategy = 'wrap';
    expect(truncate.lastResult?.truncated).toBe(false);
    expect(text.hasAttribute('tabindex')).toBe(false);
    expect(tooltip.hidden).toBe(true);
  });

  it('restores the full standalone label when property limits are cleared', () => {
    const label = document.createElement('mc-label') as MCLabelElement;
    label.textContent = 'September sales';
    document.body.append(label);
    label.text = 'November sales';
    label.fontSize = 16;
    label.maxChars = 7;
    label.ellipsis = '~';
    const svg = label.shadowRoot!.querySelector('.mc-label-standalone-svg')!;
    expect(svg.textContent).toContain('Novemb~');
    expect(label.lastMeasured?.truncated).toBe(true);

    label.maxChars = undefined;
    label.ellipsis = undefined;
    label.fontSize = undefined;
    expect(svg.textContent).toContain('November sales');
    expect(label.lastMeasured?.truncated).toBe(false);
    label.text = '';
    expect(svg.textContent).toContain('September sales');
  });

  it('merges label overrides with nested truncation and controls tab access to full text', () => {
    const truncate = document.createElement('mc-truncate') as MCTruncateElement;
    truncate.textContent = 'October revenue';
    truncate.maxChars = 7;
    truncate.ellipsis = '~';
    document.body.append(truncate);
    const text = truncate.shadowRoot!.querySelector('.mc-truncate-text')!;
    expect(text.textContent).toBe('Octobe~');
    expect(text.getAttribute('aria-label')).toBe('October revenue');
    expect(text.hasAttribute('tabindex')).toBe(false);

    truncate.enableTooltip = true;
    expect(text.getAttribute('tabindex')).toBe('0');

    truncate.tooltip = { enabled: false };
    expect(truncate.enableTooltip).toBe(false);
    expect(text.hasAttribute('tabindex')).toBe(false);
    truncate.tooltip = undefined;
    expect(text.getAttribute('tabindex')).toBe('0');

    const label = document.createElement('mc-label') as MCLabelElement;
    label.target = 'axis-tick';
    label.maxChars = 10;
    label.tooltip = { anchorGap: 12 };
    const tooltip = document.createElement('mc-tooltip');
    tooltip.setAttribute('offset-x', '6');
    label.append(truncate, tooltip);
    expect(label.toStyleOverride()).toMatchObject({
      target: 'axis-tick', maxChars: 10, ellipsis: '~', tooltip: { anchorGap: 12, offsetX: 6 }
    });

    label.maxChars = undefined;
    expect(label.toStyleOverride().maxChars).toBe(7);
    truncate.maxChars = undefined;
    expect(label.toStyleOverride().maxChars).toBeUndefined();
  });
});

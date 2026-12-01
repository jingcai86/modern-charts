let canvasSupportChecked = false;

/**
 * Ensures 2D canvas `measureText` returns positive widths in headless test
 * environments (e.g. jsdom/happy-dom) so `@chenglou/pretext` measurements
 * remain accurate everywhere.
 */
export function ensureCanvasTextMeasurementSupport(): void {
  if (
    canvasSupportChecked ||
    typeof HTMLCanvasElement === 'undefined' ||
    typeof document === 'undefined'
  ) return;
  canvasSupportChecked = true;
  try {
    const probe = document.createElement('canvas');
    const ctx = probe.getContext?.('2d');
    if (ctx && typeof ctx.measureText === 'function') {
      const m = ctx.measureText('M');
      if (m && m.width > 0) return;
    }
  } catch {
    // Fallback below
  }

  const estimateWidth = (text: string, font: string): number => {
    const sizeMatch = font.match(/(?:^|\D)(\d+(?:\.\d+)?)px/);
    const fontSize = sizeMatch ? Number.parseFloat(sizeMatch[1]) : 12;
    let total = 0;
    for (const ch of text) {
      const code = ch.charCodeAt(0);
      if (ch === ' ') total += fontSize * 0.32;
      else if ("ilI1|.,:;!'".includes(ch)) total += fontSize * 0.34;
      else if ('mwMW@%'.includes(ch)) total += fontSize * 0.82;
      else if (code > 0x2e80) total += fontSize * 1.0;
      else total += fontSize * 0.58;
    }
    return total;
  };

  const origGetContext = HTMLCanvasElement.prototype.getContext;
  (HTMLCanvasElement.prototype as any).getContext = function (
    contextId: string,
    options?: any
  ) {
    const existing = origGetContext
      ? origGetContext.call(this, contextId as any, options)
      : null;
    if (contextId === '2d') {
      const ctx2d = existing as CanvasRenderingContext2D | null;
      if (ctx2d && typeof ctx2d.measureText === 'function') {
        const test = ctx2d.measureText('M');
        if (test && test.width > 0) return ctx2d;
      }
      const mockCtx: any = existing ?? { font: '12px sans-serif' };
      if (!mockCtx.font) mockCtx.font = '12px sans-serif';
      mockCtx.measureText = (str: string) => ({
        width: estimateWidth(
          String(str ?? ''),
          mockCtx.font || '12px sans-serif'
        )
      });
      return mockCtx;
    }
    return existing;
  };
}

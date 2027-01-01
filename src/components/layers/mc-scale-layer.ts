import type { AxisPosition, ScaleAxisConfig, ScaleConfig, ScaleType } from '../../core/types';
import { MCConfigBaseElement } from './mc-config-base';

/**
 * `<mc-scale-layer>`
 * Configurable D3 scale component used by Cartesian/Polar/Matrix charts
 * (Line, Bar, Heatmap, Scatter, Radar).
 */
export class MCScaleLayer extends MCConfigBaseElement {
  static observedAttributes = [
    'target',
    'type',
    'position',
    'title',
    'tick-count',
    'label-skip',
    'label-skip-gap',
    'min',
    'max',
    'stacked',
    'reverse',
    'nice',
    'clamp',
    'base',
    'constant',
    'padding',
    'inner-padding',
    'outer-padding',
    'scheme',
    'x-type',
    'x-position',
    'x-title',
    'x-tick-count',
    'x-label-skip',
    'x-label-skip-gap',
    'x-min',
    'x-max',
    'x-padding',
    'x-reverse',
    'x-nice',
    'x-clamp',
    'x-base',
    'x-constant',
    'y-type',
    'y-position',
    'y-title',
    'y-tick-count',
    'y-label-skip',
    'y-label-skip-gap',
    'y-min',
    'y-max',
    'y-stacked',
    'y-reverse',
    'y-nice',
    'y-clamp',
    'y-base',
    'y-constant',
    'color-scheme'
  ];

  private parseBound(val: string | null): number | 'auto' | undefined {
    if (val === null || val === '') return undefined;
    if (val === 'auto') return 'auto';
    const num = Number(val);
    return Number.isNaN(num) ? 'auto' : num;
  }

  /** Issue #383: parses `label-skip` attributes — `false`, `true` (auto-fit), or a fixed stride number. */
  private parseLabelSkip(val: string | null): number | boolean | undefined {
    if (val === null || val === '') return undefined;
    if (val === 'false') return false;
    if (val === 'true') return true;
    const num = Number(val);
    return Number.isFinite(num) ? num : undefined;
  }

  /** Issue #383: parses `label-skip-gap` attributes into a non-negative pixel gap. */
  private parseLabelSkipGap(val: string | null): number | undefined {
    if (val === null || val === '') return undefined;
    const num = Number(val);
    return Number.isFinite(num) ? Math.max(0, num) : undefined;
  }

  private mergeAxisPosition(
    existing: AxisPosition | undefined,
    incoming: string | null,
    axisKind: 'x' | 'y'
  ): AxisPosition | undefined {
    if (!incoming) return existing;
    const raw = incoming.trim().toLowerCase() as AxisPosition;
    if (
      raw !== 'top' &&
      raw !== 'right' &&
      raw !== 'bottom' &&
      raw !== 'left' &&
      raw !== 'both' &&
      raw !== 'none'
    ) {
      return existing;
    }
    if (raw === 'both' || raw === 'none') return raw;
    if (
      axisKind === 'x' &&
      ((existing === 'bottom' && raw === 'top') ||
        (existing === 'top' && raw === 'bottom'))
    ) {
      return 'both';
    }
    if (
      axisKind === 'y' &&
      ((existing === 'left' && raw === 'right') ||
        (existing === 'right' && raw === 'left'))
    ) {
      return 'both';
    }
    return raw;
  }

  public applyFromConfig(scaleCfg: Partial<ScaleConfig>): void {
    if (scaleCfg.x) {
      if (scaleCfg.x.type) this.setAttribute('x-type', scaleCfg.x.type);
      if (scaleCfg.x.position)
        this.setAttribute('x-position', scaleCfg.x.position);
      if (scaleCfg.x.title !== undefined)
        this.setAttribute('x-title', scaleCfg.x.title);
      if (scaleCfg.x.tickCount !== undefined)
        this.setAttribute('x-tick-count', String(scaleCfg.x.tickCount));
      if (scaleCfg.x.labelSkip !== undefined)
        this.setAttribute('x-label-skip', String(scaleCfg.x.labelSkip));
      if (scaleCfg.x.labelSkipGap !== undefined)
        this.setAttribute('x-label-skip-gap', String(scaleCfg.x.labelSkipGap));
      if (scaleCfg.x.min !== undefined)
        this.setAttribute('x-min', String(scaleCfg.x.min));
      if (scaleCfg.x.max !== undefined)
        this.setAttribute('x-max', String(scaleCfg.x.max));
      if (scaleCfg.x.padding !== undefined)
        this.setAttribute('x-padding', String(scaleCfg.x.padding));
      if (scaleCfg.x.reverse !== undefined)
        this.setAttribute('x-reverse', String(scaleCfg.x.reverse));
      if (scaleCfg.x.nice !== undefined)
        this.setAttribute('x-nice', String(scaleCfg.x.nice));
      if (scaleCfg.x.clamp !== undefined)
        this.setAttribute('x-clamp', String(scaleCfg.x.clamp));
      if (scaleCfg.x.base !== undefined)
        this.setAttribute('x-base', String(scaleCfg.x.base));
      if (scaleCfg.x.constant !== undefined)
        this.setAttribute('x-constant', String(scaleCfg.x.constant));
    }
    if (scaleCfg.y) {
      if (scaleCfg.y.type) this.setAttribute('y-type', scaleCfg.y.type);
      if (scaleCfg.y.position)
        this.setAttribute('y-position', scaleCfg.y.position);
      if (scaleCfg.y.title !== undefined)
        this.setAttribute('y-title', scaleCfg.y.title);
      if (scaleCfg.y.tickCount !== undefined)
        this.setAttribute('y-tick-count', String(scaleCfg.y.tickCount));
      if (scaleCfg.y.labelSkip !== undefined)
        this.setAttribute('y-label-skip', String(scaleCfg.y.labelSkip));
      if (scaleCfg.y.labelSkipGap !== undefined)
        this.setAttribute('y-label-skip-gap', String(scaleCfg.y.labelSkipGap));
      if (scaleCfg.y.min !== undefined)
        this.setAttribute('y-min', String(scaleCfg.y.min));
      if (scaleCfg.y.max !== undefined)
        this.setAttribute('y-max', String(scaleCfg.y.max));
      if (scaleCfg.y.stacked !== undefined)
        this.setAttribute('y-stacked', String(scaleCfg.y.stacked));
      if (scaleCfg.y.reverse !== undefined)
        this.setAttribute('y-reverse', String(scaleCfg.y.reverse));
      if (scaleCfg.y.nice !== undefined)
        this.setAttribute('y-nice', String(scaleCfg.y.nice));
      if (scaleCfg.y.clamp !== undefined)
        this.setAttribute('y-clamp', String(scaleCfg.y.clamp));
      if (scaleCfg.y.base !== undefined)
        this.setAttribute('y-base', String(scaleCfg.y.base));
      if (scaleCfg.y.constant !== undefined)
        this.setAttribute('y-constant', String(scaleCfg.y.constant));
    }
    if (scaleCfg.color?.scheme) {
      this.setAttribute('color-scheme', scaleCfg.color.scheme);
    }
  }

  public applyToConfig(base: ScaleConfig): ScaleConfig {
    const next: ScaleConfig = {
      x: { ...base.x },
      y: { ...base.y },
      color: base.color ? { ...base.color } : undefined,
      size: base.size ? { ...base.size } : undefined
    };

    const rawTarget = this.getAttribute('target');
    const posAttr = this.getAttribute('position')?.trim().toLowerCase();
    const inferredTarget: 'x' | 'y' | null =
      rawTarget === 'x' || rawTarget === 'y'
        ? rawTarget
        : posAttr === 'top' || posAttr === 'bottom'
        ? 'x'
        : posAttr === 'left' || posAttr === 'right'
        ? 'y'
        : null;

    if (inferredTarget === 'x' || inferredTarget === 'y') {
      const axis: ScaleAxisConfig = next[inferredTarget];
      if (this.hasAttribute('type'))
        axis.type = this.getAttribute('type') as ScaleType;
      if (this.hasAttribute('position')) {
        axis.position = this.mergeAxisPosition(
          axis.position,
          this.getAttribute('position'),
          inferredTarget
        );
      }
      if (this.hasAttribute('title'))
        axis.title = this.getAttribute('title') || undefined;
      if (this.hasAttribute('tick-count'))
        axis.tickCount = Number(this.getAttribute('tick-count'));
      if (this.hasAttribute('label-skip'))
        axis.labelSkip = this.parseLabelSkip(this.getAttribute('label-skip'));
      if (this.hasAttribute('label-skip-gap'))
        axis.labelSkipGap = this.parseLabelSkipGap(
          this.getAttribute('label-skip-gap')
        );
      if (this.hasAttribute('min'))
        axis.min = this.parseBound(this.getAttribute('min'));
      if (this.hasAttribute('max'))
        axis.max = this.parseBound(this.getAttribute('max'));
      if (this.hasAttribute('stacked'))
        axis.stacked = this.getAttribute('stacked') !== 'false';
      if (this.hasAttribute('reverse'))
        axis.reverse = this.getAttribute('reverse') !== 'false';
      if (this.hasAttribute('nice'))
        axis.nice = this.getAttribute('nice') !== 'false';
      if (this.hasAttribute('clamp'))
        axis.clamp = this.getAttribute('clamp') !== 'false';
      if (this.hasAttribute('base'))
        axis.base = Number(this.getAttribute('base'));
      if (this.hasAttribute('constant'))
        axis.constant = Number(this.getAttribute('constant'));
      if (this.hasAttribute('padding'))
        axis.padding = Number(this.getAttribute('padding'));
      if (this.hasAttribute('inner-padding'))
        axis.innerPadding = Number(this.getAttribute('inner-padding'));
      if (this.hasAttribute('outer-padding'))
        axis.outerPadding = Number(this.getAttribute('outer-padding'));
    }

    // Combined shorthand attributes on a single <mc-scale-layer>
    if (this.hasAttribute('x-type'))
      next.x.type = this.getAttribute('x-type') as ScaleType;
    if (this.hasAttribute('x-position')) {
      next.x.position = this.mergeAxisPosition(
        next.x.position,
        this.getAttribute('x-position'),
        'x'
      );
    }
    if (this.hasAttribute('x-title'))
      next.x.title = this.getAttribute('x-title') || undefined;
    if (this.hasAttribute('x-tick-count'))
      next.x.tickCount = Number(this.getAttribute('x-tick-count'));
    if (this.hasAttribute('x-label-skip'))
      next.x.labelSkip = this.parseLabelSkip(this.getAttribute('x-label-skip'));
    if (this.hasAttribute('x-label-skip-gap'))
      next.x.labelSkipGap = this.parseLabelSkipGap(
        this.getAttribute('x-label-skip-gap')
      );
    if (this.hasAttribute('x-min'))
      next.x.min = this.parseBound(this.getAttribute('x-min'));
    if (this.hasAttribute('x-max'))
      next.x.max = this.parseBound(this.getAttribute('x-max'));
    if (this.hasAttribute('x-padding'))
      next.x.padding = Number(this.getAttribute('x-padding'));
    if (this.hasAttribute('x-reverse'))
      next.x.reverse = this.getAttribute('x-reverse') !== 'false';
    if (this.hasAttribute('x-nice'))
      next.x.nice = this.getAttribute('x-nice') !== 'false';
    if (this.hasAttribute('x-clamp'))
      next.x.clamp = this.getAttribute('x-clamp') !== 'false';
    if (this.hasAttribute('x-base'))
      next.x.base = Number(this.getAttribute('x-base'));
    if (this.hasAttribute('x-constant'))
      next.x.constant = Number(this.getAttribute('x-constant'));

    if (this.hasAttribute('y-type'))
      next.y.type = this.getAttribute('y-type') as ScaleType;
    if (this.hasAttribute('y-position')) {
      next.y.position = this.mergeAxisPosition(
        next.y.position,
        this.getAttribute('y-position'),
        'y'
      );
    }
    if (this.hasAttribute('y-title'))
      next.y.title = this.getAttribute('y-title') || undefined;
    if (this.hasAttribute('y-tick-count'))
      next.y.tickCount = Number(this.getAttribute('y-tick-count'));
    if (this.hasAttribute('y-label-skip'))
      next.y.labelSkip = this.parseLabelSkip(this.getAttribute('y-label-skip'));
    if (this.hasAttribute('y-label-skip-gap'))
      next.y.labelSkipGap = this.parseLabelSkipGap(
        this.getAttribute('y-label-skip-gap')
      );
    if (this.hasAttribute('y-min'))
      next.y.min = this.parseBound(this.getAttribute('y-min'));
    if (this.hasAttribute('y-max'))
      next.y.max = this.parseBound(this.getAttribute('y-max'));
    if (
      this.hasAttribute('y-stacked') ||
      (!inferredTarget && this.hasAttribute('stacked'))
    ) {
      next.y.stacked =
        this.getAttribute('y-stacked') !== 'false' &&
        this.getAttribute('stacked') !== 'false';
    }
    if (this.hasAttribute('y-reverse'))
      next.y.reverse = this.getAttribute('y-reverse') !== 'false';
    if (this.hasAttribute('y-nice'))
      next.y.nice = this.getAttribute('y-nice') !== 'false';
    if (this.hasAttribute('y-clamp'))
      next.y.clamp = this.getAttribute('y-clamp') !== 'false';
    if (this.hasAttribute('y-base'))
      next.y.base = Number(this.getAttribute('y-base'));
    if (this.hasAttribute('y-constant'))
      next.y.constant = Number(this.getAttribute('y-constant'));

    const colorScheme =
      this.getAttribute('color-scheme') || this.getAttribute('scheme');
    if (colorScheme) {
      next.color = {
        ...next.color,
        scheme: colorScheme
      };
    }

    return next;
  }
}

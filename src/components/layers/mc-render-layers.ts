import type {
  BuiltInLayerExtension,
  ChartRenderContext,
  CustomLayerRenderer
} from '../../core/types';
import type { MCLabelElement } from '../mc-label';
import { MCConfigBaseElement } from './mc-config-base';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * `<mc-chart-layer>`
 * Represents a single named visual layer in a chart's layer stack.
 */
export class MCChartLayer extends MCConfigBaseElement {
  static observedAttributes = ['name', 'enabled', 'opacity'];

  #extension?: BuiltInLayerExtension<any, any>;

  get layerName(): string {
    return this.getAttribute('name') ?? '';
  }
  set layerName(val: string) {
    this.setAttribute('name', val);
  }

  get enabled(): boolean {
    return (
      !this.hasAttribute('enabled') ||
      this.getAttribute('enabled') !== 'false'
    );
  }
  set enabled(val: boolean) {
    this.setAttribute('enabled', String(val));
  }

  get opacity(): number {
    return this.hasAttribute('opacity')
      ? Number(this.getAttribute('opacity'))
      : 1;
  }

  get extension(): BuiltInLayerExtension<any, any> | undefined {
    return this.#extension;
  }
  set extension(fn: BuiltInLayerExtension<any, any> | undefined) {
    this.#extension = fn;
    this.notifyChange();
  }
}

/**
 * `<mc-custom-layer>`
 * Nivo-style custom layer component.
 */
export class MCCustomLayer extends MCConfigBaseElement {
  static observedAttributes = ['name', 'enabled', 'order'];

  #renderer?: CustomLayerRenderer<any>;

  get layerName(): string {
    return this.getAttribute('name') || 'custom-layer';
  }
  set layerName(val: string) {
    this.setAttribute('name', val);
  }

  get enabled(): boolean {
    return (
      !this.hasAttribute('enabled') ||
      this.getAttribute('enabled') !== 'false'
    );
  }
  set enabled(val: boolean) {
    this.setAttribute('enabled', String(val));
  }

  get renderer(): CustomLayerRenderer<any> | undefined {
    return this.#renderer;
  }
  set renderer(fn: CustomLayerRenderer<any> | undefined) {
    this.#renderer = fn;
    this.notifyChange();
  }

  public renderIntoContext(ctx: ChartRenderContext<any>): void {
    if (!this.enabled) return;

    if (this.#renderer) {
      const result = this.#renderer(ctx);
      if (typeof result === 'string') {
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', `mc-custom-layer-content`);
        g.innerHTML = result;
        ctx.layerGroup.appendChild(g);
      } else if (result instanceof SVGElement) {
        ctx.layerGroup.appendChild(result);
      }
      return;
    }

    const resolveX = (raw: string | null, fallback = 0): number => {
      if (raw === null) return fallback;
      if (raw.endsWith('%')) {
        return (Number.parseFloat(raw) / 100) * ctx.innerWidth;
      }
      if (ctx.xScale) {
        const num = Number(raw);
        const mapped = ctx.xScale(Number.isNaN(num) ? raw : num);
        if (mapped !== undefined) {
          const bw =
            typeof ctx.xScale.bandwidth === 'function'
              ? ctx.xScale.bandwidth() / 2
              : 0;
          return Number(mapped) + bw;
        }
      }
      const num = Number(raw);
      return Number.isNaN(num) ? fallback : num;
    };

    const resolveY = (raw: string | null, fallback = 0): number => {
      if (raw === null) return fallback;
      if (raw.endsWith('%')) {
        return (Number.parseFloat(raw) / 100) * ctx.innerHeight;
      }
      if (ctx.yScale) {
        const num = Number(raw);
        const mapped = ctx.yScale(Number.isNaN(num) ? raw : num);
        if (mapped !== undefined) {
          const bw =
            typeof ctx.yScale.bandwidth === 'function'
              ? ctx.yScale.bandwidth() / 2
              : 0;
          return Number(mapped) + bw;
        }
      }
      const num = Number(raw);
      return Number.isNaN(num) ? fallback : num;
    };

    const tpl = this.querySelector('template');
    const sourceRoot: Element | DocumentFragment = tpl
      ? (tpl.content.cloneNode(true) as DocumentFragment)
      : this;

    Array.from(sourceRoot.children).forEach((child) => {
      if (child.tagName.toLowerCase() === 'template') return;

      if (child.tagName.toLowerCase() === 'mc-label') {
        const labelEl = child as MCLabelElement;
        const x = child.hasAttribute('data-x')
          ? resolveX(child.getAttribute('data-x'), ctx.innerWidth - 8)
          : child.hasAttribute('x')
          ? resolveX(child.getAttribute('x'), ctx.innerWidth - 8)
          : ctx.innerWidth - 8;
        const y = child.hasAttribute('data-y')
          ? resolveY(child.getAttribute('data-y'), 16)
          : child.hasAttribute('y')
          ? resolveY(child.getAttribute('y'), 16)
          : 16;

        const desc =
          typeof labelEl.toDescriptor === 'function'
            ? labelEl.toDescriptor(x, y)
            : {
                text: child.getAttribute('text') || child.textContent || '',
                x,
                y,
                type: 'custom' as const,
                color: child.getAttribute('color') || ctx.theme.textColor,
                background: child.getAttribute('bg-color') || undefined,
                anchor:
                  (child.getAttribute('anchor') as
                    | 'start'
                    | 'middle'
                    | 'end') || 'end',
                renderMode:
                  (child.getAttribute('mode') as 'svg' | 'foreignObject') ||
                  undefined
              };
        desc.x = x;
        desc.y = y;
        ctx.renderLabel(ctx.layerGroup, desc);
        return;
      }

      const svgNode = this.cloneToSvgNamespace(child, resolveX, resolveY, ctx);
      if (svgNode) {
        ctx.layerGroup.appendChild(svgNode);
      }
    });
  }

  private cloneToSvgNamespace(
    el: Element,
    resolveX: (v: string | null, fb?: number) => number,
    resolveY: (v: string | null, fb?: number) => number,
    ctx: ChartRenderContext<any>
  ): SVGElement | null {
    const tag = el.tagName.toLowerCase();
    if (tag === 'mc-label') {
      return null;
    }

    const svgEl = document.createElementNS(SVG_NS, tag);
    for (const attr of Array.from(el.attributes)) {
      if (attr.name === 'data-x') {
        svgEl.setAttribute('x', String(resolveX(attr.value, 0)));
        if (tag === 'circle')
          svgEl.setAttribute('cx', String(resolveX(attr.value, 0)));
      } else if (attr.name === 'data-y') {
        const y = resolveY(attr.value, 0);
        svgEl.setAttribute('y', String(y));
        if (tag === 'line') {
          svgEl.setAttribute('y1', String(y));
          svgEl.setAttribute('y2', String(y));
          if (!el.hasAttribute('x1') && !el.hasAttribute('data-x1'))
            svgEl.setAttribute('x1', '0');
          if (!el.hasAttribute('x2') && !el.hasAttribute('data-x2'))
            svgEl.setAttribute('x2', String(ctx.innerWidth));
        }
        if (tag === 'circle') svgEl.setAttribute('cy', String(y));
      } else if (attr.name === 'data-x1') {
        svgEl.setAttribute('x1', String(resolveX(attr.value, 0)));
      } else if (attr.name === 'data-x2') {
        svgEl.setAttribute('x2', String(resolveX(attr.value, ctx.innerWidth)));
      } else if (attr.name === 'data-y1') {
        svgEl.setAttribute('y1', String(resolveY(attr.value, 0)));
      } else if (attr.name === 'data-y2') {
        svgEl.setAttribute('y2', String(resolveY(attr.value, ctx.innerHeight)));
      } else {
        svgEl.setAttribute(attr.name, attr.value);
      }
    }

    Array.from(el.children).forEach((child) => {
      if (child.tagName.toLowerCase() === 'mc-label') {
        const x = child.hasAttribute('data-x')
          ? resolveX(child.getAttribute('data-x'), ctx.innerWidth - 10)
          : resolveX(child.getAttribute('x'), ctx.innerWidth - 10);
        const y = child.hasAttribute('data-y')
          ? resolveY(child.getAttribute('data-y'), 0) - 8
          : resolveY(child.getAttribute('y'), 0);
        ctx.renderLabel(svgEl, {
          text: child.getAttribute('text') || child.textContent || '',
          x,
          y,
          type: 'custom',
          anchor:
            (child.getAttribute('anchor') as 'start' | 'middle' | 'end') ||
            'end',
          color: child.getAttribute('color') || ctx.theme.textColor,
          background: child.getAttribute('bg-color') || undefined,
          renderMode:
            (child.getAttribute('mode') as 'svg' | 'foreignObject') || undefined
        });
      } else {
        const clonedChild = this.cloneToSvgNamespace(
          child,
          resolveX,
          resolveY,
          ctx
        );
        if (clonedChild) svgEl.appendChild(clonedChild);
      }
    });

    if (el.children.length === 0 && el.textContent) {
      svgEl.textContent = el.textContent;
    }

    return svgEl;
  }
}

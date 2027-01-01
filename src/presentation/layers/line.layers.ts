import { recordLayerItem } from '../../core/chart-layers';
import { renderLegendLayer } from '../../core/scale-manager';
import type { ChartRenderContext, LineSeries } from '../../core/types';
import type { ComputedLinePointModel, ComputedLineSeriesModel, LineChartModel } from '../../models/line.model';
import {
  renderLineAreaItem,
  renderLinePathItem,
  renderLinePointItem
} from '../items/line.item';
import {
  buildLineSliceEventReg,
  createLineCrosshairs,
  getLineSliceBounds,
  showLineSliceTooltip
} from './line-slice-interaction';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_WEBGL_SVG_LABELS = 500;

function tryRenderLineWebGL(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  forceEnableArea?: boolean
): boolean {
  if (ctx.state.__webglPending) {
    ctx.layerGroup.replaceChildren();
    return true;
  }
  if (ctx.renderer !== 'webgl' || !ctx.webgl?.renderLineLayer) {
    return false;
  }
  if (ctx.state.__lineWebglRendered) {
    ctx.layerGroup.replaceChildren();
    return true;
  }
  const options = ctx.state.__lineWebglOptions ?? {
    renderAreas: Boolean(
      model.enableArea ||
        forceEnableArea ||
        model.stacked ||
        ctx.scaleConfig.y.stacked
    ),
    renderLines: true,
    renderPoints: true,
    enableSlices: model.enableSlices
  };
  if (ctx.webgl.renderLineLayer(model, ctx, options)) {
    ctx.state.__lineWebglRendered = true;
    return true;
  }
  return false;
}

function cleanupLineWebGLOverlay(layerGroup: Element): void {
  layerGroup.querySelector('.mc-line-webgl-hit')?.remove();
  layerGroup.querySelector('.mc-line-webgl-highlight')?.remove();
}

/**
 * Dumb Presentation Layer for Line Areas (`areas` layer).
 */
export function renderLineAreasLayer(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  defs?: Element | null,
  forceEnable?: boolean
): void {
  if (tryRenderLineWebGL(model, ctx, forceEnable)) return;
  cleanupLineWebGLOverlay(ctx.layerGroup);
  if (
    !model.enableArea &&
    !forceEnable &&
    !model.stacked &&
    !ctx.scaleConfig.y.stacked
  ) {
    return;
  }
  model.series.forEach((s) => {
    const areaPath = renderLineAreaItem(s, ctx, defs);
    if (areaPath) {
      ctx.layerGroup.appendChild(areaPath);
      recordLayerItem(ctx, s, areaPath, ctx.layerGroup);
    }
  });
}

/**
 * Dumb Presentation Layer for Line Paths (`lines` layer).
 */
export function renderLinesLayer(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  defs?: Element | null
): void {
  if (tryRenderLineWebGL(model, ctx)) return;
  cleanupLineWebGLOverlay(ctx.layerGroup);
  model.series.forEach((s) => {
    const linePath = renderLinePathItem(s, ctx, defs);
    if (linePath) {
      ctx.layerGroup.appendChild(linePath);
      recordLayerItem(ctx, s, linePath, ctx.layerGroup);
    }
  });
}

/**
 * Dumb Presentation Layer for Line Data Points (`points` layer).
 */
export function renderLinePointsLayer(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>
): void {
  if (tryRenderLineWebGL(model, ctx)) return;
  cleanupLineWebGLOverlay(ctx.layerGroup);
  model.series.forEach((s) => {
    s.points.forEach((pt) => {
      if (pt.defined === false || pt.radius <= 0) return;
      const circle = renderLinePointItem(pt, ctx);
      ctx.layerGroup.appendChild(circle);
      recordLayerItem(ctx, pt, circle, ctx.layerGroup);
    });
  });
}

/**
 * Dumb Presentation Layer for Line Point Labels (`pointLabels` layer).
 */
export function renderLinePointLabelsLayer(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  forceEnable?: boolean
): void {
  if (!model.enablePointLabels && !forceEnable) return;
  if (ctx.state.__webglPending) return;
  if (ctx.renderer === 'webgl') {
    let totalPoints = 0;
    for (const s of model.series) totalPoints += s.points.length;
    if (totalPoints > MAX_WEBGL_SVG_LABELS) return;
  }

  model.series.forEach((s) => {
    s.points.forEach((pt) => {
      if (pt.defined === false) return;
      const label = ctx.renderLabel(ctx.layerGroup, {
        id: `point-label-${s.id}-${pt.pointIndex}`,
        text: pt.raw.label !== undefined ? pt.label : ctx.i18n.formatNumber(pt.yValue, { useGrouping: false }),
        x: pt.px,
        y: pt.py - 14,
        type: 'data',
        anchor: 'middle',
        baseline: 'middle',
        fontSize: Math.max(10, ctx.theme.fontSize - 1),
        fontWeight: 600,
        color: pt.threshold.style.labelColor ?? pt.color,
        icon: pt.threshold.style.icon,
        datum: {
          id: s.id,
          x: pt.xValue,
          y: pt.yValue,
          value: pt.yValue,
          isUnderThreshold: pt.threshold.isUnderThreshold
        }
      });
      recordLayerItem(ctx, pt, label, ctx.layerGroup);
    });
  });
}

/**
 * Dumb Presentation Layer for Line Extreme Value Labels (`pointLabels` layer, Issue #381).
 *
 * Renders each series' min/max value as text through the same `ctx.renderLabel`
 * pipeline as point labels, inside the existing `pointLabels` layer — so the
 * `layers` list, label overrides, threshold styling, i18n formatting, and the
 * WebGL SVG-overlay fallback all keep working with no extra wiring.
 *
 * Skipped entirely while all-point labels are active (`enablePointLabels`,
 * `labels: [{ target: 'data' }]`, or an explicit `<mc-chart-layer name="pointLabels">`)
 * to avoid duplicating text on the extreme points.
 */
export function renderLineExtremeLabels(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>,
  pointLabelsActive: boolean
): void {
  if ((!model.showMax && !model.showMin) || pointLabelsActive) return;
  if (ctx.state.__webglPending) return;

  const renderExtreme = (
    s: ComputedLineSeriesModel,
    pt: ComputedLinePointModel,
    kind: 'max' | 'min'
  ): void => {
    const label = ctx.renderLabel(ctx.layerGroup, {
      id: `extreme-label-${s.id}-${kind}`,
      text:
        pt.raw.label !== undefined
          ? pt.label
          : ctx.i18n.formatNumber(pt.yValue, { useGrouping: false }),
      x: pt.px,
      // Max sits above the point, min below — mirroring point-label clearance
      y: kind === 'max' ? pt.py - 14 : pt.py + 14,
      type: 'data',
      anchor: 'middle',
      baseline: 'middle',
      fontSize: Math.max(10, ctx.theme.fontSize - 1),
      fontWeight: 700,
      color: pt.threshold.style.labelColor ?? pt.color,
      icon: pt.threshold.style.icon,
      datum: {
        id: s.id,
        x: pt.xValue,
        y: pt.yValue,
        value: pt.yValue,
        isExtreme: kind,
        isUnderThreshold: pt.threshold.isUnderThreshold
      }
    });
    recordLayerItem(ctx, pt, label, ctx.layerGroup);
  };

  model.series.forEach((s) => {
    if (model.showMax && s.maxPoint) renderExtreme(s, s.maxPoint, 'max');
    // Skip when the same point is both min and max (flat or single-point series)
    if (model.showMin && s.minPoint && s.minPoint !== s.maxPoint) {
      renderExtreme(s, s.minPoint, 'min');
    }
  });
}

/**
 * Dumb Presentation Layer for Line Crosshair & Hover Slices (`slices` layer).
 */
export function renderLineSlicesLayer(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>
): void {
  if (!model.enableSlices || ctx.isInteractive === false) return;
  if (ctx.state.__webglPending) return;
  if (ctx.renderer === 'webgl' && ctx.state.__lineWebglRendered) return;
  if (model.series.length === 0 || model.series[0].points.length === 0) return;

  const firstPoints = model.series[0].points;
  const step = ctx.innerWidth / firstPoints.length;
  const crosshairs = createLineCrosshairs(model, ctx);

  firstPoints.forEach((pt, idx) => {
    const { left, width } = getLineSliceBounds(pt.px, ctx.innerWidth, step);
    const sliceRect = document.createElementNS(SVG_NS, 'rect');
    sliceRect.setAttribute('class', 'mc-slice-hit');
    sliceRect.setAttribute('x', String(left));
    sliceRect.setAttribute('y', '0');
    sliceRect.setAttribute('width', String(width));
    sliceRect.setAttribute('height', String(ctx.innerHeight));
    sliceRect.setAttribute('fill', 'transparent');
    sliceRect.style.cursor = 'crosshair';

    let hovering = false;
    sliceRect.addEventListener('mousemove', (event) => {
      if (hovering) return;
      hovering = true;
      showLineSliceTooltip(model, idx, ctx, event, crosshairs);
    });
    sliceRect.addEventListener('mouseleave', () => {
      hovering = false;
      crosshairs.hide();
      ctx.hideTooltip();
    });

    ctx.registerEventTarget(sliceRect, buildLineSliceEventReg(model, idx));
    ctx.layerGroup.appendChild(sliceRect);
    const sliceModelPoints = model.series
      .map((s) => s.points[idx])
      .filter((p): p is ComputedLinePointModel => Boolean(p));
    recordLayerItem(
      ctx,
      {
        index: idx,
        xValue: pt.xValue,
        px: pt.px,
        left,
        width,
        points: sliceModelPoints
      },
      sliceRect,
      ctx.layerGroup
    );
  });
}

/**
 * Dumb Presentation Layer for Line Legends (`legends` layer).
 */
export function renderLineLegendsLayer(
  model: LineChartModel,
  ctx: ChartRenderContext<LineSeries[]>
): void {
  renderLegendLayer(
    ctx,
    model.series.map((s) => ({ id: s.id, label: s.id, color: s.color })),
    'bottom'
  );
}

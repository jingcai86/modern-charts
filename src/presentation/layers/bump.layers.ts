import { joinChartItems } from '../../core/chart-item-join';
import { recordLayerItem } from '../../core/chart-layers';
import { physicalTextAnchor } from '../../core/i18n';
import { renderLegendLayer } from '../../core/scale-manager';
import type {
  BumpLabelLayerItem,
  BumpSeries,
  ChartRenderContext
} from '../../core/types';
import {
  buildBumpPathD,
  type BumpChartModel,
  type BumpPathCoord,
  type ComputedBumpPointModel
} from '../../models/bump.model';
import {
  renderBumpPointItem,
  renderBumpSeriesItem
} from '../items/bump.item';

interface BumpSeriesFrame {
  coords: BumpPathCoord[];
  stepWidth: number;
  xPadding: number;
  interpolation: BumpChartModel['interpolation'];
}

interface BumpPointFrame {
  px: number;
  py: number;
  radius: number;
}

const seriesFrames = new WeakMap<SVGGElement, BumpSeriesFrame>();
const pointFrames = new WeakMap<SVGGElement, BumpPointFrame>();

function coordsFromSeries(
  points: readonly ComputedBumpPointModel[]
): BumpPathCoord[] {
  return points.map((p) => ({ px: p.px, py: p.py, defined: p.defined }));
}

function canInterpolateSeries(
  from: readonly BumpPathCoord[],
  to: readonly BumpPathCoord[]
): boolean {
  if (from.length !== to.length || from.length === 0) return false;
  for (let i = 0; i < from.length; i += 1) {
    if (from[i].defined !== to[i].defined) return false;
  }
  return true;
}

/**
 * Dumb Presentation Layer for Bump Series Trajectories (`lines` layer).
 */
export function renderBumpLinesLayer(
  model: BumpChartModel,
  ctx: ChartRenderContext<BumpSeries[]>
): void {
  const renderable = model.series.filter((s) => Boolean(s.linePathD));
  joinChartItems(
    ctx.layerGroup,
    renderable,
    (s) => s.id,
    ctx.animationConfig,
    (group, series, { initial, motion }) => {
      const path = renderBumpSeriesItem(series, ctx, initial);
      if (!path) {
        group.replaceChildren();
        return;
      }
      group.replaceChildren(path);
      recordLayerItem(ctx, series, path, group);

      const targetCoords = coordsFromSeries(series.points);
      const targetFrame: BumpSeriesFrame = {
        coords: targetCoords,
        stepWidth: model.stepWidth,
        xPadding: model.xPadding,
        interpolation: model.interpolation
      };
      const prev = seriesFrames.get(group);
      seriesFrames.set(group, targetFrame);

      if (!motion) return;

      if (prev && canInterpolateSeries(prev.coords, targetCoords)) {
        const fromCoords = prev.coords.map((c) => ({ ...c }));
        const changed = fromCoords.some(
          (c, i) =>
            c.defined &&
            (c.px !== targetCoords[i].px || c.py !== targetCoords[i].py)
        );
        if (!changed && prev.interpolation === model.interpolation && prev.xPadding === model.xPadding) {
          return;
        }
        path.setAttribute('data-animated', 'true');
        motion(
          (t) => {
            const currentCoords: BumpPathCoord[] = targetCoords.map((to, i) => {
              const from = fromCoords[i];
              if (!to.defined) return to;
              return {
                px: from.px + (to.px - from.px) * t,
                py: from.py + (to.py - from.py) * t,
                defined: true
              };
            });
            targetFrame.coords = currentCoords;
            path.setAttribute(
              'd',
              t === 1
                ? series.linePathD
                : buildBumpPathD(
                    currentCoords,
                    model.interpolation,
                    model.stepWidth,
                    model.xPadding
                  )
            );
          },
          () => {
            targetFrame.coords = targetCoords;
            path.setAttribute('d', series.linePathD);
          }
        );
      } else {
        path.setAttribute('data-animated', 'true');
        motion(
          (t) => {
            path.setAttribute('stroke-opacity', String(t));
          },
          () => {
            path.setAttribute('stroke-opacity', '1');
          }
        );
      }
    },
    (group, motion) => {
      const path = group.querySelector<SVGPathElement>('.mc-bump-line');
      if (!path) return;
      const startOpacity = Number(path.getAttribute('stroke-opacity') ?? 1);
      motion((t) => {
        path.setAttribute('stroke-opacity', String(Math.max(0, startOpacity * (1 - t))));
      });
    }
  );
}

/**
 * Dumb Presentation Layer for Bump Rank Point Markers (`points` layer).
 * Automatically omits missing-rank (`defined: false`) points.
 */
export function renderBumpPointsLayer(
  model: BumpChartModel,
  ctx: ChartRenderContext<BumpSeries[]>
): void {
  const activePoints: ComputedBumpPointModel[] =
    model.enablePoints && model.pointSize > 0
      ? model.series.flatMap((s) => s.points.filter((p) => p.defined))
      : [];

  joinChartItems(
    ctx.layerGroup,
    activePoints,
    (pt) => pt.id,
    ctx.animationConfig,
    (group, pt, { initial, motion }) => {
      const circle = renderBumpPointItem(pt, ctx, initial);
      group.replaceChildren(circle);
      recordLayerItem(ctx, pt, circle, group);

      const target: BumpPointFrame = {
        px: pt.px,
        py: pt.py,
        radius: pt.radius
      };
      const prev = pointFrames.get(group);
      const frame: BumpPointFrame = { ...target };
      pointFrames.set(group, frame);

      if (!motion) return;
      const from: BumpPointFrame = prev
        ? { ...prev }
        : { px: pt.px, py: pt.py, radius: 0 };

      if (
        from.px === target.px &&
        from.py === target.py &&
        from.radius === target.radius
      ) {
        return;
      }

      circle.setAttribute('data-animated', 'true');
      motion(
        (t) => {
          frame.px = from.px + (target.px - from.px) * t;
          frame.py = from.py + (target.py - from.py) * t;
          frame.radius = from.radius + (target.radius - from.radius) * t;
          circle.setAttribute('cx', String(frame.px));
          circle.setAttribute('cy', String(frame.py));
          circle.setAttribute('r', String(Math.max(0, frame.radius)));
        },
        () => {
          frame.px = target.px;
          frame.py = target.py;
          frame.radius = target.radius;
          circle.setAttribute('cx', String(target.px));
          circle.setAttribute('cy', String(target.py));
          circle.setAttribute('r', String(target.radius));
        }
      );
    },
    (group, motion) => {
      const circle = group.querySelector<SVGCircleElement>('.mc-bump-point');
      const frame = pointFrames.get(group);
      if (!circle || !frame) return;
      const startR = frame.radius;
      motion((t) => {
        frame.radius = Math.max(0, startR * (1 - t));
        circle.setAttribute('r', String(frame.radius));
        circle.style.opacity = String(Math.max(0, 1 - t));
      });
    }
  );
}

/**
 * Dumb Presentation Layer for Bump Start & End Series Labels (`labels` layer).
 */
export function renderBumpLabelsLayer(
  model: BumpChartModel,
  ctx: ChartRenderContext<BumpSeries[]>
): void {
  if (!model.enableLabels) return;
  if (!model.startLabel && !model.endLabel) return;

  ctx.layerGroup.setAttribute('pointer-events', 'none');
  const fontSize = Math.max(10, ctx.theme.fontSize - 1);

  const renderLabelGroup = (
    items: readonly BumpLabelLayerItem[],
    side: 'left' | 'right'
  ) => {
    const anchor = physicalTextAnchor(side === 'left' ? 'end' : 'start', ctx.i18n.direction);
    const innerClearance = ctx.state?.__legendInnerClearance?.[side] as number | undefined;
    const axisSpace =
      ctx.legendConfig?.enabled &&
      ctx.legendConfig.position.startsWith(side) &&
      innerClearance
        ? Math.min(ctx.margin[side], innerClearance)
        : ctx.margin[side];
    const maxWidth = Math.max(40, axisSpace - 16);
    items.forEach((item) => {
      const rendered = ctx.renderLabel(ctx.layerGroup, {
        id: item.id,
        text: item.text,
        x: item.x,
        y: item.y,
        type: 'data',
        className: 'mc-bump-label',
        anchor,
        baseline: 'middle',
        maxWidth,
        fontSize,
        fontWeight: 600,
        color: item.color,
        datum: {
          id: item.seriesId,
          seriesId: item.seriesId,
          position: item.position,
          step: item.step,
          rank: item.rank
        }
      });
      if (rendered) {
        rendered.setAttribute('data-series-id', item.seriesId);
        rendered.setAttribute('data-label-position', item.position);
        recordLayerItem(ctx, item, rendered, ctx.layerGroup);
      }
    });
  };

  const reverseX = ctx.scaleConfig?.x?.reverse;
  if (model.startLabel) {
    renderLabelGroup(model.startLabels, reverseX ? 'right' : 'left');
  }

  if (model.endLabel) {
    renderLabelGroup(model.endLabels, reverseX ? 'left' : 'right');
  }
}

/**
 * Dumb Presentation Layer for Bump Legends (`legends` layer).
 */
export function renderBumpLegendsLayer(
  model: BumpChartModel,
  ctx: ChartRenderContext<BumpSeries[]>
): void {
  renderLegendLayer(
    ctx,
    model.series.map((s) => ({
      id: s.id,
      label: s.id,
      color: s.color
    })),
    'bottom'
  );
}

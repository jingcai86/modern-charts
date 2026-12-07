import { joinChartItems, type ItemMotion } from '../../core/chart-item-join';
import { recordLayerItem } from '../../core/chart-layers';
import { physicalTextAnchor } from '../../core/i18n';
import { renderLegendLayer } from '../../core/scale-manager';
import type { ChartRenderContext, RadialBarGroup } from '../../core/types';
import {
  radialBarArcCentroid,
  radialBarArcPath,
  type ComputedRadialBarArcModel,
  type ComputedRadialBarLabelModel,
  type RadialBarArcGeometry,
  type RadialBarChartModel
} from '../../models/radial-bar.model';
import { renderRadialBarArcItem } from '../items/radial-bar.item';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface DrawnRadialBarArc {
  geometry: RadialBarArcGeometry;
}

const drawnArcs = new WeakMap<SVGGElement, DrawnRadialBarArc>();
const movingArcs = new WeakMap<
  ComputedRadialBarArcModel,
  { current: DrawnRadialBarArc; motion: ItemMotion }
>();

const geometryFields: readonly (keyof RadialBarArcGeometry)[] = [
  'startAngle',
  'endAngle',
  'innerRadius',
  'outerRadius',
  'cornerRadius',
  'padAngle'
];

function collapseArc(geometry: RadialBarArcGeometry): RadialBarArcGeometry {
  return {
    ...geometry,
    endAngle: geometry.startAngle
  };
}

function tweenRadialBarArc(
  path: SVGPathElement,
  current: DrawnRadialBarArc,
  target: RadialBarArcGeometry,
  motion: ItemMotion,
  onFinish?: () => void
): void {
  const from = current.geometry;
  const frame: RadialBarArcGeometry = { ...from };
  current.geometry = frame;
  motion(
    (t) => {
      for (const field of geometryFields) {
        frame[field] = from[field] + (target[field] - from[field]) * t;
      }
      path.setAttribute('d', radialBarArcPath(frame));
    },
    () => {
      current.geometry = target;
      path.setAttribute('d', radialBarArcPath(target));
      onFinish?.();
    }
  );
}

/**
 * Renders the concentric radial grid lines, angular circular spoke grid lines,
 * and outer circular value ticks.
 */
export function renderRadialBarGridLayer(
  model: RadialBarChartModel,
  ctx: ChartRenderContext<RadialBarGroup[]>
): void {
  if (
    !model.enableRadialGrid &&
    !model.enableCircularGrid &&
    !model.enableValueTicks
  ) {
    return;
  }

  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('class', 'mc-radial-bar-grid');
  g.setAttribute('transform', `translate(${model.cx}, ${model.cy})`);

  if (model.enableRadialGrid) {
    for (const line of model.grid.radialLines) {
      if (line.isFullCircle) {
        const circle = document.createElementNS(SVG_NS, 'circle');
        circle.setAttribute('class', 'mc-radial-bar-grid-ring');
        circle.setAttribute('r', String(line.radius));
        circle.setAttribute('fill', 'none');
        circle.setAttribute('stroke', ctx.theme.gridColor);
        circle.setAttribute('stroke-width', '1');
        circle.setAttribute('stroke-opacity', '0.6');
        circle.setAttribute('stroke-dasharray', '2,3');
        g.appendChild(circle);
      } else if (line.pathD) {
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('class', 'mc-radial-bar-grid-ring');
        path.setAttribute('d', line.pathD);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', ctx.theme.gridColor);
        path.setAttribute('stroke-width', '1');
        path.setAttribute('stroke-opacity', '0.6');
        path.setAttribute('stroke-dasharray', '2,3');
        g.appendChild(path);
      }
    }
  }

  if (model.enableCircularGrid) {
    for (const spoke of model.grid.circularSpokes) {
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('class', 'mc-radial-bar-grid-spoke');
      line.setAttribute('x1', String(spoke.innerPoint[0]));
      line.setAttribute('y1', String(spoke.innerPoint[1]));
      line.setAttribute('x2', String(spoke.outerPoint[0]));
      line.setAttribute('y2', String(spoke.outerPoint[1]));
      line.setAttribute('stroke', ctx.theme.gridColor);
      line.setAttribute('stroke-width', '1');
      line.setAttribute('stroke-opacity', '0.55');
      g.appendChild(line);
    }
  }

  if (model.enableValueTicks) {
    for (const tick of model.grid.valueTicks) {
      const tickLine = document.createElementNS(SVG_NS, 'line');
      tickLine.setAttribute('class', 'mc-radial-bar-value-tick');
      tickLine.setAttribute('x1', String(tick.outerPoint[0]));
      tickLine.setAttribute('y1', String(tick.outerPoint[1]));
      tickLine.setAttribute('x2', String(tick.tickEndPoint[0]));
      tickLine.setAttribute('y2', String(tick.tickEndPoint[1]));
      tickLine.setAttribute('stroke', ctx.theme.axisColor);
      tickLine.setAttribute('stroke-width', '1');
      tickLine.setAttribute('stroke-opacity', '0.7');
      g.appendChild(tickLine);

      const formatted = ctx.i18n.formatNumber(tick.value, {
        maximumFractionDigits: 2
      });
      const label = ctx.renderLabel(g, {
        id: `radial-bar-tick-${tick.index}`,
        text: formatted,
        x: tick.labelPoint[0],
        y: tick.labelPoint[1],
        type: 'axis-tick',
        anchor: physicalTextAnchor(tick.labelAnchor, ctx.i18n.direction),
        baseline: 'middle',
        fontSize: Math.max(9, ctx.theme.fontSize - 2),
        fontWeight: 500,
        color: ctx.theme.axisColor,
        datum: { value: tick.value, angle: tick.angle }
      });
      if (label) {
        label.classList.add('mc-radial-bar-value-tick-label');
        ctx.registerEventTarget(label, {
          target: 'axis',
          category: 'axis',
          id: `radial-tick-${tick.index}`,
          data: {
            axis: 'radial',
            part: 'tick',
            value: tick.value,
            label: formatted,
            index: tick.index,
            count: model.grid.valueTicks.length
          }
        });
      }
    }
  }

  ctx.layerGroup.appendChild(g);
  recordLayerItem(ctx, model.grid, g, g);
}

/**
 * Renders full-sweep background track arcs behind each category ring.
 */
export function renderRadialBarTracksLayer(
  model: RadialBarChartModel,
  ctx: ChartRenderContext<RadialBarGroup[]>
): void {
  if (!model.enableTracks || model.tracks.length === 0) return;
  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('class', 'mc-radial-bar-tracks');
  g.setAttribute('transform', `translate(${model.cx}, ${model.cy})`);
  g.setAttribute('pointer-events', 'none');

  for (const track of model.tracks) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('class', 'mc-radial-bar-track');
    path.setAttribute('data-category', track.category);
    path.setAttribute('data-ring-index', String(track.ringIndex));
    path.setAttribute('d', track.pathD);
    path.setAttribute('fill', model.trackColor);
    path.setAttribute('fill-opacity', String(model.trackOpacity));
    g.appendChild(path);
    recordLayerItem(ctx, track, path, g);
  }

  ctx.layerGroup.appendChild(g);
}

/**
 * Renders interactive radial bar arc segments with keyed enter/update/exit transitions.
 */
export function renderRadialBarBarsLayer(
  model: RadialBarChartModel,
  ctx: ChartRenderContext<RadialBarGroup[]>
): void {
  const center = `translate(${model.cx}, ${model.cy})`;

  joinChartItems(
    ctx.layerGroup,
    model.arcs,
    (arc) => arc.transitionKey,
    ctx.animationConfig,
    (group, arc, { initial, entered, motion }) => {
      group.setAttribute('transform', center);
      const path = renderRadialBarArcItem(arc, ctx, initial);
      group.replaceChildren(path);
      recordLayerItem(ctx, arc, path, group);

      const target = arc.geometry;
      const prior = drawnArcs.get(group)?.geometry;
      const current: DrawnRadialBarArc = { geometry: target };
      drawnArcs.set(group, current);

      if (!motion) return;
      const from = prior ?? collapseArc(target);
      if (geometryFields.every((field) => from[field] === target[field])) {
        return;
      }

      current.geometry = from;
      movingArcs.set(arc, { current, motion });
      path.setAttribute('data-animated', 'true');
      path.setAttribute('data-item-transition', entered ? 'enter' : 'update');
      tweenRadialBarArc(path, current, target, motion, () => {
        path.removeAttribute('data-item-transition');
      });
    },
    (group, motion) => {
      const state = drawnArcs.get(group);
      const path = group.querySelector<SVGPathElement>('.mc-radial-bar-arc');
      if (!state || !path) return;
      tweenRadialBarArc(path, state, collapseArc(state.geometry), motion);
    }
  );
}

/**
 * Renders ring category labels at the start angle and value labels inside wide arcs.
 */
export function renderRadialBarLabelsLayer(
  model: RadialBarChartModel,
  ctx: ChartRenderContext<RadialBarGroup[]>
): void {
  if (!model.enableLabels) return;
  ctx.layerGroup.setAttribute('pointer-events', 'none');

  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('class', 'mc-radial-bar-labels');
  g.setAttribute('transform', `translate(${model.cx}, ${model.cy})`);

  // 1. Ring category labels near startAngle
  for (const ring of model.rings) {
    const labelModel: ComputedRadialBarLabelModel = {
      kind: 'category',
      id: `radial-bar-category-${ring.index}`,
      text: ring.id,
      x: ring.labelPoint[0],
      y: ring.labelPoint[1],
      anchor: ring.labelAnchor,
      category: ring.id,
      value: ring.total
    };
    const labelEl = ctx.renderLabel(g, {
      id: labelModel.id,
      text: ring.id,
      x: ring.labelPoint[0],
      y: ring.labelPoint[1],
      type: 'axis-tick',
      anchor: physicalTextAnchor(ring.labelAnchor, ctx.i18n.direction),
      baseline: 'middle',
      maxWidth: 110,
      fontSize: Math.max(10, ctx.theme.fontSize - 1),
      fontWeight: 600,
      color: ctx.theme.textColor,
      datum: {
        category: ring.id,
        total: ring.total,
        ringIndex: ring.index
      }
    });
    if (labelEl) {
      labelEl.classList.add('mc-radial-bar-category-label');
      labelEl.setAttribute('data-category', ring.id);
      recordLayerItem(ctx, labelModel, labelEl, g);
    }
  }

  // 2. Optional inline arc value labels for segments with enough room
  for (const arc of model.arcs) {
    const sweep = Math.abs(arc.endAngle - arc.startAngle);
    const arcLen = sweep * arc.midRadius;
    const thickness = arc.outerRadius - arc.innerRadius;
    if (arcLen < 26 || thickness < 14) continue;

    const text = ctx.i18n.formatNumber(arc.value, { useGrouping: false });
    const labelModel: ComputedRadialBarLabelModel = {
      kind: 'value',
      id: `radial-bar-value-${arc.index}`,
      text,
      x: arc.centroid[0],
      y: arc.centroid[1],
      anchor: 'middle',
      category: arc.category,
      seriesId: arc.seriesId,
      value: arc.value,
      percentage: arc.percentage,
      color: arc.color,
      arc
    };

    const labelEl = ctx.renderLabel(g, {
      id: labelModel.id,
      text,
      x: arc.centroid[0],
      y: arc.centroid[1],
      type: 'arc',
      anchor: 'middle',
      baseline: 'middle',
      maxWidth: Math.max(12, arcLen - 6),
      fontSize: Math.max(9, Math.min(ctx.theme.fontSize - 2, thickness - 4)),
      fontWeight: 700,
      color: '#ffffff',
      datum: {
        id: arc.id,
        category: arc.category,
        seriesId: arc.seriesId,
        value: arc.value,
        percentage: arc.percentage
      }
    });
    if (!labelEl) continue;
    labelEl.classList.add('mc-radial-bar-value-label');
    recordLayerItem(ctx, labelModel, labelEl, g);

    const moving = movingArcs.get(arc);
    if (!moving) continue;
    const baseTransform = labelEl.getAttribute('transform') ?? '';
    moving.motion(
      () => {
        const geom = moving.current.geometry;
        const curMidR = (geom.innerRadius + geom.outerRadius) / 2;
        const hide =
          Math.abs(geom.endAngle - geom.startAngle) * curMidR < 26 ||
          geom.outerRadius - geom.innerRadius < 14;
        const [x, y] = radialBarArcCentroid(geom);
        labelEl.setAttribute(
          'transform',
          `translate(${x - arc.centroid[0]}, ${y - arc.centroid[1]}) ${baseTransform}`
        );
        labelEl.style.visibility = hide ? 'hidden' : '';
      },
      () => {
        labelEl.setAttribute('transform', baseTransform);
        labelEl.style.visibility = '';
      }
    );
  }

  ctx.layerGroup.appendChild(g);
}

/**
 * Renders the unified legend layer for series keys with interactive hover
 * highlight and click/keyboard series visibility toggling.
 */
export function renderRadialBarLegendsLayer(
  model: RadialBarChartModel,
  ctx: ChartRenderContext<RadialBarGroup[]>,
  onToggleSeries?: (seriesId: string) => void
): void {
  renderLegendLayer(
    ctx,
    model.series.map((s) => ({
      id: s.id,
      label: s.id,
      color: s.color,
      value: s.total
    })),
    'bottom'
  );

  const hiddenMap = new Map(model.series.map((s) => [s.id, s.hidden]));
  const legendItems = ctx.layerGroup.querySelectorAll<SVGGElement>(
    '.mc-legend-item[data-legend-kind="series"]'
  );

  const applySeriesHighlight = (seriesId: string | null) => {
    const allArcs =
      ctx.rootGroup.querySelectorAll<SVGPathElement>('.mc-radial-bar-arc');
    for (const el of allArcs) {
      if (!seriesId) {
        el.removeAttribute('data-focus-state');
        el.style.opacity = '';
      } else {
        const isActive = el.getAttribute('data-series-id') === seriesId;
        el.setAttribute('data-focus-state', isActive ? 'active' : 'dimmed');
        el.style.opacity = isActive ? '1' : '0.25';
      }
    }
  };

  for (const itemG of legendItems) {
    const seriesId = itemG.getAttribute('data-legend-id') || '';
    if (!seriesId) continue;
    const isHidden = hiddenMap.get(seriesId) === true;
    itemG.setAttribute('data-hidden', String(isHidden));
    itemG.setAttribute('aria-pressed', String(!isHidden));
    if (isHidden) {
      itemG.style.opacity = '0.38';
    }

    if (ctx.isInteractive === false) continue;

    itemG.addEventListener('mouseenter', () => {
      if (!hiddenMap.get(seriesId)) applySeriesHighlight(seriesId);
    });
    itemG.addEventListener('mouseleave', () => {
      applySeriesHighlight(null);
    });
    itemG.addEventListener('focus', () => {
      if (!hiddenMap.get(seriesId)) applySeriesHighlight(seriesId);
    });
    itemG.addEventListener('blur', () => {
      applySeriesHighlight(null);
    });

    if (onToggleSeries) {
      itemG.addEventListener('click', () => {
        applySeriesHighlight(null);
        onToggleSeries(seriesId);
      });
      itemG.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          applySeriesHighlight(null);
          onToggleSeries(seriesId);
        }
      });
    }
  }
}

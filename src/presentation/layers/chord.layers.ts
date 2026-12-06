import { joinChartItems, type ItemMotion } from '../../core/chart-item-join';
import { recordLayerItem } from '../../core/chart-layers';
import { physicalTextAnchor } from '../../core/i18n';
import { renderLegendLayer } from '../../core/scale-manager';
import { allocateUniqueSvgId } from '../../core/threshold-clip';
import type { ChartRenderContext, ChordData } from '../../core/types';
import {
  chordArcPath,
  chordRibbonPath,
  computeChordRibbonEndpoints,
  polarPoint,
  type ChordArcGeometry,
  type ChordChartModel,
  type ChordRibbonGeometry,
  type ComputedChordArcModel
} from '../../models/chord.model';
import { renderChordArcItem, renderChordRibbonItem } from '../items/chord.item';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface DrawnChordArc {
  geometry: ChordArcGeometry;
}

interface DrawnChordRibbon {
  geometry: ChordRibbonGeometry;
  gradient?: Element;
}

const drawnArcs = new WeakMap<SVGGElement, DrawnChordArc>();
const movingArcs = new WeakMap<
  ComputedChordArcModel,
  { current: DrawnChordArc; motion: ItemMotion }
>();
const drawnRibbons = new WeakMap<SVGGElement, DrawnChordRibbon>();

const arcFields: readonly (keyof ChordArcGeometry)[] = [
  'startAngle',
  'endAngle',
  'innerRadius',
  'outerRadius'
];

const ribbonNumericFields = [
  'sourceStartAngle',
  'sourceEndAngle',
  'targetStartAngle',
  'targetEndAngle',
  'radius'
] as const;

function collapseArcGeometry(geometry: ChordArcGeometry): ChordArcGeometry {
  const mid = (geometry.startAngle + geometry.endAngle) / 2;
  return { ...geometry, startAngle: mid, endAngle: mid };
}

function collapseRibbonGeometry(
  geometry: ChordRibbonGeometry
): ChordRibbonGeometry {
  const srcMid = (geometry.sourceStartAngle + geometry.sourceEndAngle) / 2;
  const tgtMid = (geometry.targetStartAngle + geometry.targetEndAngle) / 2;
  return {
    ...geometry,
    sourceStartAngle: srcMid,
    sourceEndAngle: srcMid,
    targetStartAngle: tgtMid,
    targetEndAngle: tgtMid
  };
}

function tweenChordArc(
  path: SVGPathElement,
  current: DrawnChordArc,
  target: ChordArcGeometry,
  motion: ItemMotion
): void {
  const from = current.geometry;
  const frame = { ...from };
  current.geometry = frame;
  motion(
    (t) => {
      for (const field of arcFields) {
        frame[field] = from[field] + (target[field] - from[field]) * t;
      }
      path.setAttribute('d', chordArcPath(frame));
    },
    () => {
      current.geometry = target;
      path.setAttribute('d', chordArcPath(target));
    }
  );
}

function tweenChordRibbon(
  path: SVGPathElement,
  current: DrawnChordRibbon,
  target: ChordRibbonGeometry,
  motion: ItemMotion
): void {
  const from = current.geometry;
  const frame: ChordRibbonGeometry = { ...from, directed: target.directed };
  current.geometry = frame;
  const gradient = current.gradient;
  motion(
    (t) => {
      for (const field of ribbonNumericFields) {
        frame[field] = from[field] + (target[field] - from[field]) * t;
      }
      path.setAttribute('d', chordRibbonPath(frame));
      if (gradient) {
        const { sx, sy, tx, ty } = computeChordRibbonEndpoints(frame);
        gradient.setAttribute('x1', String(sx));
        gradient.setAttribute('y1', String(sy));
        gradient.setAttribute('x2', String(tx));
        gradient.setAttribute('y2', String(ty));
      }
    },
    () => {
      current.geometry = target;
      path.setAttribute('d', chordRibbonPath(target));
    }
  );
}

function retainChordGradient(
  group: SVGGElement,
  path: Element,
  gradient?: Element
): void {
  if (!gradient || gradient.isConnected) return;
  gradient.id = allocateUniqueSvgId('mc-chord-exit-grad');
  const defs = group.ownerDocument.createElementNS(group.namespaceURI, 'defs');
  defs.append(gradient);
  group.prepend(defs);
  const paint = `url(#${gradient.id})`;
  path.setAttribute('fill', paint);
  path.setAttribute('stroke', paint);
}

export function renderChordRibbonsLayer(
  model: ChordChartModel,
  ctx: ChartRenderContext<ChordData>,
  defs?: Element | null
): void {
  const center = `translate(${model.cx}, ${model.cy})`;
  joinChartItems(
    ctx.layerGroup,
    model.ribbons,
    (ribbon) => ribbon.transitionKey,
    ctx.animationConfig,
    (group, ribbon, { initial, entered, motion }) => {
      group.setAttribute('transform', center);
      const path = renderChordRibbonItem(ribbon, ctx, defs, initial);
      group.replaceChildren(path);
      recordLayerItem(ctx, ribbon, path, group);

      const candidate = defs?.lastElementChild;
      const gradient =
        candidate?.id === ribbon.gradientId ? candidate : undefined;
      const target = ribbon.geometry;
      const prior = drawnRibbons.get(group)?.geometry;
      const current: DrawnChordRibbon = { geometry: target, gradient };
      drawnRibbons.set(group, current);

      if (!motion) return;
      const from = prior ?? collapseRibbonGeometry(target);
      if (
        ribbonNumericFields.every((field) => from[field] === target[field]) &&
        from.directed === target.directed
      ) {
        return;
      }
      current.geometry = from;
      path.setAttribute('data-animated', 'true');
      path.setAttribute('data-item-transition', entered ? 'enter' : 'update');
      tweenChordRibbon(path, current, target, motion);
    },
    (group, motion) => {
      const state = drawnRibbons.get(group);
      const path = group.querySelector<SVGPathElement>('.mc-chord-ribbon');
      if (!state || !path) return;
      retainChordGradient(group, path, state.gradient);
      tweenChordRibbon(path, state, collapseRibbonGeometry(state.geometry), motion);
    }
  );
}

export function renderChordArcsLayer(
  model: ChordChartModel,
  ctx: ChartRenderContext<ChordData>
): void {
  const center = `translate(${model.cx}, ${model.cy})`;
  joinChartItems(
    ctx.layerGroup,
    model.arcs,
    (arc) => arc.id,
    ctx.animationConfig,
    (group, arc, { initial, entered, motion }) => {
      group.setAttribute('transform', center);
      const path = renderChordArcItem(arc, ctx, initial);
      group.replaceChildren(path);
      recordLayerItem(ctx, arc, path, group);

      const target = arc.geometry;
      const prior = drawnArcs.get(group)?.geometry;
      const current: DrawnChordArc = { geometry: target };
      drawnArcs.set(group, current);

      if (!motion) return;
      const from = prior ?? collapseArcGeometry(target);
      if (arcFields.every((field) => from[field] === target[field])) return;

      current.geometry = from;
      movingArcs.set(arc, { current, motion });
      path.setAttribute('data-animated', 'true');
      path.setAttribute('data-item-transition', entered ? 'enter' : 'update');
      tweenChordArc(path, current, target, motion);
    },
    (group, motion) => {
      const state = drawnArcs.get(group);
      const path = group.querySelector<SVGPathElement>('.mc-chord-arc');
      if (!state || !path) return;
      tweenChordArc(path, state, collapseArcGeometry(state.geometry), motion);
    }
  );
}

export function renderChordLabelsLayer(
  model: ChordChartModel,
  ctx: ChartRenderContext<ChordData>
): void {
  if (!model.enableLabels) return;
  ctx.layerGroup.setAttribute('pointer-events', 'none');

  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('transform', `translate(${model.cx}, ${model.cy})`);

  model.arcs.forEach((arc) => {
    const sweep = Math.abs(arc.endAngle - arc.startAngle);
    if (sweep < 0.04) return;

    const anchor = arc.isRightSide ? 'start' : 'end';
    const label = ctx.renderLabel(g, {
      id: `chord-label-${arc.id}`,
      text: arc.key,
      x: arc.labelPoint[0],
      y: arc.labelPoint[1],
      type: 'arc',
      anchor: physicalTextAnchor(anchor, ctx.i18n.direction),
      baseline: 'middle',
      maxWidth: 110,
      fontSize: Math.max(10, ctx.theme.fontSize - 1),
      fontWeight: 600,
      color: ctx.theme.textColor,
      datum: {
        id: arc.id,
        key: arc.key,
        value: arc.value,
        outgoingTotal: arc.outgoingTotal,
        incomingTotal: arc.incomingTotal,
        percentage: arc.percentage
      }
    });
    if (!label) return;
    recordLayerItem(ctx, arc, label, g);

    const moving = movingArcs.get(arc);
    if (!moving) return;
    const transform = label.getAttribute('transform') ?? '';
    moving.motion(
      () => {
        const geom = moving.current.geometry;
        const curMid = (geom.startAngle + geom.endAngle) / 2;
        const [x, y] = polarPoint(curMid, geom.outerRadius + 10);
        label.setAttribute(
          'transform',
          `translate(${x - arc.labelPoint[0]}, ${y - arc.labelPoint[1]}) ${transform}`
        );
        label.style.visibility =
          Math.abs(geom.endAngle - geom.startAngle) < 0.04 ? 'hidden' : '';
      },
      () => {
        label.setAttribute('transform', transform);
        label.style.visibility = '';
      }
    );
  });

  ctx.layerGroup.appendChild(g);
}

export function renderChordLegendsLayer(
  model: ChordChartModel,
  ctx: ChartRenderContext<ChordData>
): void {
  renderLegendLayer(
    ctx,
    model.arcs.map((a) => ({
      id: a.id,
      label: a.key,
      color: a.color
    })),
    'bottom'
  );
}

import { joinChartItems, type ItemMotion } from '../../core/chart-item-join';
import { recordLayerItem } from '../../core/chart-layers';
import { renderLegendLayer } from '../../core/scale-manager';
import type { ChartRenderContext, FunnelDatum } from '../../core/types';
import {
  funnelStageCentroid,
  funnelStagePath,
  type ComputedFunnelStageModel,
  type FunnelChartModel,
  type FunnelStageGeometry
} from '../../models/funnel.model';
import { renderFunnelStageItem } from '../items/funnel.item';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface DrawnStage {
  key: string;
  geometry: FunnelStageGeometry;
}

const drawnStages = new WeakMap<SVGGElement, DrawnStage>();
const movingStages = new WeakMap<
  ComputedFunnelStageModel,
  { current: DrawnStage; motion: ItemMotion }
>();
const stageSubLayers = new WeakMap<SVGGElement, SVGGElement>();

function collapseStage(geometry: FunnelStageGeometry): FunnelStageGeometry {
  return {
    ...geometry,
    startHalf: 0,
    endHalf: 0
  };
}

function tweenStage(
  path: SVGPathElement,
  current: DrawnStage,
  target: FunnelStageGeometry,
  motion: ItemMotion,
  onFinish?: () => void
): void {
  const from = current.geometry;
  const frame = { ...from };
  const fields = Object.keys(target) as Array<keyof FunnelStageGeometry>;
  const transition = path.style.transition;
  path.style.transition = '';
  current.geometry = frame;
  motion(
    (t) => {
      for (const field of fields) {
        frame[field] = from[field] + (target[field] - from[field]) * t;
      }
      path.setAttribute('d', funnelStagePath(frame));
    },
    () => {
      current.geometry = target;
      path.style.transition = transition;
      onFinish?.();
    }
  );
}

function renderStageSeparators(
  model: FunnelChartModel,
  ctx: ChartRenderContext<FunnelDatum[]>
): SVGGElement | null {
  if (!model.enableBeforeSeparators && !model.enableAfterSeparators) {
    return null;
  }
  const sepGroup = document.createElementNS(SVG_NS, 'g');
  sepGroup.setAttribute('class', 'mc-funnel-separators');
  sepGroup.setAttribute('pointer-events', 'none');

  const isHorizontal = model.layout === 'horizontal';
  for (const stage of model.stages) {
    const drawLine = (pos: number, halfSpan: number, kind: 'before' | 'after') => {
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('class', `mc-funnel-separator mc-funnel-separator--${kind}`);
      line.setAttribute('stroke', ctx.theme.axisColor);
      line.setAttribute('stroke-opacity', '0.45');
      line.setAttribute('stroke-width', '1');
      line.setAttribute('stroke-dasharray', '3 3');
      if (isHorizontal) {
        line.setAttribute('x1', String(pos));
        line.setAttribute('x2', String(pos));
        line.setAttribute('y1', String(stage.geometry.center - halfSpan));
        line.setAttribute('y2', String(stage.geometry.center + halfSpan));
      } else {
        line.setAttribute('x1', String(stage.geometry.center - halfSpan));
        line.setAttribute('x2', String(stage.geometry.center + halfSpan));
        line.setAttribute('y1', String(pos));
        line.setAttribute('y2', String(pos));
      }
      sepGroup.appendChild(line);
    };

    if (model.enableBeforeSeparators) {
      drawLine(stage.geometry.start, Math.max(stage.geometry.startHalf, 8), 'before');
    }
    if (model.enableAfterSeparators) {
      drawLine(stage.geometry.end, Math.max(stage.geometry.endHalf, 8), 'after');
    }
  }
  return sepGroup;
}

export function renderFunnelStagesLayer(
  model: FunnelChartModel,
  ctx: ChartRenderContext<FunnelDatum[]>
): void {
  const existingStagesGroup = stageSubLayers.get(ctx.layerGroup);
  const stagesGroup =
    existingStagesGroup ??
    (document.createElementNS(SVG_NS, 'g') as SVGGElement);
  stagesGroup.setAttribute('class', 'mc-funnel-stages');
  stageSubLayers.set(ctx.layerGroup, stagesGroup);

  const separators = renderStageSeparators(model, ctx);
  ctx.layerGroup.replaceChildren();
  if (separators) ctx.layerGroup.appendChild(separators);
  ctx.layerGroup.appendChild(stagesGroup);

  const occurrences = new Map<string, number>();
  const items = model.stages.map((stage) => {
    const occurrence = occurrences.get(stage.id) ?? 0;
    occurrences.set(stage.id, occurrence + 1);
    return { key: `${stage.id}\0${occurrence}`, stage };
  });

  joinChartItems(
    stagesGroup,
    items,
    ({ key }) => key,
    ctx.animationConfig,
    (group, { key, stage }, { initial, entered, motion }) => {
      const path = renderFunnelStageItem(stage, ctx, initial);
      group.replaceChildren(path);
      recordLayerItem(ctx, stage, path, group);

      const target = stage.geometry;
      const from = drawnStages.get(group)?.geometry ?? collapseStage(target);
      const current: DrawnStage = { key, geometry: target };
      drawnStages.set(group, current);

      if (!motion || funnelStagePath(from) === stage.pathD) {
        return;
      }

      path.setAttribute('data-animated', 'true');
      path.setAttribute('data-item-transition', entered ? 'enter' : 'update');
      current.geometry = from;
      movingStages.set(stage, { current, motion });
      tweenStage(path, current, target, motion, () => {
        path.removeAttribute('data-item-transition');
        const hovered = ctx.isInteractive !== false && path.matches(':hover');
        path.setAttribute('d', hovered ? stage.hoverPathD : stage.pathD);
      });
    },
    (group, motion) => {
      const state = drawnStages.get(group);
      const path = group.querySelector<SVGPathElement>('.mc-funnel-stage');
      if (!state || !path) return;
      tweenStage(path, state, collapseStage(state.geometry), motion);
    }
  );
}

function buildDefaultStageLabelText(
  stage: ComputedFunnelStageModel,
  showConversion: boolean
): string {
  if (!showConversion) {
    return `${stage.label}: ${stage.formattedValue}`;
  }
  return `${stage.label}: ${stage.formattedValue} (${stage.formattedConversionFromFirst})`;
}

export function renderFunnelLabelsLayer(
  model: FunnelChartModel,
  ctx: ChartRenderContext<FunnelDatum[]>
): void {
  if (!model.enableLabels) return;
  ctx.layerGroup.setAttribute('pointer-events', 'none');

  const isHorizontal = model.layout === 'horizontal';
  model.stages.forEach((stage, idx) => {
    const text =
      typeof model.labelFormat === 'function'
        ? model.labelFormat(stage)
        : buildDefaultStageLabelText(stage, model.showConversion);

    // Stages wide enough to contain the label use white text; narrow or zero stages
    // sit on the chart background and use the theme text color for contrast.
    const fitsInside = isHorizontal
      ? !stage.isZeroStage && stage.height >= 34 && stage.width >= 56
      : !stage.isZeroStage && stage.width >= 96 && stage.height >= 22;

    const maxWidth = isHorizontal
      ? Math.max(48, stage.width - 8)
      : Math.max(80, Math.min(ctx.innerWidth - 16, fitsInside ? stage.width - 14 : ctx.innerWidth - 24));
    const maxHeight = isHorizontal
      ? Math.max(16, Math.min(ctx.innerHeight - 12, fitsInside ? stage.height - 8 : 36))
      : Math.max(14, stage.height - 4);

    const label = ctx.renderLabel(ctx.layerGroup, {
      id: `funnel-label-${idx}`,
      text,
      x: stage.centroid[0],
      y: stage.centroid[1],
      type: 'data',
      anchor: 'middle',
      baseline: 'middle',
      maxWidth,
      maxHeight,
      fontSize: Math.max(10, ctx.theme.fontSize - 1),
      fontWeight: 700,
      color: fitsInside ? '#ffffff' : ctx.theme.textColor,
      background: fitsInside
        ? undefined
        : ctx.theme.mode === 'dark'
        ? 'rgba(15, 23, 42, 0.82)'
        : 'rgba(255, 255, 255, 0.88)',
      borderRadius: fitsInside ? undefined : 4,
      padding: fitsInside ? undefined : { top: 2, right: 6, bottom: 2, left: 6 },
      datum: {
        id: stage.id,
        label: stage.label,
        value: stage.value,
        formattedValue: stage.formattedValue,
        isZeroStage: stage.isZeroStage,
        conversionFromFirst: stage.conversionFromFirst,
        conversionFromPrevious: stage.conversionFromPrevious,
        formattedConversionFromFirst: stage.formattedConversionFromFirst,
        formattedConversionFromPrevious: stage.formattedConversionFromPrevious
      }
    });

    if (!label) return;
    recordLayerItem(ctx, stage, label, ctx.layerGroup);

    const moving = movingStages.get(stage);
    if (!moving) return;
    const baseTransform = label.getAttribute('transform') ?? '';
    moving.motion(
      () => {
        const [x, y] = funnelStageCentroid(moving.current.geometry);
        label.setAttribute(
          'transform',
          `translate(${x - stage.centroid[0]}, ${y - stage.centroid[1]}) ${baseTransform}`.trim()
        );
      },
      () => {
        if (baseTransform) label.setAttribute('transform', baseTransform);
        else label.removeAttribute('transform');
      }
    );
  });
}

export function renderFunnelLegendsLayer(
  model: FunnelChartModel,
  ctx: ChartRenderContext<FunnelDatum[]>
): void {
  renderLegendLayer(
    ctx,
    model.stages.map((stage) => ({
      id: stage.id,
      label: stage.label,
      color: stage.color
    })),
    'bottom'
  );
}

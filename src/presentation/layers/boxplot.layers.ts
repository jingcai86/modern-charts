import { joinChartItems, type ItemMotion } from '../../core/chart-item-join';
import { recordLayerItem } from '../../core/chart-layers';
import { formatGroupedNumber } from '../../core/format';
import { renderLegendLayer } from '../../core/scale-manager';
import type { BoxplotDatum, ChartRenderContext } from '../../core/types';
import type {
  BoxplotChartModel,
  ComputedBoxplotItemModel,
  ComputedBoxplotOutlierModel
} from '../../models/boxplot.model';
import {
  renderBoxplotBoxItem,
  renderBoxplotOutlierItem
} from '../items/boxplot.item';

interface BoxFrame {
  boxX: number;
  boxY: number;
  boxWidth: number;
  boxHeight: number;
  medX1: number;
  medY1: number;
  medX2: number;
  medY2: number;
  lowStemX1: number;
  lowStemY1: number;
  lowStemX2: number;
  lowStemY2: number;
  upStemX1: number;
  upStemY1: number;
  upStemX2: number;
  upStemY2: number;
  lowCapX1: number;
  lowCapY1: number;
  lowCapX2: number;
  lowCapY2: number;
  upCapX1: number;
  upCapY1: number;
  upCapX2: number;
  upCapY2: number;
  hitX: number;
  hitY: number;
  hitW: number;
  hitH: number;
}

const boxFrames = new WeakMap<SVGGElement, BoxFrame>();
const boxFrameFields: readonly (keyof BoxFrame)[] = [
  'boxX',
  'boxY',
  'boxWidth',
  'boxHeight',
  'medX1',
  'medY1',
  'medX2',
  'medY2',
  'lowStemX1',
  'lowStemY1',
  'lowStemX2',
  'lowStemY2',
  'upStemX1',
  'upStemY1',
  'upStemX2',
  'upStemY2',
  'lowCapX1',
  'lowCapY1',
  'lowCapX2',
  'lowCapY2',
  'upCapX1',
  'upCapY1',
  'upCapX2',
  'upCapY2',
  'hitX',
  'hitY',
  'hitW',
  'hitH'
];

interface OutlierFrame {
  cx: number;
  cy: number;
  r: number;
}

const outlierFrames = new WeakMap<SVGGElement, OutlierFrame>();

function toBoxFrame(box: ComputedBoxplotItemModel): BoxFrame {
  return {
    boxX: box.boxX,
    boxY: box.boxY,
    boxWidth: box.boxWidth,
    boxHeight: box.boxHeight,
    medX1: box.medianLine.x1,
    medY1: box.medianLine.y1,
    medX2: box.medianLine.x2,
    medY2: box.medianLine.y2,
    lowStemX1: box.lowerStem.x1,
    lowStemY1: box.lowerStem.y1,
    lowStemX2: box.lowerStem.x2,
    lowStemY2: box.lowerStem.y2,
    upStemX1: box.upperStem.x1,
    upStemY1: box.upperStem.y1,
    upStemX2: box.upperStem.x2,
    upStemY2: box.upperStem.y2,
    lowCapX1: box.lowerCap.x1,
    lowCapY1: box.lowerCap.y1,
    lowCapX2: box.lowerCap.x2,
    lowCapY2: box.lowerCap.y2,
    upCapX1: box.upperCap.x1,
    upCapY1: box.upperCap.y1,
    upCapX2: box.upperCap.x2,
    upCapY2: box.upperCap.y2,
    hitX: box.hitRect.x,
    hitY: box.hitRect.y,
    hitW: box.hitRect.width,
    hitH: box.hitRect.height
  };
}

function collapseBoxFrame(frame: BoxFrame): BoxFrame {
  const cx = frame.boxX + frame.boxWidth / 2;
  const cy = frame.boxY + frame.boxHeight / 2;
  return {
    boxX: cx,
    boxY: cy,
    boxWidth: 0,
    boxHeight: 0,
    medX1: cx,
    medY1: cy,
    medX2: cx,
    medY2: cy,
    lowStemX1: cx,
    lowStemY1: cy,
    lowStemX2: cx,
    lowStemY2: cy,
    upStemX1: cx,
    upStemY1: cy,
    upStemX2: cx,
    upStemY2: cy,
    lowCapX1: cx,
    lowCapY1: cy,
    lowCapX2: cx,
    lowCapY2: cy,
    upCapX1: cx,
    upCapY1: cy,
    upCapX2: cx,
    upCapY2: cy,
    hitX: cx,
    hitY: cy,
    hitW: 0,
    hitH: 0
  };
}

function setLineAttrs(
  el: Element | null,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): void {
  if (!el) return;
  el.setAttribute('x1', String(x1));
  el.setAttribute('y1', String(y1));
  el.setAttribute('x2', String(x2));
  el.setAttribute('y2', String(y2));
}

function applyBoxFrame(itemGroup: Element, frame: BoxFrame): void {
  const boxRect = itemGroup.querySelector('.mc-boxplot-box');
  const hitRect = itemGroup.querySelector('.mc-boxplot-hit');
  if (boxRect) {
    boxRect.setAttribute('x', String(frame.boxX));
    boxRect.setAttribute('y', String(frame.boxY));
    boxRect.setAttribute('width', String(Math.max(0, frame.boxWidth)));
    boxRect.setAttribute('height', String(Math.max(0, frame.boxHeight)));
  }
  if (hitRect) {
    hitRect.setAttribute('x', String(frame.hitX));
    hitRect.setAttribute('y', String(frame.hitY));
    hitRect.setAttribute('width', String(Math.max(0, frame.hitW)));
    hitRect.setAttribute('height', String(Math.max(0, frame.hitH)));
  }
  setLineAttrs(
    itemGroup.querySelector('.mc-boxplot-median'),
    frame.medX1,
    frame.medY1,
    frame.medX2,
    frame.medY2
  );
  setLineAttrs(
    itemGroup.querySelector('.mc-boxplot-whisker-lower'),
    frame.lowStemX1,
    frame.lowStemY1,
    frame.lowStemX2,
    frame.lowStemY2
  );
  setLineAttrs(
    itemGroup.querySelector('.mc-boxplot-whisker-upper'),
    frame.upStemX1,
    frame.upStemY1,
    frame.upStemX2,
    frame.upStemY2
  );
  setLineAttrs(
    itemGroup.querySelector('.mc-boxplot-cap-lower'),
    frame.lowCapX1,
    frame.lowCapY1,
    frame.lowCapX2,
    frame.lowCapY2
  );
  setLineAttrs(
    itemGroup.querySelector('.mc-boxplot-cap-upper'),
    frame.upCapX1,
    frame.upCapY1,
    frame.upCapX2,
    frame.upCapY2
  );
}

function tweenBox(
  group: SVGGElement,
  itemGroup: Element,
  from: BoxFrame,
  target: BoxFrame,
  motion: ItemMotion,
  targetOpacity: number
): void {
  const frame: BoxFrame = { ...from };
  const fromOpacity = Number(group.style.opacity || 1);
  boxFrames.set(group, frame);
  motion(
    (t) => {
      for (const field of boxFrameFields) {
        frame[field] = from[field] + (target[field] - from[field]) * t;
      }
      applyBoxFrame(itemGroup, frame);
      group.style.opacity = String(fromOpacity + (targetOpacity - fromOpacity) * t);
    },
    () => {
      boxFrames.set(group, target);
      group.style.removeProperty('opacity');
    }
  );
}

function tweenOutlier(
  group: SVGGElement,
  circle: Element,
  from: OutlierFrame,
  target: OutlierFrame,
  motion: ItemMotion,
  targetOpacity: number
): void {
  const frame: OutlierFrame = { ...from };
  const fromOpacity = Number(group.style.opacity || 1);
  outlierFrames.set(group, frame);
  motion(
    (t) => {
      frame.cx = from.cx + (target.cx - from.cx) * t;
      frame.cy = from.cy + (target.cy - from.cy) * t;
      frame.r = Math.max(0, from.r + (target.r - from.r) * t);
      circle.setAttribute('cx', String(frame.cx));
      circle.setAttribute('cy', String(frame.cy));
      circle.setAttribute('r', String(frame.r));
      group.style.opacity = String(fromOpacity + (targetOpacity - fromOpacity) * t);
    },
    () => {
      outlierFrames.set(group, target);
      group.style.removeProperty('opacity');
    }
  );
}

export function renderBoxplotBoxesLayer(
  model: BoxplotChartModel,
  ctx: ChartRenderContext<BoxplotDatum[]>
): void {
  joinChartItems(
    ctx.layerGroup,
    model.boxes,
    (box) => box.id,
    ctx.animationConfig,
    (group, box, { initial, entered, motion }) => {
      const item = renderBoxplotBoxItem(box, ctx, initial);
      group.replaceChildren(item);
      recordLayerItem(ctx, box, item, group);

      const target = toBoxFrame(box);
      const prior = boxFrames.get(group);
      boxFrames.set(group, target);

      if (!motion) {
        group.style.removeProperty('opacity');
        return;
      }

      const from = prior ?? collapseBoxFrame(target);
      if (
        !entered &&
        boxFrameFields.every((field) => Math.abs(from[field] - target[field]) < 0.01) &&
        !group.style.opacity
      ) {
        return;
      }

      if (entered) group.style.opacity = '0';
      item.setAttribute('data-animated', 'true');
      tweenBox(group, item, from, target, motion, 1);
    },
    (group, motion) => {
      const from = boxFrames.get(group);
      const item = group.querySelector('.mc-boxplot-item');
      if (from && item) {
        tweenBox(group, item, from, collapseBoxFrame(from), motion, 0);
      }
    }
  );
}

export function renderBoxplotOutliersLayer(
  model: BoxplotChartModel,
  ctx: ChartRenderContext<BoxplotDatum[]>
): void {
  joinChartItems(
    ctx.layerGroup,
    model.showOutliers ? model.outliers : [],
    (outlier) => outlier.id,
    ctx.animationConfig,
    (group, outlier: ComputedBoxplotOutlierModel, { initial, entered, motion }) => {
      const item = renderBoxplotOutlierItem(outlier, ctx, initial);
      group.replaceChildren(item);
      recordLayerItem(ctx, outlier, item, group);

      const target: OutlierFrame = {
        cx: outlier.cx,
        cy: outlier.cy,
        r: outlier.radius
      };
      const prior = outlierFrames.get(group);
      outlierFrames.set(group, target);

      if (!motion) {
        group.style.removeProperty('opacity');
        return;
      }

      const from = prior ?? { cx: target.cx, cy: target.cy, r: 0 };
      if (
        !entered &&
        Math.abs(from.cx - target.cx) < 0.01 &&
        Math.abs(from.cy - target.cy) < 0.01 &&
        Math.abs(from.r - target.r) < 0.01 &&
        !group.style.opacity
      ) {
        return;
      }

      if (entered) group.style.opacity = '0';
      item.setAttribute('data-animated', 'true');
      tweenOutlier(group, item, from, target, motion, 1);
    },
    (group, motion) => {
      const from = outlierFrames.get(group);
      const item = group.querySelector('.mc-boxplot-outlier');
      if (from && item) {
        tweenOutlier(group, item, from, { cx: from.cx, cy: from.cy, r: 0 }, motion, 0);
      }
    }
  );
}

export function renderBoxplotLabelsLayer(
  model: BoxplotChartModel,
  ctx: ChartRenderContext<BoxplotDatum[]>
): void {
  if (!model.enableLabels) return;

  for (const box of model.boxes) {
    const formatted = formatGroupedNumber(box.median, ctx.i18n);
    const labelX = box.isHorizontal
      ? Math.min(model.innerWidth - 6, box.upperCap.x1 + 8)
      : box.bandCenter;
    const labelY = box.isHorizontal
      ? box.bandCenter
      : Math.max(10, box.upperCap.y1 - 8);

    const labelEl = ctx.renderLabel(ctx.layerGroup, {
      id: `boxplot-label-${box.id}`,
      text: formatted,
      x: labelX,
      y: labelY,
      type: 'data',
      anchor: box.isHorizontal ? 'start' : 'middle',
      baseline: box.isHorizontal ? 'middle' : 'alphabetic',
      fontSize: Math.max(10, ctx.theme.fontSize - 1),
      fontWeight: 600,
      color: ctx.theme.textColor,
      datum: box.datum
    });

    if (labelEl) {
      recordLayerItem(ctx, box, labelEl, ctx.layerGroup);
    }
  }
}

export function renderBoxplotLegendsLayer(
  model: BoxplotChartModel,
  ctx: ChartRenderContext<BoxplotDatum[]>
): void {
  renderLegendLayer(
    ctx,
    model.boxes.map((box) => ({
      id: box.id,
      label: box.label,
      color: box.borderColor
    })),
    'bottom'
  );
}

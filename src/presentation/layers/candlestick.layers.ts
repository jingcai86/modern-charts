import { joinChartItems, type ItemMotion } from '../../core/chart-item-join';
import { recordLayerItem } from '../../core/chart-layers';
import { renderLegendLayer } from '../../core/scale-manager';
import type { CandlestickDatum, ChartRenderContext } from '../../core/types';
import type {
  CandlestickChartModel,
  ComputedCandlestickItemModel
} from '../../models/candlestick.model';
import { renderCandlestickItem } from '../items/candlestick.item';
import { renderCandlestickWebGLLayer } from './candlestick-webgl';

interface CandleFrame {
  centerX: number;
  bodyX: number;
  bodyY: number;
  bodyWidth: number;
  bodyHeight: number;
  wickTopY: number;
  wickBottomY: number;
}

const candleFrames = new WeakMap<SVGGElement, CandleFrame>();
const frameFields = [
  'centerX',
  'bodyX',
  'bodyY',
  'bodyWidth',
  'bodyHeight',
  'wickTopY',
  'wickBottomY'
] as const;

function toFrame(candle: ComputedCandlestickItemModel): CandleFrame {
  return {
    centerX: candle.centerX,
    bodyX: candle.bodyX,
    bodyY: candle.bodyY,
    bodyWidth: candle.bodyWidth,
    bodyHeight: candle.bodyHeight,
    wickTopY: candle.wickTopY,
    wickBottomY: candle.wickBottomY
  };
}

function collapseFrame(frame: CandleFrame): CandleFrame {
  const midY = frame.bodyY + frame.bodyHeight / 2;
  return {
    centerX: frame.centerX,
    bodyX: frame.centerX,
    bodyY: midY,
    bodyWidth: 0,
    bodyHeight: 0,
    wickTopY: midY,
    wickBottomY: midY
  };
}

function applyCandleFrame(itemGroup: Element, frame: CandleFrame): void {
  const wick = itemGroup.querySelector('.mc-candlestick-wick');
  const body = itemGroup.querySelector('.mc-candlestick-body');
  const hit = itemGroup.querySelector('.mc-candlestick-hit');

  if (wick) {
    wick.setAttribute('x1', String(frame.centerX));
    wick.setAttribute('x2', String(frame.centerX));
    wick.setAttribute('y1', String(frame.wickTopY));
    wick.setAttribute('y2', String(frame.wickBottomY));
  }
  if (body) {
    body.setAttribute('x', String(frame.bodyX));
    body.setAttribute('y', String(frame.bodyY));
    body.setAttribute('width', String(Math.max(0, frame.bodyWidth)));
    body.setAttribute('height', String(Math.max(0, frame.bodyHeight)));
  }
  if (hit) {
    const hitW = Math.max(frame.bodyWidth + 6, 16);
    const hitH = Math.max(12, frame.wickBottomY - frame.wickTopY + 6);
    hit.setAttribute('x', String(frame.centerX - hitW / 2));
    hit.setAttribute('y', String(frame.wickTopY - 3));
    hit.setAttribute('width', String(hitW));
    hit.setAttribute('height', String(hitH));
  }
}

function tweenCandle(
  group: SVGGElement,
  itemGroup: Element,
  from: CandleFrame,
  target: CandleFrame,
  motion: ItemMotion,
  targetOpacity: number
): void {
  const frame: CandleFrame = { ...from };
  const fromOpacity = Number(group.style.opacity || 1);
  candleFrames.set(group, frame);
  motion(
    (t) => {
      for (const field of frameFields) {
        frame[field] = from[field] + (target[field] - from[field]) * t;
      }
      applyCandleFrame(itemGroup, frame);
      group.style.opacity = String(fromOpacity + (targetOpacity - fromOpacity) * t);
    },
    () => {
      candleFrames.set(group, target);
      group.style.removeProperty('opacity');
    }
  );
}

export function renderCandlestickCandlesLayer(
  model: CandlestickChartModel,
  ctx: ChartRenderContext<CandlestickDatum[]>
): void {
  if (ctx.state.__webglPending) {
    ctx.layerGroup.replaceChildren();
    return;
  }
  if (ctx.renderer === 'webgl' && renderCandlestickWebGLLayer(model, ctx)) {
    return;
  }

  ctx.layerGroup.querySelectorAll('.mc-candlestick-webgl-overlay').forEach((overlay) => overlay.remove());
  joinChartItems(
    ctx.layerGroup,
    model.candles,
    (candle) => candle.id,
    ctx.animationConfig,
    (group, candle, { initial, entered, motion }) => {
      const item = renderCandlestickItem(candle, ctx, initial);
      group.replaceChildren(item);
      recordLayerItem(ctx, candle, item, group);

      const target = toFrame(candle);
      const prior = candleFrames.get(group);
      candleFrames.set(group, target);

      if (!motion) {
        group.style.removeProperty('opacity');
        return;
      }

      const from = prior ?? collapseFrame(target);
      if (
        !entered &&
        frameFields.every((field) => Math.abs(from[field] - target[field]) < 0.01) &&
        !group.style.opacity
      ) {
        return;
      }

      if (entered) group.style.opacity = '0';
      item.setAttribute('data-animated', 'true');
      tweenCandle(group, item, from, target, motion, 1);
    },
    (group, motion) => {
      const from = candleFrames.get(group);
      const item = group.querySelector('.mc-candlestick-item');
      if (from && item) {
        tweenCandle(group, item, from, collapseFrame(from), motion, 0);
      }
    }
  );
}

export function renderCandlestickLegendsLayer(
  model: CandlestickChartModel,
  ctx: ChartRenderContext<CandlestickDatum[]>
): void {
  const { i18n } = ctx;
  const neutralMatchesUp = model.neutralColor === model.upColor;
  const neutralMatchesDown = !neutralMatchesUp && model.neutralColor === model.downColor;
  const items = [
    {
      id: 'up',
      label: i18n.message(neutralMatchesUp ? 'candlestickUp' : 'candlestickUpStrict'),
      color: model.upColor
    },
    {
      id: 'down',
      label: i18n.message(neutralMatchesDown ? 'candlestickDownIncludingNeutral' : 'candlestickDown'),
      color: model.downColor
    }
  ];
  if (!neutralMatchesUp && !neutralMatchesDown) {
    items.push({ id: 'neutral', label: i18n.message('candlestickNeutral'), color: model.neutralColor });
  }
  renderLegendLayer(ctx, items, 'bottom');
}

import { buildScatterSymbolPath } from '../presentation/items/scatter.item';
import { physicalTextAnchor } from './i18n';
import { renderMarkerAnnotation } from './marker-annotation';
import type {
  ChartRenderContext,
  LabelDescriptor,
  LegendItem,
  LineStrokeStyle,
  MarkerLabelPosition,
  ResolvedMarker
} from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

function resolveMarkerDasharray(
  lineStyle?: LineStrokeStyle,
  strokeDasharray?: string,
  defaultDash = '6 4'
): string | undefined {
  if (strokeDasharray !== undefined) return strokeDasharray;
  if (lineStyle === 'solid') return undefined;
  if (lineStyle === 'dotted') return '2 4';
  if (lineStyle === 'dashed') return '6 4';
  return defaultDash;
}

/**
 * Builds unified `LegendItem` entries for all line and area markers that opt
 * into the chart legend (`marker.legend: true | MarkerLegendConfig`).
 */
export function buildMarkerLegendItems(markers: ResolvedMarker[]): LegendItem[] {
  const items: LegendItem[] = [];
  for (const marker of markers) {
    if (!marker.legend) continue;
    const legCfg = typeof marker.legend === 'object' ? marker.legend : {};
    if (legCfg.enabled === false) continue;

    const annText =
      typeof marker.annotation === 'string'
        ? marker.annotation
        : marker.annotation?.text;
    const label = legCfg.label || marker.label || annText || marker.id;
    const color =
      legCfg.color ||
      (marker.type === 'area'
        ? marker.fill || marker.stroke || '#ef4444'
        : marker.stroke || marker.fill || '#ef4444');
    const swatchPref = legCfg.swatch ?? 'auto';
    const swatch: 'square' | 'line' | 'area' =
      swatchPref === 'auto'
        ? marker.type === 'area'
          ? 'area'
          : 'line'
        : swatchPref;

    const valueDisplay =
      marker.type === 'area'
        ? `${marker.from ?? 0} – ${marker.to ?? 0}`
        : marker.value;

    items.push({
      id: `marker:${marker.id}`,
      label,
      color,
      value: valueDisplay,
      swatch,
      strokeDasharray:
        swatch === 'line' ? marker.strokeDasharray ?? '6 4' : marker.strokeDasharray,
      fillOpacity: swatch === 'area' ? marker.fillOpacity ?? 0.25 : undefined,
      kind: 'marker',
      tooltipText: legCfg.tooltip,
      meta: {
        kind: 'marker',
        markerId: marker.id,
        markerType: marker.type,
        axis: marker.axis,
        value: marker.value,
        from: marker.from,
        to: marker.to,
        condition:
          typeof marker.condition === 'string' ? marker.condition : undefined,
        matchScope: marker.matchScope,
        matchedCount: marker.matchedItems?.length ?? 0
      }
    });
  }
  return items;
}

/**
 * Resolves inside marker label coordinates, text-anchor, and vertical baseline
 * for `top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center`,
 * `bottom-right` (plus shorthands `start`, `middle`, `end`) with configurable
 * `labelPadding` and `labelEdgePadding`.
 */
function resolveMarkerLabelPlacement(
  marker: ResolvedMarker,
  ctx: ChartRenderContext<any>,
  bounds: { posPx?: number; minP?: number; maxP?: number }
): {
  x: number;
  y: number;
  anchor: NonNullable<LabelDescriptor['anchor']>;
  baseline: NonNullable<LabelDescriptor['baseline']>;
} {
  const rawPos: MarkerLabelPosition = marker.labelPosition ?? 'top-right';

  // Normalize legacy shorthands ('start' | 'middle' | 'end')
  const normalizedPos: Exclude<MarkerLabelPosition, 'start' | 'middle' | 'end'> =
    rawPos === 'start'
      ? marker.axis === 'x'
        ? 'top-right'
        : 'top-left'
      : rawPos === 'middle'
      ? 'top-center'
      : rawPos === 'end'
      ? 'top-right'
      : rawPos;

  const pad = marker.labelPadding ?? 10;
  const edgePad = marker.labelEdgePadding ?? 10;
  const offsetX = marker.labelOffsetX ?? 0;
  const offsetY = marker.labelOffsetY ?? 0;

  const isArea = marker.type === 'area';
  const minP = bounds.minP ?? bounds.posPx ?? 0;
  const maxP = bounds.maxP ?? bounds.posPx ?? 0;
  const centerP = isArea ? (minP + maxP) / 2 : bounds.posPx ?? 0;

  let x = 0;
  let y = 0;
  let anchor: NonNullable<LabelDescriptor['anchor']> = 'middle';
  let baseline: NonNullable<LabelDescriptor['baseline']> = 'middle';

  if (marker.axis === 'y') {
    switch (normalizedPos) {
      case 'top-left':
        x = edgePad;
        y = isArea ? minP + pad : centerP - pad;
        anchor = 'start';
        baseline = isArea ? 'hanging' : 'alphabetic';
        break;
      case 'top-center':
        x = ctx.innerWidth / 2;
        y = isArea ? minP + pad : centerP - pad;
        anchor = 'middle';
        baseline = isArea ? 'hanging' : 'alphabetic';
        break;
      case 'top-right':
        x = ctx.innerWidth - edgePad;
        y = isArea ? minP + pad : centerP - pad;
        anchor = 'end';
        baseline = isArea ? 'hanging' : 'alphabetic';
        break;
      case 'bottom-left':
        x = edgePad;
        y = isArea ? maxP - pad : centerP + pad;
        anchor = 'start';
        baseline = isArea ? 'alphabetic' : 'hanging';
        break;
      case 'bottom-center':
        x = ctx.innerWidth / 2;
        y = isArea ? maxP - pad : centerP + pad;
        anchor = 'middle';
        baseline = isArea ? 'alphabetic' : 'hanging';
        break;
      case 'bottom-right':
        x = ctx.innerWidth - edgePad;
        y = isArea ? maxP - pad : centerP + pad;
        anchor = 'end';
        baseline = isArea ? 'alphabetic' : 'hanging';
        break;
    }
  } else {
    // axis === 'x' (vertical marker line or vertical marker area)
    switch (normalizedPos) {
      case 'top-left':
        x = isArea ? minP + pad : centerP - pad;
        y = edgePad;
        anchor = isArea ? 'start' : 'end';
        baseline = 'hanging';
        break;
      case 'top-center':
        x = centerP;
        y = edgePad;
        anchor = 'middle';
        baseline = 'hanging';
        break;
      case 'top-right':
        x = isArea ? maxP - pad : centerP + pad;
        y = edgePad;
        anchor = isArea ? 'end' : 'start';
        baseline = 'hanging';
        break;
      case 'bottom-left':
        x = isArea ? minP + pad : centerP - pad;
        y = ctx.innerHeight - edgePad;
        anchor = isArea ? 'start' : 'end';
        baseline = 'alphabetic';
        break;
      case 'bottom-center':
        x = centerP;
        y = ctx.innerHeight - edgePad;
        anchor = 'middle';
        baseline = 'alphabetic';
        break;
      case 'bottom-right':
        x = isArea ? maxP - pad : centerP + pad;
        y = ctx.innerHeight - edgePad;
        anchor = isArea ? 'end' : 'start';
        baseline = 'alphabetic';
        break;
    }
  }

  return {
    x: x + offsetX,
    y: y + offsetY,
    anchor,
    baseline
  };
}

/**
 * Renders the built-in `'markers'` layer (both marker areas and marker lines,
 * with labels rendered through `<mc-label>` / `ctx.renderLabel`).
 */
export function renderMarkersLayer(ctx: ChartRenderContext<any>): void {
  const markers = ctx.markers ?? [];
  if (markers.length === 0) return;

  // Ensure the markers layer never intercepts hover/pointer events meant for underlying chart items
  ctx.layerGroup.setAttribute('pointer-events', 'none');
  ctx.layerGroup.style.pointerEvents = 'none';

  markers.forEach((marker) => {
    const itemG = document.createElementNS(SVG_NS, 'g');
    itemG.setAttribute(
      'class',
      `mc-marker mc-marker--${marker.type} mc-marker--${marker.axis}`
    );
    itemG.setAttribute('data-marker-id', marker.id);
    itemG.setAttribute('data-marker-type', marker.type);
    itemG.setAttribute('pointer-events', 'none');
    itemG.style.pointerEvents = 'none';

    if (marker.type === 'area') {
      const p0 = marker.pixelFrom ?? 0;
      const p1 = marker.pixelTo ?? 0;
      const minP = Math.min(p0, p1);
      const maxP = Math.max(p0, p1);
      const sizeP = Math.max(2, Math.abs(p1 - p0));

      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('class', 'mc-marker-area');
      rect.setAttribute('pointer-events', 'none');
      rect.style.pointerEvents = 'none';
      if (marker.axis === 'x') {
        rect.setAttribute('x', String(minP));
        rect.setAttribute('y', '0');
        rect.setAttribute('width', String(sizeP));
        rect.setAttribute('height', String(ctx.innerHeight));
      } else {
        rect.setAttribute('x', '0');
        rect.setAttribute('y', String(minP));
        rect.setAttribute('width', String(ctx.innerWidth));
        rect.setAttribute('height', String(sizeP));
      }

      const fill = marker.fill || marker.stroke || '#ef4444';
      rect.setAttribute('fill', fill);
      rect.setAttribute('fill-opacity', String(marker.fillOpacity ?? 0.12));
      if (marker.stroke) {
        rect.setAttribute('stroke', marker.stroke);
        rect.setAttribute(
          'stroke-width',
          String(marker.strokeWidth ?? 1)
        );
        if (marker.strokeDasharray) {
          rect.setAttribute('stroke-dasharray', marker.strokeDasharray);
        }
      }
      itemG.appendChild(rect);

      if (marker.label) {
        const placement = resolveMarkerLabelPlacement(marker, ctx, {
          minP,
          maxP
        });
        const ls = marker.labelStyle;
        const areaLabelDesc: LabelDescriptor = {
          id: `marker-label-${marker.id}`,
          text: marker.label,
          x: placement.x,
          y: placement.y,
          type: 'marker',
          anchor: physicalTextAnchor(placement.anchor, ctx.i18n?.direction ?? 'ltr'),
          baseline: placement.baseline,
          fontSize: ls?.fontSize ?? Math.max(10, ctx.theme.fontSize - 1),
          fontWeight: ls?.fontWeight ?? 600,
          fontFamily: ls?.fontFamily,
          color: ls?.color ?? (marker.stroke || fill),
          ...(ls?.renderMode ? { renderMode: ls.renderMode } : {}),
          ...(ls?.background ? { background: ls.background } : {}),
          ...(ls?.borderColor ? { borderColor: ls.borderColor } : {}),
          ...(ls?.borderRadius !== undefined ? { borderRadius: ls.borderRadius } : {}),
          ...(ls?.padding ? { padding: ls.padding } : {}),
          ...(ls?.maxWidth !== undefined ? { maxWidth: ls.maxWidth } : {}),
          ...(ls?.rotation !== undefined ? { rotation: ls.rotation } : {}),
          ...(ls?.templateHtml ? { templateHtml: ls.templateHtml } : {}),
          ...(ls?.renderer ? { renderer: ls.renderer } : {}),
          icon: ls?.icon ?? marker.icon,
          ...(ls?.iconPosition ? { iconPosition: ls.iconPosition } : {}),
          datum: marker
        };
        if (typeof ls?.formatter === 'function') {
          areaLabelDesc.text = ls.formatter(areaLabelDesc.text, areaLabelDesc);
        }

        const areaLabel = ctx.renderLabel(itemG, areaLabelDesc);
        if (areaLabel) {
          areaLabel.setAttribute('pointer-events', 'none');
          areaLabel.style.pointerEvents = 'none';
        }
      }

      renderMarkerAnnotation(marker, ctx, itemG, { minP, maxP });
    } else if (marker.type === 'point') {
      const px = marker.pixelX ?? ctx.innerWidth / 2;
      const py = marker.pixelY ?? ctx.innerHeight / 2;
      const r = Math.max(4, (marker.size ?? 14) / 2);
      const symbol = marker.symbol ?? 'pin';
      const fill = marker.fill || marker.stroke || '#ef4444';
      const stroke = marker.stroke || '#ffffff';

      const pathEl = document.createElementNS(SVG_NS, 'path');
      pathEl.setAttribute('class', 'mc-marker-point');
      pathEl.setAttribute('d', buildScatterSymbolPath(symbol, px, py, r));
      pathEl.setAttribute('fill', fill);
      if (marker.fillOpacity !== undefined) {
        pathEl.setAttribute('fill-opacity', String(marker.fillOpacity));
      }
      pathEl.setAttribute('stroke', stroke);
      pathEl.setAttribute('stroke-width', String(marker.strokeWidth ?? 1.5));
      itemG.appendChild(pathEl);

      if (marker.label) {
        const ls = marker.labelStyle;
        const ptLabelDesc: LabelDescriptor = {
          id: `marker-label-${marker.id}`,
          text: marker.label,
          x: px + (marker.labelOffsetX ?? 0),
          y: py - r - (marker.labelPadding ?? 6) + (marker.labelOffsetY ?? 0),
          type: 'marker',
          anchor: 'middle',
          baseline: 'alphabetic',
          fontSize: ls?.fontSize ?? Math.max(10, ctx.theme.fontSize - 1),
          fontWeight: ls?.fontWeight ?? 600,
          fontFamily: ls?.fontFamily,
          color:
            ls?.color ?? (ctx.theme.mode === 'dark' ? '#fecdd3' : fill),
          ...(ls?.background ? { background: ls.background } : {}),
          ...(ls?.borderColor ? { borderColor: ls.borderColor } : {}),
          ...(ls?.borderRadius !== undefined
            ? { borderRadius: ls.borderRadius }
            : {}),
          ...(ls?.padding ? { padding: ls.padding } : {}),
          icon: ls?.icon ?? marker.icon,
          datum: marker
        };
        if (typeof ls?.formatter === 'function') {
          ptLabelDesc.text = ls.formatter(ptLabelDesc.text, ptLabelDesc);
        }
        const ptLabel = ctx.renderLabel(itemG, ptLabelDesc);
        if (ptLabel) {
          ptLabel.setAttribute('pointer-events', 'none');
          ptLabel.style.pointerEvents = 'none';
        }
      }

      renderMarkerAnnotation(marker, ctx, itemG, {
        posPx: marker.axis === 'x' ? px : py
      });
    } else {
      const posPx = marker.pixelPos ?? 0;
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('class', 'mc-marker-line');
      line.setAttribute('pointer-events', 'none');
      line.style.pointerEvents = 'none';

      if (marker.axis === 'x') {
        line.setAttribute('x1', String(posPx));
        line.setAttribute('x2', String(posPx));
        line.setAttribute('y1', '0');
        line.setAttribute('y2', String(ctx.innerHeight));
      } else {
        line.setAttribute('x1', '0');
        line.setAttribute('x2', String(ctx.innerWidth));
        line.setAttribute('y1', String(posPx));
        line.setAttribute('y2', String(posPx));
      }

      const stroke = marker.stroke || '#ef4444';
      line.setAttribute('stroke', stroke);
      line.setAttribute('stroke-width', String(marker.strokeWidth ?? 2));
      const dash = resolveMarkerDasharray(
        marker.lineStyle,
        marker.strokeDasharray,
        '6 4'
      );
      if (dash) {
        line.setAttribute('stroke-dasharray', dash);
      }
      itemG.appendChild(line);

      if (marker.label) {
        const placement = resolveMarkerLabelPlacement(marker, ctx, {
          posPx
        });
        const ls = marker.labelStyle;
        const lineLabelDesc: LabelDescriptor = {
          id: `marker-label-${marker.id}`,
          text: marker.label,
          x: placement.x,
          y: placement.y,
          type: 'marker',
          anchor: physicalTextAnchor(placement.anchor, ctx.i18n?.direction ?? 'ltr'),
          baseline: placement.baseline,
          fontSize: ls?.fontSize ?? Math.max(10, ctx.theme.fontSize - 1),
          fontWeight: ls?.fontWeight ?? 600,
          fontFamily: ls?.fontFamily,
          color:
            ls?.color ?? (ctx.theme.mode === 'dark' ? '#fecdd3' : stroke),
          ...(ls?.renderMode ? { renderMode: ls.renderMode } : {}),
          ...(ls?.background ? { background: ls.background } : {}),
          ...(ls?.borderColor ? { borderColor: ls.borderColor } : {}),
          ...(ls?.borderRadius !== undefined ? { borderRadius: ls.borderRadius } : {}),
          ...(ls?.padding ? { padding: ls.padding } : {}),
          ...(ls?.maxWidth !== undefined ? { maxWidth: ls.maxWidth } : {}),
          ...(ls?.rotation !== undefined ? { rotation: ls.rotation } : {}),
          ...(ls?.templateHtml ? { templateHtml: ls.templateHtml } : {}),
          ...(ls?.renderer ? { renderer: ls.renderer } : {}),
          icon: ls?.icon ?? marker.icon,
          ...(ls?.iconPosition ? { iconPosition: ls.iconPosition } : {}),
          datum: marker
        };
        if (typeof ls?.formatter === 'function') {
          lineLabelDesc.text = ls.formatter(lineLabelDesc.text, lineLabelDesc);
        }

        const lineLabel = ctx.renderLabel(itemG, lineLabelDesc);
        if (lineLabel) {
          lineLabel.setAttribute('pointer-events', 'none');
          lineLabel.style.pointerEvents = 'none';
        }
      }

      renderMarkerAnnotation(marker, ctx, itemG, { posPx });
    }

    ctx.layerGroup.appendChild(itemG);
  });
}

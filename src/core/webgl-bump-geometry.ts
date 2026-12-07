import { curveBumpX } from 'd3';
import { expandBumpPathCoords } from '../models/bump-path-geometry';
import type {
  BumpChartModel,
  BumpPathCoord,
  ComputedBumpPointModel,
  ComputedBumpSeriesModel
} from '../models/bump.model';
import {
  sampleD3CurveCoords,
  type LineNormalizedRgba,
  type LineWebGLGeometry,
  type ResolveRgbaFn
} from './webgl-line';
export interface WebGLBumpRenderOptions {
  renderLines: boolean;
  renderPoints: boolean;
}

const empty = new Float32Array();
const clipBounds = [-1e6, -1e6, 1e6, 1e6];

interface BumpGpuSeries {
  model: ComputedBumpSeriesModel;
  segments: number[];
  points: ComputedBumpPointModel[];
  color: LineNormalizedRgba;
}

export interface BumpWebGLGeometry {
  buffers: LineWebGLGeometry;
  series: BumpGpuSeries[];
  focus(seriesId?: string): void;
}

function sampleBumpSegments(
  series: ComputedBumpSeriesModel,
  model: BumpChartModel
): number[] {
  const segments: number[] = [];
  const flush = (run: BumpPathCoord[]) => {
    if (run.length < 2) return;
    const coords = run.map(({ px, py }) => ({ x: px, y: py }));
    const steps = coords.slice(1).map((coord, index) => {
      const dx = Math.abs(coord.x - coords[index].x);
      const dy = Math.abs(coord.y - coords[index].y);
      // Flat shoulders and subpixel x intervals are visually straight.
      return dx < 0.75 || dy < 0.75 ? 1 : Math.min(16, Math.max(4, Math.ceil(Math.hypot(dx, dy) / 8)));
    });
    const sampled = model.interpolation === 'smooth'
      ? sampleD3CurveCoords(coords, curveBumpX, steps).pts
      : coords;
    for (let i = 1; i < sampled.length; i++) {
      const start = sampled[i - 1];
      const end = sampled[i];
      segments.push(start.x, start.y, end.x, end.y);
    }
  };

  let run: BumpPathCoord[] = [];
  for (const coord of expandBumpPathCoords(
    series.points,
    model.stepWidth,
    model.xPadding
  )) {
    if (coord.defined) {
      run.push(coord);
    } else {
      flush(run);
      run = [];
    }
  }
  flush(run);
  return segments;
}

function writeColor(
  buffer: Float32Array,
  offset: number,
  color: LineNormalizedRgba,
  opacity: number
): void {
  buffer.set(color, offset);
  buffer[offset + 3] *= opacity;
}

export function buildBumpWebGLGeometry(
  model: BumpChartModel,
  options: WebGLBumpRenderOptions,
  background: string,
  resolveRgba: ResolveRgbaFn
): BumpWebGLGeometry {
  const colors = new Map<string, LineNormalizedRgba>();
  const fill = resolveRgba(background, colors);
  const renderPoints = options.renderPoints && model.enablePoints && model.pointSize > 0;
  const series: BumpGpuSeries[] = model.series.map((item) => ({
    model: item,
    segments: options.renderLines && item.linePathD
      ? sampleBumpSegments(item, model)
      : [],
    points: renderPoints ? item.points.filter((point) => point.defined) : [],
    color: resolveRgba(item.color, colors)
  }));
  const segCount = series.reduce((count, item) => count + item.segments.length / 4, 0);
  const pointCount = series.reduce((count, item) => count + item.points.length, 0);
  const buffers: LineWebGLGeometry = {
    areaCount: 0,
    areaTop: empty,
    areaBotAlpha: empty,
    areaColor: empty,
    areaGroup: empty,
    areaClipBounds: empty,
    areaGradY: empty,
    segCount,
    segPoints: new Float32Array(segCount * 4),
    segStyle: new Float32Array(segCount * 4),
    segColor: new Float32Array(segCount * 4),
    segGroup: new Float32Array(segCount),
    segClipBounds: new Float32Array(segCount * 4),
    pointCount,
    pointPosRadRot: new Float32Array(pointCount * 4),
    pointFill: new Float32Array(pointCount * 4),
    pointStroke: new Float32Array(pointCount * 4),
    pointSymbol: new Float32Array(pointCount),
    pointGroup: new Float32Array(pointCount),
    pointStrokeWidth: model.pointBorderWidth,
    groupNames: model.series.map((item) => item.id)
  };
  for (let offset = 0; offset < buffers.segClipBounds.length; offset += 4) {
    buffers.segClipBounds.set(clipBounds, offset);
  }

  const focus = (seriesId?: string) => {
    const active = series.find((item) => item.model.id === seriesId);
    const ordered = active ? series.filter((item) => item !== active).concat(active) : series;
    let segOffset = 0;
    let pointOffset = 0;
    for (const item of ordered) {
      const dimmed = active && item !== active;
      const opacity = dimmed ? model.inactiveOpacity : 1;
      const width = dimmed ? model.inactiveLineWidth
        : active ? model.activeLineWidth : model.lineWidth;
      const radius = (dimmed ? model.inactivePointSize
        : active ? model.activePointSize : model.pointSize) / 2;
      buffers.segPoints.set(item.segments, segOffset);
      for (let i = 0; i < item.segments.length; i += 4) {
        buffers.segStyle[segOffset] = width;
        buffers.segGroup[segOffset / 4] = item.model.index;
        writeColor(buffers.segColor, segOffset, item.color, opacity);
        segOffset += 4;
      }
      for (const point of item.points) {
        buffers.pointPosRadRot[pointOffset] = point.px;
        buffers.pointPosRadRot[pointOffset + 1] = point.py;
        buffers.pointPosRadRot[pointOffset + 2] = radius;
        buffers.pointGroup[pointOffset / 4] = item.model.index;
        const pointOpacity = radius > 0 ? opacity : 0;
        writeColor(buffers.pointFill, pointOffset, fill, pointOpacity);
        writeColor(buffers.pointStroke, pointOffset, item.color, pointOpacity);
        pointOffset += 4;
      }
    }
  };
  focus();
  return { buffers, series, focus };
}

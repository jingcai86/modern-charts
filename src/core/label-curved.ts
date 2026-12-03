import { allocateUniqueSvgId } from './threshold-clip';
import type { CurvedLabelArc, LabelDescriptor, LabelPadding, MeasuredLabel, SvgLabelLayout } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const SECTOR_INSET = 3;

interface CurvedLabelLine {
  radius: number;
  halfSweep: number;
  width: number;
}

interface CurvedLabelShape {
  middle: number;
  centerRadius: number;
  clockwise: boolean;
  lines: CurvedLabelLine[];
}

interface CurvedLabelState {
  paths: SVGPathElement[];
  measured: MeasuredLabel;
  fontSize: number;
  padding: LabelPadding;
}

const curvedLabels = new WeakMap<SVGGElement, CurvedLabelState>();

function curvePadding(label: LabelDescriptor): LabelPadding {
  return label.padding ?? (label.background
    ? { top: 3, right: 6, bottom: 3, left: 6 }
    : { top: 0, right: 0, bottom: 0, left: 0 });
}

function labelArcShape(
  arc: CurvedLabelArc,
  fontSize: number,
  lineHeight: number,
  lineCount: number,
  padding: LabelPadding
): CurvedLabelShape | null {
  const inner = Math.max(0, Math.min(arc.innerRadius, arc.outerRadius));
  const outer = Math.max(arc.innerRadius, arc.outerRadius);
  const sweep = Math.min(2 * Math.PI, Math.abs(arc.endAngle - arc.startAngle));
  const middle = (arc.startAngle + arc.endAngle) / 2;
  if (![inner, outer, sweep, middle].every(Number.isFinite) || sweep <= 0) return null;

  const clockwise = Math.cos(middle) >= -1e-10;
  const direction = clockwise ? 1 : -1;
  const centerRadius = (inner + outer) / 2 + direction * (padding.bottom - padding.top) / 2;
  const textHeight = (lineCount - 1) * lineHeight + fontSize;
  const requiredThickness = textHeight + padding.top + padding.bottom + 2 * SECTOR_INSET;
  if (outer - inner < requiredThickness) return null;

  const padRadius = arc.padRadius ?? Math.hypot(inner, outer);
  const padAngle = Math.min(sweep, Math.max(0, arc.padAngle ?? 0));
  const edgeGap = sweep >= 2 * Math.PI - 1e-6 ? 0 : padRadius * Math.sin(padAngle / 2);
  const cornerRadius = Math.min(Math.max(0, arc.cornerRadius ?? 0), (outer - inner) / 2);
  const lines: CurvedLabelLine[] = [];
  for (let index = 0; index < lineCount; index++) {
    const offset = ((lineCount - 1) / 2 - index) * direction * lineHeight;
    const radius = centerRadius + offset;
    const nearestEdge = Math.min(radius - inner, outer - radius) - fontSize / 2;
    const cornerInset = Math.max(0, cornerRadius - nearestEdge);
    const insetRatio = (edgeGap + cornerInset + SECTOR_INSET) / (radius - fontSize / 2);
    const insetAngle = Math.asin(Math.min(1, insetRatio));
    const halfSweep = Math.min(Math.PI / 2, sweep / 2 - insetAngle);
    const width = 2 * halfSweep * radius;
    if (!(width > 0)) return null;
    lines.push({ radius, halfSweep, width });
  }
  return { middle, centerRadius, clockwise, lines };
}

function measureCurvedLabel(
  descriptor: LabelDescriptor,
  fontSize: number,
  maxWidth: number | undefined,
  measure: (options: LabelDescriptor) => MeasuredLabel
): MeasuredLabel | null {
  const arc = descriptor.arc!;
  const padding = curvePadding(descriptor);
  const lineHeight = Math.max(1, descriptor.lineHeight ?? Math.round(fontSize * 1.35));
  const availableHeight =
    Math.abs(arc.outerRadius - arc.innerRadius) - padding.top - padding.bottom - 2 * SECTOR_INSET;
  const maxLines = 1 + Math.floor((availableHeight - fontSize) / lineHeight);
  if (maxLines < 1) return null;
  const maxHeight = Math.min(descriptor.maxHeight ?? Infinity, maxLines * lineHeight + padding.top + padding.bottom);

  let width = maxWidth ?? Infinity;
  let lineCount = 1;
  // Wrapped lines can sit at a smaller radius than the centerline. Re-measure
  // against the shortest path whenever wrapping adds another line.
  while (lineCount <= maxLines) {
    const shape = labelArcShape(arc, fontSize, lineHeight, lineCount, padding);
    if (!shape) return null;
    width = shape.lines.reduce((limit, line) => Math.min(limit, line.width), width);
    const measured = measure({ ...descriptor, maxWidth: width, maxHeight, lineHeight, rotation: 0, maxRotation: 0 });
    if (measured.lineCount > lineCount) {
      lineCount = measured.lineCount;
      continue;
    }
    return measured.boxWidth <= width ? measured : null;
  }
  return null;
}

function makePath(
  line: CurvedLabelLine,
  shape: CurvedLabelShape,
  x: number,
  y: number
): string {
  const sweep = shape.clockwise ? line.halfSweep : -line.halfSweep;
  const start = shape.middle - sweep;
  const end = shape.middle + sweep;
  const from = `${line.radius * Math.sin(start) - x} ${-line.radius * Math.cos(start) - y}`;
  const to = `${line.radius * Math.sin(end) - x} ${-line.radius * Math.cos(end) - y}`;
  return `M ${from} A ${line.radius} ${line.radius} 0 0 ${shape.clockwise ? 1 : 0} ${to}`;
}

function appendCurvedLabelText(
  group: SVGGElement,
  text: SVGTextElement,
  descriptor: LabelDescriptor,
  measured: MeasuredLabel,
  fontSize: number,
  iconPrefix: string,
  iconSuffix: string
): void {
  const defs = document.createElementNS(SVG_NS, 'defs');
  text.setAttribute('text-anchor', 'middle');
  text.setAttribute('dominant-baseline', 'central');
  const paths = measured.lines.map((line, index) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.id = allocateUniqueSvgId('mc-label-curve');
    defs.appendChild(path);

    const textPath = document.createElementNS(SVG_NS, 'textPath');
    textPath.setAttribute('href', `#${path.id}`);
    textPath.setAttribute('startOffset', '50%');
    const prefix = index === 0 ? iconPrefix : '';
    const suffix = index === measured.lines.length - 1 ? iconSuffix : '';
    textPath.textContent = `${prefix}${line.text}${suffix}`;
    text.appendChild(textPath);
    return path;
  });
  group.append(defs, text);
  curvedLabels.set(group, {
    paths,
    measured,
    fontSize,
    padding: curvePadding(descriptor)
  });
  updateCurvedLabelGeometry(group, descriptor.arc!);
}

/** Updates a curved label's paths during sector motion. Returns false for a straight or custom label. */
export function updateCurvedLabelGeometry(group: SVGGElement, arc: CurvedLabelArc): boolean {
  const curve = curvedLabels.get(group);
  if (!curve) return false;

  const { paths, measured, fontSize, padding } = curve;
  const shape = labelArcShape(arc, fontSize, measured.lineHeight, paths.length, padding);
  const fits = shape?.lines.every((line, index) => {
    const textWidth = measured.lines[index].width + measured.iconExtraWidth + padding.left + padding.right;
    return line.width >= textWidth;
  });
  group.style.visibility = fits ? '' : 'hidden';
  if (shape && fits) {
    const x = shape.centerRadius * Math.sin(shape.middle);
    const y = -shape.centerRadius * Math.cos(shape.middle);
    group.setAttribute('transform', `translate(${x}, ${y})`);
    paths.forEach((path, i) => path.setAttribute('d', makePath(shape.lines[i], shape, x, y)));
  }
  return true;
}

const curvedLabelLayout: SvgLabelLayout = {
  measure: measureCurvedLabel,
  renderText: appendCurvedLabelText
};

export function curvedLabelDescriptor(arc: CurvedLabelArc): Pick<LabelDescriptor, 'arc' | 'svgLayout'> {
  return { arc, svgLayout: curvedLabelLayout };
}

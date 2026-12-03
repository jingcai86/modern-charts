import { SUNBURST_HOVER_BRIGHTNESS } from '../presentation/items/sunburst-hover';

export const SUNBURST_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aCenterRadii;
layout(location = 2) in vec4 aArcBounds;
layout(location = 3) in vec4 aFillColor;
layout(location = 4) in mat4 aBoundary0;
layout(location = 8) in mat4 aBoundary1;
layout(location = 12) in mat2x4 aBoundary2;

uniform vec2 uCanvasSize;
uniform vec2 uMargin;
uniform vec3 uZoom;
uniform float uHoveredArc;

out vec2 vLocal;
flat out vec2 vRadii;
flat out int vSegmentCount;
flat out mat4 vBoundary0;
flat out mat4 vBoundary1;
flat out mat2x4 vBoundary2;
flat out vec4 vFill;

const float TWO_PI = 6.28318530718;
const float HALF_PI = 1.57079632679;
const float PI = 3.14159265359;

bool angleInSpan(float target, float aMin, float sweep) {
  float diff = mod(target - aMin, TWO_PI);
  return diff <= sweep;
}

void main() {
  float rIn = min(aCenterRadii.z, aCenterRadii.w);
  float rOut = max(aCenterRadii.z, aCenterRadii.w);
  float aMin = min(aArcBounds.x, aArcBounds.y);
  float aMax = max(aArcBounds.x, aArcBounds.y);
  float sweep = max(0.0, aMax - aMin);
  int segmentCount = int(aArcBounds.w);

  vec2 bbMin;
  vec2 bbMax;
  if (segmentCount < 0) {
    bbMin = vec2(-rOut);
    bbMax = vec2(rOut);
  } else {
    vec2 dir0 = vec2(sin(aMin), -cos(aMin));
    vec2 dir1 = vec2(sin(aMax), -cos(aMax));
    vec2 p0 = dir0 * rIn;
    vec2 p1 = dir0 * rOut;
    vec2 p2 = dir1 * rIn;
    vec2 p3 = dir1 * rOut;
    bbMin = min(min(p0, p1), min(p2, p3));
    bbMax = max(max(p0, p1), max(p2, p3));
    if (angleInSpan(0.0, aMin, sweep)) bbMin.y = min(bbMin.y, -rOut);
    if (angleInSpan(HALF_PI, aMin, sweep)) bbMax.x = max(bbMax.x, rOut);
    if (angleInSpan(PI, aMin, sweep)) bbMax.y = max(bbMax.y, rOut);
    if (angleInSpan(PI + HALF_PI, aMin, sweep)) bbMin.x = min(bbMin.x, -rOut);
  }

  float padPx = 2.0 / max(0.25, uZoom.z);
  bbMin -= vec2(padPx);
  bbMax += vec2(padPx);

  vec2 local = mix(bbMin, bbMax, aQuadPos);
  vec2 plotPos = aCenterRadii.xy + local;
  vec2 screenPos = (plotPos + uMargin) * uZoom.z + uZoom.xy;
  vec2 clipPos = vec2(
    (screenPos.x / max(1.0, uCanvasSize.x)) * 2.0 - 1.0,
    1.0 - (screenPos.y / max(1.0, uCanvasSize.y)) * 2.0
  );

  gl_Position = vec4(clipPos, 0.0, 1.0);
  vLocal = local;
  vRadii = vec2(rIn, rOut);
  vSegmentCount = segmentCount;
  vBoundary0 = aBoundary0;
  vBoundary1 = aBoundary1;
  vBoundary2 = aBoundary2;
  float brightness = float(gl_InstanceID) == uHoveredArc ? ${SUNBURST_HOVER_BRIGHTNESS} : 1.0;
  vFill = vec4(min(vec3(1.0), aFillColor.rgb * brightness), aFillColor.a);
}
`;

export const SUNBURST_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
flat in vec2 vRadii;
flat in int vSegmentCount;
flat in mat4 vBoundary0;
flat in mat4 vBoundary1;
flat in mat2x4 vBoundary2;
flat in vec4 vFill;

out vec4 outColor;

const float TWO_PI = 6.28318530718;

float boundaryValue(int i) {
  if (i < 16) return vBoundary0[i / 4][i % 4];
  if (i < 32) return vBoundary1[(i - 16) / 4][i % 4];
  return vBoundary2[(i - 32) / 4][i % 4];
}

vec4 readSegment(int i) {
  return vec4(boundaryValue(i), boundaryValue(i + 1), boundaryValue(i + 2), boundaryValue(i + 3));
}

vec2 circlePoint(vec4 segment, float advance) {
  float angle = segment.w + advance;
  return segment.xy + segment.z * vec2(cos(angle), sin(angle));
}

float angleProgress(vec2 p, float start, float sweep) {
  return mod(sign(sweep) * (atan(p.y, p.x) - start), TWO_PI);
}

void visitLine(vec2 a, vec2 b, inout int winding, inout float distance) {
  vec2 edge = b - a;
  vec2 relative = vLocal - a;
  float t = clamp(dot(relative, edge) / max(dot(edge, edge), 1e-12), 0.0, 1.0);
  distance = min(distance, length(relative - t * edge));
  if ((a.y > vLocal.y) != (b.y > vLocal.y) && relative.x < relative.y * edge.x / edge.y) {
    winding += int(sign(edge.y));
  }
}

void visitArc(vec4 segment, float sweep, inout int winding, inout float distance) {
  float r = segment.z;
  if (r <= 0.0) return;
  vec2 relative = vLocal - segment.xy;
  if (angleProgress(relative, segment.w, sweep) <= abs(sweep)) {
    distance = min(distance, abs(length(relative) - r));
  }
  if (abs(relative.y) < r) {
    float dx = sqrt((r + relative.y) * (r - relative.y));
    if (relative.x < -dx && angleProgress(vec2(-dx, relative.y), segment.w, sweep) < abs(sweep)) {
      winding -= int(sign(sweep));
    }
    if (relative.x < dx && angleProgress(vec2(dx, relative.y), segment.w, sweep) < abs(sweep)) {
      winding += int(sign(sweep));
    }
  }
}

float sectorDistance() {
  int last = (vSegmentCount - 1) * 5;
  vec2 previous = circlePoint(readSegment(last), boundaryValue(last + 4));
  int winding = 0;
  float distance = 1e10;
  for (int segment = 0; segment < vSegmentCount; segment++) {
    int i = segment * 5;
    vec4 circle = readSegment(i);
    float sweep = boundaryValue(i + 4);
    visitLine(previous, circlePoint(circle, 0.0), winding, distance);
    visitArc(circle, sweep, winding, distance);
    previous = circlePoint(circle, sweep);
  }
  return winding == 0 ? distance : -distance;
}

void main() {
  if (vSegmentCount == 0) discard;
  float r = length(vLocal);
  float d = vSegmentCount > 0 ? sectorDistance() : r - vRadii.y;
  if (vSegmentCount < 0 && vRadii.x > 0.0) d = max(d, vRadii.x - r);
  float aa = max(fwidth(d) * 0.5, 0.35);
  float alpha = vFill.a * (1.0 - smoothstep(-aa, aa, d));
  if (alpha <= 0.002) discard;
  outColor = vec4(vFill.rgb, alpha);
}
`;

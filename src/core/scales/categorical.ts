export interface BandScale<D extends string | number = string> {
  (value: D): number | undefined;
  domain(): D[];
  domain(values: Iterable<D>): this;
  range(): [number, number];
  range(values: [number, number]): this;
  padding(value: number): this;
  paddingInner(): number;
  paddingInner(value: number): this;
  paddingOuter(): number;
  paddingOuter(value: number): this;
  align(): number;
  align(value: number): this;
  round(): boolean;
  round(enabled: boolean): this;
  bandwidth(): number;
  step(): number;
  copy(): BandScale<D>;
}

export interface PointScale<D extends string | number = string> {
  (value: D): number | undefined;
  domain(): D[];
  domain(values: Iterable<D>): this;
  range(): [number, number];
  range(values: [number, number]): this;
  padding(): number;
  padding(value: number): this;
  align(): number;
  align(value: number): this;
  round(): boolean;
  round(enabled: boolean): this;
  bandwidth(): number;
  step(): number;
  copy(): PointScale<D>;
}

export interface OrdinalScale<D = string, R = string> {
  (value: D): R;
  domain(): D[];
  domain(values: Iterable<D>): this;
  range(): R[];
  range(values: Iterable<R>): this;
  unknown(): unknown;
  unknown(value: R): this;
  copy(): OrdinalScale<D, R>;
}

function createDiscreteBandScale<D extends string | number>(
  fixedInnerPadding: number | null
): BandScale<D> {
  let domainValues: D[] = [];
  let indexMap = new Map<D, number>();
  let rangeValues: [number, number] = [0, 1];
  let innerPad = fixedInnerPadding ?? 0;
  let outerPad = 0;
  let alignVal = 0.5;
  let roundOutput = false;
  let computedStep = 1;
  let computedBandwidth = 0;
  let positions: number[] = [];

  const rescale = (): void => {
    const n = domainValues.length;
    const reversed = rangeValues[1] < rangeValues[0];
    let start = reversed ? rangeValues[1] : rangeValues[0];
    const stop = reversed ? rangeValues[0] : rangeValues[1];
    const span = stop - start;

    computedStep = span / Math.max(1, n - innerPad + outerPad * 2);
    if (roundOutput) computedStep = Math.floor(computedStep);

    start += (span - computedStep * (n - innerPad)) * alignVal;
    computedBandwidth = computedStep * (1 - innerPad);
    if (roundOutput) {
      start = Math.round(start);
      computedBandwidth = Math.round(computedBandwidth);
    }

    positions = new Array(n);
    for (let i = 0; i < n; i++) {
      positions[i] = start + computedStep * i;
    }
    if (reversed) positions.reverse();
  };

  rescale();

  const scale = ((value: D): number | undefined => {
    const idx = indexMap.get(value);
    return idx === undefined ? undefined : positions[idx];
  }) as BandScale<D>;

  scale.domain = ((values?: Iterable<D>) => {
    if (!values) return domainValues.slice();
    domainValues = [];
    indexMap = new Map();
    for (const v of values) {
      if (!indexMap.has(v)) {
        indexMap.set(v, domainValues.length);
        domainValues.push(v);
      }
    }
    rescale();
    return scale;
  }) as BandScale<D>['domain'];

  scale.range = ((values?: [number, number]) => {
    if (!values) return [rangeValues[0], rangeValues[1]];
    rangeValues = [Number(values[0]), Number(values[1])];
    rescale();
    return scale;
  }) as BandScale<D>['range'];

  scale.padding = (value: number) => {
    const clamped = Math.max(0, Math.min(1, value));
    if (fixedInnerPadding === null) innerPad = clamped;
    outerPad = clamped;
    rescale();
    return scale;
  };

  scale.paddingInner = ((value?: number) => {
    if (value === undefined) return innerPad;
    if (fixedInnerPadding === null) {
      innerPad = Math.max(0, Math.min(1, value));
      rescale();
    }
    return scale;
  }) as BandScale<D>['paddingInner'];

  scale.paddingOuter = ((value?: number) => {
    if (value === undefined) return outerPad;
    outerPad = Math.max(0, value);
    rescale();
    return scale;
  }) as BandScale<D>['paddingOuter'];

  scale.align = ((value?: number) => {
    if (value === undefined) return alignVal;
    alignVal = Math.max(0, Math.min(1, value));
    rescale();
    return scale;
  }) as BandScale<D>['align'];

  scale.round = ((enabled?: boolean) => {
    if (enabled === undefined) return roundOutput;
    roundOutput = Boolean(enabled);
    rescale();
    return scale;
  }) as BandScale<D>['round'];

  scale.bandwidth = () => computedBandwidth;
  scale.step = () => computedStep;

  scale.copy = () =>
    createDiscreteBandScale<D>(fixedInnerPadding)
      .domain(domainValues)
      .range(rangeValues)
      .paddingInner(innerPad)
      .paddingOuter(outerPad)
      .align(alignVal)
      .round(roundOutput);

  return scale;
}

export function scaleBand<D extends string | number = string>(): BandScale<D> {
  return createDiscreteBandScale<D>(null);
}

export function scalePoint<D extends string | number = string>(): PointScale<D> {
  const base = createDiscreteBandScale<D>(1);
  const pointScale = base as unknown as PointScale<D>;
  pointScale.padding = ((value?: number) => {
    if (value === undefined) return base.paddingOuter();
    base.paddingOuter(value);
    return pointScale;
  }) as PointScale<D>['padding'];
  pointScale.copy = () =>
    scalePoint<D>()
      .domain(base.domain())
      .range(base.range())
      .padding(base.paddingOuter())
      .align(base.align())
      .round(base.round());
  return pointScale;
}

const IMPLICIT_UNKNOWN = Symbol('implicit');

export function scaleOrdinal<D = string, R = string>(
  initialRange: Iterable<R> = []
): OrdinalScale<D, R> {
  let domainValues: D[] = [];
  let indexMap = new Map<D, number>();
  let rangeValues: R[] = Array.from(initialRange);
  let unknownValue: R | typeof IMPLICIT_UNKNOWN = IMPLICIT_UNKNOWN;

  const scale = ((value: D): R => {
    let idx = indexMap.get(value);
    if (idx === undefined) {
      if (unknownValue !== IMPLICIT_UNKNOWN) return unknownValue;
      idx = domainValues.length;
      domainValues.push(value);
      indexMap.set(value, idx);
    }
    return rangeValues[idx % rangeValues.length];
  }) as OrdinalScale<D, R>;

  scale.domain = ((values?: Iterable<D>) => {
    if (!values) return domainValues.slice();
    domainValues = [];
    indexMap = new Map();
    for (const v of values) {
      if (!indexMap.has(v)) {
        indexMap.set(v, domainValues.length);
        domainValues.push(v);
      }
    }
    return scale;
  }) as OrdinalScale<D, R>['domain'];

  scale.range = ((values?: Iterable<R>) => {
    if (!values) return rangeValues.slice();
    rangeValues = Array.from(values);
    return scale;
  }) as OrdinalScale<D, R>['range'];

  scale.unknown = ((value?: R) => {
    if (arguments.length === 0) {
      return unknownValue === IMPLICIT_UNKNOWN ? undefined : unknownValue;
    }
    unknownValue = value as R;
    return scale;
  }) as OrdinalScale<D, R>['unknown'];

  scale.copy = () => {
    const cloned = scaleOrdinal<D, R>(rangeValues).domain(domainValues);
    if (unknownValue !== IMPLICIT_UNKNOWN) {
      cloned.unknown(unknownValue);
    }
    return cloned;
  };

  return scale;
}

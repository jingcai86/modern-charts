export type GaugePointerType = 'needle' | 'triangle' | 'pin' | 'none';

export interface GaugeBand {
  from: number;
  to: number;
  color: string;
  label?: string;
}

export interface GaugeDatum {
  value: number;
  min?: number;
  max?: number;
  label?: string;
  unit?: string;
  color?: string;
  target?: number;
  bands?: GaugeBand[];
}

export type GaugeDataInput = GaugeDatum | GaugeDatum[];

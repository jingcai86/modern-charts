export interface PieDatum {
  id: string;
  label?: string;
  value: number;
  color?: string;
}

export type PieRoseType = 'none' | 'radius' | 'area';

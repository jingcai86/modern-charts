export type AnimationEasingName =
  | 'cubic-out'
  | 'linear'
  | 'elastic-out'
  | 'back-out'
  | 'bounce-out'
  | 'quad-out';

export type MotionPresetName =
  | 'default'
  | 'gentle'
  | 'wobbly'
  | 'stiff'
  | 'slow'
  | 'molasses'
  | 'elastic'
  | 'bounce';

export type AnimationEntryMode = 'grow' | 'draw' | 'sweep' | 'scale' | 'fade';

export interface AnimationConfig {
  enabled: boolean;
  preset?: MotionPresetName;
  duration: number;
  easing: AnimationEasingName;
  stagger: number;
  streamDelay: number;
  mode?: AnimationEntryMode;
}

export interface ItemAnimationSpec {
  type:
    | 'bar-vertical'
    | 'bar-horizontal'
    | 'line-draw'
    | 'area-fade'
    | 'point-pop'
    | 'arc-sweep'
    | 'cell-pop'
    | 'radar-expand'
    | 'sankey-flow'
    | 'needle-sweep';
  index?: number;
  originX?: number;
  originY?: number;
  targetY?: number;
  targetHeight?: number;
  targetWidth?: number;
  targetRadius?: number;
}

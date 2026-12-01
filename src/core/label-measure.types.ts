import type { LabelOverflowStrategy } from './label-overflow-config.types';

export interface MeasuredLabelLine {
  text: string;
  width: number;
}

export interface MeasuredLabel {
  text: string;
  originalText: string;
  displayText: string;
  font: string;
  lines: MeasuredLabelLine[];
  lineCount: number;
  width: number;
  height: number;
  naturalWidth: number;
  lineHeight: number;
  truncated: boolean;
  overflowTriggered: boolean;
  appliedStrategy: LabelOverflowStrategy;
  appliedRotation: number;
  iconExtraWidth: number;
  boxWidth: number;
  boxHeight: number;
}

import type { MeasuredLabelLine } from './label-measure.types';
import type { LabelOverflowStrategy } from './label-overflow-config.types';

export interface LabelTruncateResult {
  text: string;
  originalText: string;
  lines: MeasuredLabelLine[];
  truncated: boolean;
  overflowTriggered: boolean;
  appliedStrategy: LabelOverflowStrategy;
  appliedRotation: number;
  naturalWidth: number;
  width: number;
}

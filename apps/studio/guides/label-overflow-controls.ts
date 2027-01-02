import type { LabelOverflowStrategy } from '../../../src/index';
import { rotatesOnOverflow } from '../../../src/core/label-overflow';

export const LABEL_OVERFLOW_MODES: readonly {
  strategy: LabelOverflowStrategy;
  label: string;
}[] = [
  { strategy: 'truncate', label: 'Truncate' },
  { strategy: 'rotate', label: 'Rotate' },
  { strategy: 'both', label: 'Rotate + truncate' },
  { strategy: 'wrap', label: 'Wrap' },
  { strategy: 'wrap-truncate', label: 'Wrap + truncate' },
  { strategy: 'rotate-wrap-truncate', label: 'Rotate + wrap + truncate' },
  { strategy: 'skip', label: 'Skip' },
  { strategy: 'skip-rotate', label: 'Skip + rotate' },
  { strategy: 'skip-wrap', label: 'Skip + wrap' },
  { strategy: 'none', label: 'None' }
];

export function getLabelOverflowCapabilities(strategy: LabelOverflowStrategy) {
  const capsWrappedLines = strategy === 'wrap-truncate' || strategy === 'rotate-wrap-truncate';
  // Non-axis labels fall back to truncation under plain 'skip'
  const truncates =
    strategy === 'truncate' ||
    strategy === 'both' ||
    strategy === 'skip' ||
    capsWrappedLines;
  const rotates = rotatesOnOverflow(strategy);
  const skipFamily =
    strategy === 'skip' || strategy === 'skip-rotate' || strategy === 'skip-wrap';
  return {
    maxWidth: strategy !== 'none',
    maxChars: truncates || rotates,
    maxLines: capsWrappedLines,
    maxRotation: rotates,
    ellipsis: truncates,
    enableTooltip: truncates || rotates,
    skipGap: skipFamily
  };
}

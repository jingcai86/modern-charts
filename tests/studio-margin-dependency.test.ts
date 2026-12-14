import { describe, it, expect } from 'vitest';
import { getSharedDisabledReason } from '../apps/studio/catalog/shared-dependency-rules';
import type { AttributeDependencyContext } from '../apps/studio/catalog/attribute-dependencies';

function marginCtx(autoSize: boolean | undefined): AttributeDependencyContext {
  return {
    chartId: 'bar',
    config: { autoSize } as AttributeDependencyContext['config'],
    vState: {} as AttributeDependencyContext['vState']
  };
}

describe('Studio margin.* attribute dependency rules', () => {
  it('disables every margin slider while autoSize is true', () => {
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(getSharedDisabledReason(`margin.${side}`, marginCtx(true)))
        .toBe('Auto-managed when autoSize is true');
    }
  });

  it('leaves margin sliders enabled when autoSize is false or unset', () => {
    expect(getSharedDisabledReason('margin.top', marginCtx(false))).toBeUndefined();
    expect(getSharedDisabledReason('margin.top', marginCtx(undefined))).toBeUndefined();
  });
});
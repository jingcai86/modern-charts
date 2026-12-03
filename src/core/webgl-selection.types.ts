import type { AriaItemDescriptor } from './aria-engine.types';
import type { ChartEventTargetRegistration } from './event-engine.types';

export interface WebGLSelectionSource {
  rootGroup: SVGGElement;
  buildEventRegistration: (index: number) => ChartEventTargetRegistration;
  createOutline: (index: number) => SVGElement;
  describe: (index: number) => Partial<AriaItemDescriptor>;
}

export interface WebGLSelectionItem {
  source: WebGLSelectionSource;
  index: number;
}

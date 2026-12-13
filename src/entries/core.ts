import { registerComponentDefinitions } from '../core/dom';
import { CORE_COMPONENT_REGISTRY } from '../core/registry';

// Core Engine
export * from '../core/i18n';
export * from '../core/format';
export * from '../core/types';
export * from '../core/features';
export * from '../core/theme';
export * from '../core/label-truncate';
export * from '../core/label-engine';
export * from '../core/animation-engine';
export * from '../core/aria-engine';
export * from '../core/event-engine';
export * from '../core/marker-engine';
export {
  PatternEngine,
  patternDots,
  patternLines,
  patternSquares,
  patternCrosshatch,
  linearGradientDef,
  radialGradientDef
} from '../core/pattern-engine';
export * from '../core/legend-engine';
export * from '../core/threshold-clip';
export * from '../core/scale-manager';
export { recordLayerItem } from '../core/chart-layers';
export * from '../core/d3-context';
export * from '../core/registry';
export * from '../core/base-chart';

// Capability Layer Web Components
export * from '../components/mc-label';
export * from '../components/mc-truncate';
export * from '../components/mc-tooltip';
export * from '../components/mc-def';
export * from '../components/mc-chart-state';
export * from '../components/mc-legend';
export * from '../components/mc-animation';
export * from '../components/mc-aria';
export * from '../components/mc-marker';
export * from '../components/layers/mc-layers';

registerComponentDefinitions(CORE_COMPONENT_REGISTRY);

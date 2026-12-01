import { configureChartFeatures } from '../../../src/core/features';
import type { ChartFeaturesConfig } from '../../../src/core/types';
import { BOOTSTRAP_DEFAULTS, formatBootstrap, parseBootstrap, type BootstrapFeatures } from '../utils/bootstrap-code';
import {
  findGuideConfigBlock,
  formatGuideConfigAssignment,
  parseGuideConfig
} from './callback-config';
import { createLiveCodeEditor, type LiveConfigEditorHandle } from './shared';

type DemoConfig = Record<string, any>;

interface FeatureGuideEditorOptions {
  title: string;
  initialConfig: DemoConfig;
  chartId: () => string;
  usage: string;
  showChartStateOptOut?: boolean;
  showTooltipOptOut?: boolean;
  onUsageChange?: (usage: string) => void;
  hint?: string;
  onConfigChange: (config: DemoConfig) => void;
  onReset: () => void;
}

/** Keep guide examples consistent with the library's shared bootstrap feature flags. */
export function createFeatureGuideBootstrap(initialFeatures: ChartFeaturesConfig) {
  const defaultFeatures = { ...BOOTSTRAP_DEFAULTS, ...initialFeatures };
  let features = defaultFeatures;
  const refreshEditors = new Set<() => void>();
  const featureListeners = new Set<() => void>();
  void configureChartFeatures({ features });

  const setFeatures = (next: BootstrapFeatures, source?: () => void): Promise<void> => {
    if (
      next.zoom === features.zoom &&
      next.csvExport === features.csvExport &&
      next.selection === features.selection &&
      next.chartState === features.chartState &&
      next.tooltip === features.tooltip
    ) {
      return Promise.resolve();
    }
    features = next;
    const ready = configureChartFeatures({ features });
    for (const refresh of refreshEditors) {
      if (refresh !== source) refresh();
    }
    for (const listener of featureListeners) listener();
    return ready;
  };

  return {
    updateFeatures(next: ChartFeaturesConfig): Promise<void> {
      return setFeatures({ ...features, ...next });
    },
    onFeaturesChanged(listener: () => void): void {
      featureListeners.add(listener);
      listener();
    },
    createEditor(options: FeatureGuideEditorOptions): LiveConfigEditorHandle {
      let config = options.initialConfig;
      let usage = options.usage;
      let standalone = true;

      const formatExample = () => {
        const chartId = options.chartId();
        return [
          formatBootstrap(
            standalone ? chartId : undefined,
            features,
            options.showChartStateOptOut,
            options.showTooltipOptOut
          ),
          `const chart = document.createElement('mc-${chartId}-chart');\nchart.style.height = '380px';\ndocument.body.appendChild(chart);`,
          formatGuideConfigAssignment(config),
          usage
        ].join('\n\n');
      };

      const refresh = () => editor.setValue(formatExample(), { resetBaseline: false });
      const editor = createLiveCodeEditor({
        title: options.title,
        language: 'js',
        initialValue: formatExample(),
        hint: options.hint ?? 'Edit the bootstrap flags or chart.config. The flags apply to both examples.',
        onApply: (source, compileCallback, onCallbackError) => {
          const chart = /^[ \t]*const\s+chart\s*=\s*document\.createElement\(\s*(['"])(mc-[a-z]+-chart)\1\s*\)/m.exec(source);
          const chartId = options.chartId();
          if (!chart || chart[2] !== `mc-${chartId}-chart`) {
            return 'Create the chart type shown in this example.';
          }
          const { chartId: registeredChart, ...nextFeatures } = parseBootstrap(source.slice(0, chart.index));
          if (registeredChart && registeredChart !== chartId) {
            return 'Use the selected chart’s subpath or the full library import.';
          }
          const chartSource = source.slice(chart.index);
          const block = findGuideConfigBlock(chartSource);
          if (!block) return 'Complete the chart.config object to update the preview.';
          const parsed = parseGuideConfig(block.literal, config, { compileCallback, onCallbackError });
          if (parsed.hasPendingCallbacks) return { pendingCallbacks: true };
          if (options.onUsageChange) {
            const nextUsage = chartSource.slice(block.end).trimStart().replace(/^;/, '').trim();
            if (nextUsage !== usage) {
              options.onUsageChange(nextUsage);
              usage = nextUsage;
            }
          }
          standalone = registeredChart !== undefined;
          config = parsed.config;
          void setFeatures(nextFeatures, refresh);
          options.onConfigChange(config);
        },
        onReset: () => {
          if (usage !== options.usage) {
            options.onUsageChange?.(options.usage);
            usage = options.usage;
          }
          standalone = true;
          void setFeatures(defaultFeatures, refresh);
          options.onReset();
        }
      });
      refreshEditors.add(refresh);
      return {
        ...editor,
        syncConfig: (nextConfig, opts = {}) => {
          config = nextConfig;
          if (opts.title) editor.setTitle(opts.title);
          editor.setValue(formatExample(), opts);
        }
      };
    }
  };
}

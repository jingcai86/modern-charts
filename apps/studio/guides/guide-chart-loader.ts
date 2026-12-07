import { loadChartById } from '../chart-loader';

/** Load a chart on demand without mounting outdated selections or detached demos. */
export function createGuideChartLoader(stage: HTMLElement) {
  let request = 0;
  const status = document.createElement('p');
  status.className = 'guide-prose';
  status.setAttribute('role', 'status');
  status.textContent = 'Preview unavailable';

  return async (chartId: string, mount: () => void, onError?: () => void): Promise<void> => {
    const id = ++request;
    const isCurrent = () => id === request && stage.isConnected;
    status.remove();
    stage.setAttribute('aria-busy', 'true');
    try {
      await loadChartById(chartId);
    } catch {
      if (isCurrent()) {
        stage.removeAttribute('aria-busy');
        stage.after(status);
        onError?.();
      }
      return;
    }
    if (isCurrent()) {
      stage.removeAttribute('aria-busy');
      mount();
    }
  };
}

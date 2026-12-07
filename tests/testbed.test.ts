import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { registerModernCharts } from '../src/index';
import {
  TESTBED_CHARTS,
  getTestbedAttributes
} from '../apps/testbed/fixtures/chart-registry';
import { renderA11yI18nPage } from '../apps/testbed/pages/a11y-i18n';
import { renderAttributeLabPage } from '../apps/testbed/pages/attribute-lab';
import { renderEdgeCasesPage } from '../apps/testbed/pages/edge-cases';
import { renderLayersFeaturesPage } from '../apps/testbed/pages/layers-features';
import { renderLayoutAutosizePage } from '../apps/testbed/pages/layout-autosize';
import { renderOverviewMatrixPage } from '../apps/testbed/pages/overview-matrix';
import {
  renderSelfTestRunnerPage,
  runTestbedSelfTests
} from '../apps/testbed/pages/self-test-runner';
import type { TestbedGlobalState } from '../apps/testbed/types';

const DEFAULT_STATE: TestbedGlobalState = {
  themeMode: 'dark',
  palette: 'shadcn',
  renderer: 'svg',
  locale: 'en-US',
  direction: 'ltr'
};

beforeAll(async () => {
  await registerModernCharts({
    features: {
      tooltip: true,
      chartState: true,
      zoom: true,
      csvExport: true,
      imageExport: true,
      selection: true
    }
  });
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('Permanent QA Testbed (apps/testbed)', () => {
  it('registers all 18 charts with attribute specs and mounts every testbed page cleanly', () => {
    expect(TESTBED_CHARTS).toHaveLength(18);
    for (const entry of TESTBED_CHARTS) {
      expect(getTestbedAttributes(entry).length).toBeGreaterThan(10);
    }

    const host = document.createElement('main');
    document.body.appendChild(host);

    const cleanups = [
      renderOverviewMatrixPage(host, DEFAULT_STATE),
      renderAttributeLabPage(host, DEFAULT_STATE, 'pie'),
      renderLayoutAutosizePage(host, DEFAULT_STATE),
      renderEdgeCasesPage(host, DEFAULT_STATE),
      renderLayersFeaturesPage(host, DEFAULT_STATE),
      renderA11yI18nPage(host, DEFAULT_STATE),
      renderSelfTestRunnerPage(host, DEFAULT_STATE)
    ];

    expect(host.querySelector('#tb-run-all-btn')).not.toBeNull();
    cleanups.forEach((cleanup) => cleanup());
  }, 15_000);

  it('passes the full automated testbed self-test suite (all 18 charts, exhaustive attribute sweeps, edge cases, layout, zoom controls, a11y, RTL, and CSV)', async () => {
    const sandbox = document.createElement('div');
    sandbox.style.width = '520px';
    sandbox.style.height = '320px';
    document.body.appendChild(sandbox);

    const results = await runTestbedSelfTests(sandbox, DEFAULT_STATE);
    const failures = results.filter((r) => !r.passed);
    expect(failures).toEqual([]);
    expect(results.length).toBeGreaterThanOrEqual(45);
  }, 30_000);
});

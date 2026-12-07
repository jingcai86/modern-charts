import type { ChartRendererMode, ThemeModePreference } from '../../src/index';

export interface TestbedGlobalState {
  themeMode: ThemeModePreference;
  palette: string;
  renderer: ChartRendererMode;
  locale: string;
  direction: 'ltr' | 'rtl';
}

export type TestbedPageCleanup = () => void;

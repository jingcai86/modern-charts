import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  ElementRef,
  OnInit,
  ViewChild
} from '@angular/core';
import { registerModernCharts } from 'modern-charts';

/** Minimal typed view of the custom-element properties used by this demo. */
interface ChartElement extends HTMLElement {
  config?: unknown;
}

const INITIAL_CONFIG = `{
  "title": "Bundle composition",
  "colorBy": "category",
  "tile": "squarify",
  "tilePadding": 3,
  "data": {
    "name": "Bundle",
    "children": [
      { "name": "Core", "children": [
        { "name": "Shared", "value": 30 },
        { "name": "Labels", "value": 25 },
        { "name": "Scales", "value": 18 } ] },
      { "name": "Charts", "children": [
        { "name": "Bar", "value": 50 },
        { "name": "Tree", "value": 34 },
        { "name": "Sankey", "value": 27 } ] },
      { "name": "Features", "children": [
        { "name": "Zoom", "value": 22 },
        { "name": "A11y", "value": 16 } ] }
    ]
  }
}`;

@Component({
  selector: 'app-root',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main>
      <section class="stage">
        <h2>Treemap chart</h2>
        <div class="chart-box">
          <mc-treemap-chart #chart></mc-treemap-chart>
        </div>
      </section>

      <aside class="panel">
        <h2>Live config (JSON)</h2>
        <textarea
          spellcheck="false"
          [value]="configText"
          (input)="onInput($event)"
        ></textarea>
        <p class="status" [class.error]="hasError">{{ status }}</p>
      </aside>
    </main>
  `
})
export class AppComponent implements OnInit {
  @ViewChild('chart') chart?: ElementRef<HTMLElement>;

  configText = INITIAL_CONFIG;
  status = 'Live — the chart updates as you type.';
  hasError = false;

  private timer?: ReturnType<typeof setTimeout>;

  async ngOnInit(): Promise<void> {
    // Registers all chart elements (no opt-in features needed for treemap).
    await registerModernCharts();
    this.apply();
  }

  onInput(event: Event): void {
    this.configText = (event.target as HTMLTextAreaElement).value;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.apply(), 250);
  }

  private apply(): void {
    const chart = this.chart?.nativeElement as ChartElement | undefined;
    if (!chart) return;
    try {
      chart.config = JSON.parse(this.configText);
      this.status = 'Live — the chart updates as you type.';
      this.hasError = false;
    } catch (err) {
      this.status = 'Config error: ' + (err as Error).message;
      this.hasError = true;
    }
  }
}

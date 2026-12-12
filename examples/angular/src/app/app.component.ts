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
  config?: Record<string, unknown>;
  data?: unknown;
}

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];

@Component({
  selector: 'app-root',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main>
      <section class="card">
        <h2>Bar chart — declarative attributes + live update</h2>
        <p>
          Config and data come from attributes; “Randomize data” swaps
          <code>chart.data</code> through the property API with a keyed morph transition.
        </p>
        <p><button type="button" (click)="randomize()">Randomize data</button></p>
        <div class="chart-box">
          <mc-bar-chart
            #bar
            config='{"title":"Quarterly cloud vs edge revenue","indexBy":"quarter","keys":["Cloud","Edge"],"legend":true,"barMaxWidth":34}'
            data='[{"quarter":"Q1","Cloud":132,"Edge":101},{"quarter":"Q2","Cloud":168,"Edge":118},{"quarter":"Q3","Cloud":184,"Edge":126},{"quarter":"Q4","Cloud":151,"Edge":140}]'
          ></mc-bar-chart>
        </div>
      </section>

      <section class="card">
        <h2>Line chart — property API with zoom controls + range slider</h2>
        <p>
          Config is assigned in <code>ngOnInit</code> after bootstrapping the zoom feature;
          <code>view</code> enables wheel zoom, pan, floating controls, and the range slider.
        </p>
        <div class="chart-box">
          <mc-line-chart #line></mc-line-chart>
        </div>
      </section>
    </main>
  `
})
export class AppComponent implements OnInit {
  @ViewChild('bar') bar?: ElementRef<HTMLElement>;
  @ViewChild('line') line?: ElementRef<HTMLElement>;

  async ngOnInit(): Promise<void> {
    // Registers all chart elements and boots opt-in features (zoom here).
    await registerModernCharts({ features: { zoom: true } });

    const line = this.line?.nativeElement as ChartElement | undefined;
    if (!line) return;
    const months = (fn: (i: number) => number) =>
      Array.from({ length: 24 }, (_, i) => ({ x: 'm' + i, y: fn(i) }));
    line.config = {
      title: 'Monthly revenue vs costs',
      legend: true,
      animate: false,
      view: {
        enabled: true,
        zoomable: true,
        pannable: true,
        slider: true,
        showControls: true,
        start: 20,
        end: 80
      },
      data: [
        { id: 'revenue', data: months((i) => Math.round(124 + 11 * i + 20 * Math.sin(i / 2))) },
        { id: 'costs', data: months((i) => Math.round(96 + 4 * i + 8 * Math.cos(i / 3))) }
      ]
    };
  }

  randomize(): void {
    const bar = this.bar?.nativeElement as ChartElement | undefined;
    if (!bar) return;
    bar.data = QUARTERS.map((quarter) => ({
      quarter,
      Cloud: Math.round(100 + Math.random() * 120),
      Edge: Math.round(80 + Math.random() * 90)
    }));
  }
}

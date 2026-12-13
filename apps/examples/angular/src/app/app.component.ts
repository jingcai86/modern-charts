import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
// Side-effect import: registers the <mc-*-chart> custom elements.
import 'modern-charts';

@Component({
  selector: 'app-root',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main>
      <section class="card">
        <div class="card-links">
          <a class="studio-back-link" href="../">← Back to Studio</a>
          <a class="studio-source-link" href="https://github.com/jingcai86/modern-charts/blob/main/apps/examples/angular/src/app/app.component.ts#L23" target="_blank" rel="noopener noreferrer">View source on GitHub ↗</a>
        </div>
        <h1>modern-charts · Angular demo</h1>
        <p>
          The treemap below is configured through a single declarative <code>config</code>
          attribute — no component logic required.
        </p>
        <div class="chart-box">
          <mc-treemap-chart
            config='{"title":"Bundle composition","data":{"name":"Bundle","children":[{"name":"Core","children":[{"name":"Shared","value":30},{"name":"Labels","value":25}]},{"name":"Charts","children":[{"name":"Bar","value":50},{"name":"Tree","value":34}]}]}}'
          ></mc-treemap-chart>
        </div>
      </section>
    </main>
  `
})
export class AppComponent {}

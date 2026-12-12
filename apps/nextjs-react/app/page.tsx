import { LiveConfigPanel } from '../components/LiveConfigPanel';

/** Declarative config shipped to the browser inside the server-rendered host tag. */
const SANKEY_CONFIG = `{
  "title": "Energy flows",
  "nodeWidth": 18,
  "nodePadding": 24,
  "data": {
    "nodes": [
      { "id": "Solar", "name": "Solar" },
      { "id": "Wind", "name": "Wind" },
      { "id": "Gas", "name": "Gas" },
      { "id": "Grid", "name": "Grid" },
      { "id": "Homes", "name": "Homes" },
      { "id": "Industry", "name": "Industry" }
    ],
    "links": [
      { "source": "Solar", "target": "Grid", "value": 34 },
      { "source": "Wind", "target": "Grid", "value": 28 },
      { "source": "Gas", "target": "Grid", "value": 18 },
      { "source": "Grid", "target": "Homes", "value": 52 },
      { "source": "Grid", "target": "Industry", "value": 28 }
    ]
  }
}`;

export default function Page() {
  return (
    <main>
      <section className="stage">
        <h2>Sankey chart</h2>
        <p className="ssr-note">
          This <code>&lt;mc-sankey-chart&gt;</code> host — including its declarative config — is
          rendered by the <strong>server</strong> into the initial HTML (view source to see it).
          The client bundle only bootstraps the library and upgrades the element after hydration.
        </p>
        <div className="chart-box">
          <mc-sankey-chart id="sankey" config={SANKEY_CONFIG} />
        </div>
      </section>

      <LiveConfigPanel chartId="sankey" initialConfig={SANKEY_CONFIG} />
    </main>
  );
}

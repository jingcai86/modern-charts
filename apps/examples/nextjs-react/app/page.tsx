import { Bootstrap } from '../components/Bootstrap';

/** Minimal declarative config shipped inside the server-rendered host tag. */
const SANKEY_CONFIG = `{
  "title": "Energy flows",
  "data": {
    "nodes": [
      { "id": "Solar" },
      { "id": "Wind" },
      { "id": "Grid" },
      { "id": "Homes" },
      { "id": "Industry" }
    ],
    "links": [
      { "source": "Solar", "target": "Grid", "value": 34 },
      { "source": "Wind", "target": "Grid", "value": 28 },
      { "source": "Grid", "target": "Homes", "value": 45 },
      { "source": "Grid", "target": "Industry", "value": 17 }
    ]
  }
}`;

export default function Page() {
  return (
    <>
      <Bootstrap />
      <main>
        <section className="card">
          <div className="card-links">
            <a className="studio-back-link" href="../">← Back to Studio</a>
            <a className="studio-source-link" href="https://github.com/jingcai86/modern-charts/blob/main/apps/examples/nextjs-react/app/page.tsx#L4-L21" target="_blank" rel="noopener noreferrer">View source on GitHub ↗</a>
          </div>
          <h1>modern-charts · Next.js demo</h1>
          <p className="ssr-note">
            This <code>&lt;mc-sankey-chart&gt;</code> host — including its minimal config — is
            rendered by the <strong>server</strong> into the initial HTML; the client bootstrap
            only upgrades it after hydration.
          </p>
          <div className="chart-box">
            <mc-sankey-chart config={SANKEY_CONFIG} />
          </div>
        </section>
      </main>
    </>
  );
}

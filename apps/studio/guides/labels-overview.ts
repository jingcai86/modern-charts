const labelsCssGif = new URL('./assets/labels-overview-css.gif', import.meta.url).href;
const labelsCssPoster = new URL('./assets/labels-overview-css-poster.png', import.meta.url).href;

export function renderLabelsOverview(container: HTMLElement): void {
  const architecture = document.createElement('section');
  architecture.className = 'panel-card guide-section';
  architecture.innerHTML = `
    <h2 class="panel-title">Universal Label Architecture (<code>&lt;mc-label&gt;</code>)</h2>
    <div>
      <p class="guide-prose">The shared label engine formats and lays out text across chart types.</p>
      <p class="guide-prose">
        It uses <code>@chenglou/pretext</code> to measure text on a canvas and calculate line breaks before rendering,
        helping avoid forced layout reflows.
      </p>
      <p class="guide-prose">Choose an SVG label, rich HTML, or a custom renderer.</p>
    </div>
    <div class="guide-pillars-grid">
      <div class="guide-pillar-card">
        <h3>SVG Mode (<code>'svg'</code>)</h3>
        <p>Renders crisp SVG <code>&lt;text&gt;</code>/<code>&lt;tspan&gt;</code> with automatic Pretext line wrapping, custom <code>formatter</code> strings/functions, backgrounds, and padding.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Rich HTML Mode (<code>'foreignObject'</code>)</h3>
        <p>Renders Pretext-sized SVG <code>&lt;foreignObject&gt;</code> HTML pills with inline SVG icons (<code>icon</code>, <code>iconPosition</code>) and custom <code>templateHtml</code>.</p>
      </div>
      <div class="guide-pillar-card">
        <h3>Custom Renderer (<code>labelRenderer</code>)</h3>
        <p>Take complete programmatic control via <code>(descriptor, measured, defaultRender) =&gt; SVGElement | HTMLElement</code> with exact Pretext dimensions pre-computed for you.</p>
      </div>
    </div>
  `;

  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <div class="auto-size-split-grid auto-size-split-grid--media-wide">
      <div class="auto-size-copy-stack">
        <h2 class="panel-title">Style labels with CSS</h2>
        <p class="guide-prose">
          Expose the generated text as a CSS part and style it from your application. In the
          CSS example, changing a custom property updates the pie labels while the chart stays in place.
        </p>
      </div>
      <figure class="auto-size-figure auto-size-card">
        <a href="${labelsCssGif}" target="_blank" rel="noopener">
          <picture>
            <source srcset="${labelsCssPoster}" media="(prefers-reduced-motion: reduce)" />
            <img src="${labelsCssGif}" width="800" height="445" loading="lazy"
              alt="Studio CSS editor and pie chart: changing the slice label color in the editor changes the chart labels from yellow to cyan." />
          </picture>
        </a>
        <figcaption class="guide-prose">
          <strong>CSS changes update chart labels.</strong> The editor changes a custom property used by
          the exposed text part. A static frame is shown when reduced motion is preferred.
        </figcaption>
      </figure>
    </div>
  `;
  container.append(architecture, section);
}

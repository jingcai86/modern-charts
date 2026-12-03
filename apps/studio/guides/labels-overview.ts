const labelsCssGif = new URL('./assets/labels-overview-css.gif', import.meta.url).href;
const labelsCssPoster = new URL('./assets/labels-overview-css-poster.png', import.meta.url).href;

export function renderLabelsOverview(container: HTMLElement): void {
  const section = document.createElement('section');
  section.className = 'panel-card guide-section';
  section.innerHTML = `
    <div class="auto-size-split-grid auto-size-split-grid--media-wide">
      <div class="auto-size-copy-stack">
        <h2 class="panel-title">Style labels with CSS</h2>
        <p class="guide-prose">
          Chart labels can use SVG text, HTML, or a custom renderer. Choose a target to style
          only the labels you want, then use a formatter or an HTML template to change their content.
        </p>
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
  container.appendChild(section);
}

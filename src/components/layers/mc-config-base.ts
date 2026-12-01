import { HTMLElementBase } from '../../core/dom';

export abstract class MCConfigBaseElement extends HTMLElementBase {
  constructor() {
    super();
  }

  connectedCallback(): void {
    this.style.display = 'none';
    this.notifyChange();
  }

  connectedMoveCallback(): void {
    this.notifyChange();
  }

  disconnectedCallback(): void {
    this.notifyChange();
  }

  attributeChangedCallback(
    _name: string,
    oldVal: string | null,
    newVal: string | null
  ): void {
    if (oldVal !== newVal) {
      this.notifyChange();
    }
  }

  protected notifyChange(): void {
    this.dispatchEvent(
      new CustomEvent('mc-layer-change', {
        bubbles: true,
        composed: true,
        detail: { source: this.tagName.toLowerCase(), element: this }
      })
    );
  }
}

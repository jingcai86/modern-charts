import 'react';

// TypeScript declarations for the modern-charts custom elements used by this demo.
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'mc-sankey-chart': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        config?: string;
        data?: string;
      };
    }
  }
}

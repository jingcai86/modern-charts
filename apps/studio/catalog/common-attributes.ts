import type { ChartAttributeSpec } from './types';

export const COMMON_ATTRIBUTES: ChartAttributeSpec[] = [
  // Sizing & Layout
  {
    configPath: 'autoSize',
    attrName: 'auto-size',
    category: 'Sizing & Layout',
    control: 'boolean',
    description:
      'When true, observes parent container resize via ResizeObserver. When false, uses container snapshot size + .resize().',
    defaultValue: true
  },
  {
    configPath: 'title',
    attrName: 'chart-title',
    category: 'Sizing & Layout',
    control: 'text',
    description: 'Chart heading rendered via universal <mc-label>.',
    defaultValue: ''
  },
  {
    configPath: 'margin.top',
    attrName: 'margin (top)',
    category: 'Sizing & Layout',
    control: 'range',
    min: 12,
    max: 90,
    step: 2,
    description: 'Top inner margin in pixels.',
    defaultValue: 36
  },
  {
    configPath: 'margin.right',
    attrName: 'margin (right)',
    category: 'Sizing & Layout',
    control: 'range',
    min: 12,
    max: 110,
    step: 2,
    description: 'Right inner margin in pixels.',
    defaultValue: 28
  },
  {
    configPath: 'margin.bottom',
    attrName: 'margin (bottom)',
    category: 'Sizing & Layout',
    control: 'range',
    min: 20,
    max: 120,
    step: 2,
    description: 'Bottom inner margin in pixels.',
    defaultValue: 76
  },
  {
    configPath: 'margin.left',
    attrName: 'margin (left)',
    category: 'Sizing & Layout',
    control: 'range',
    min: 20,
    max: 110,
    step: 2,
    description: 'Left inner margin in pixels.',
    defaultValue: 56
  },

  // Internationalization
  {
    configPath: 'i18n.locale',
    attrName: 'config only',
    category: 'Internationalization',
    control: 'text',
    description:
      'BCP 47 locale for chart numbers and dates, such as en-US, de-DE, or ar-EG. Leave blank to use the Studio language.',
    defaultValue: ''
  },
  {
    configPath: 'i18n.timeZone',
    attrName: 'config only',
    category: 'Internationalization',
    control: 'text',
    description:
      'IANA time zone for date labels, such as America/Los_Angeles or Asia/Tokyo. Leave blank to use the runtime time zone.',
    defaultValue: ''
  },
  {
    configPath: 'i18n.direction',
    attrName: 'config only',
    category: 'Internationalization',
    control: 'select',
    options: [
      { label: 'Studio language', value: '' },
      { label: 'ltr (left to right)', value: 'ltr' },
      { label: 'rtl (right to left)', value: 'rtl' }
    ],
    description:
      'Text direction for chart labels, legends, and tooltips.',
    defaultValue: ''
  },

  // Theme Layer
  {
    configPath: 'themeMode',
    attrName: 'theme-mode',
    category: 'Theme Layer (<mc-theme-layer>)',
    control: 'select',
    options: [
      { label: 'system (OS Default)', value: 'system' },
      { label: 'dark', value: 'dark' },
      { label: 'light', value: 'light' }
    ],
    description: 'Color scheme mode applied to the chart canvas and tooltips.',
    defaultValue: 'system'
  },
  {
    configPath: 'palette',
    attrName: 'palette',
    category: 'Theme Layer (<mc-theme-layer>)',
    control: 'select',
    options: [
      { label: 'shadcn (20 colors)', value: 'shadcn' },
      { label: 'material (20 colors)', value: 'material' },
      { label: 'bootstrap (20 colors)', value: 'bootstrap' },
      { label: 'antd (20 colors)', value: 'antd' },
      { label: 'Neutral (generated)', value: 'neutral' }
    ],
    description:
      'Choose a 20-color chart palette or Studio’s generated Neutral. A hex, RGB, or HSL seed in config.palette generates a light-to-dark ramp.',
    defaultValue: 'shadcn'
  },
  {
    configPath: 'theme.fontSize',
    attrName: 'mc-theme-layer[font-size]',
    category: 'Theme Layer (<mc-theme-layer>)',
    control: 'range',
    min: 9,
    max: 18,
    step: 1,
    description: 'Base font size (px) passed to @chenglou/pretext measurement.',
    defaultValue: 12
  },

  // Unified Tooltip (<mc-tooltip>)
  {
    configPath: 'tooltip.enabled',
    attrName: 'mc-tooltip[enabled]',
    category: 'Tooltip (<mc-tooltip>)',
    control: 'boolean',
    description:
      'Shows or hides the unified chart tooltip singleton (<mc-tooltip>).',
    defaultValue: true
  },
  {
    configPath: 'tooltip.position',
    attrName: 'tooltip-position / mc-tooltip[position]',
    category: 'Tooltip (<mc-tooltip>)',
    control: 'select',
    options: [
      { label: 'Auto (chart default)', value: '' },
      { label: 'item (anchored on top)', value: 'item' },
      { label: 'follow (follow mouse)', value: 'follow' }
    ],
    description:
      'Choose whether the tooltip anchors cleanly on top of each active item ("item") or tracks the mouse cursor ("follow"). Keyboard Tab/Arrow focus always anchors to the focused item.',
    defaultValue: ''
  },
  {
    configPath: 'tooltip.anchorGap',
    attrName: 'mc-tooltip[anchor-gap]',
    category: 'Tooltip (<mc-tooltip>)',
    control: 'range',
    min: 0,
    max: 32,
    step: 2,
    description:
      'Pixel gap between the active chart item and the tooltip in "item" anchor mode.',
    defaultValue: 10
  },
  {
    configPath: 'tooltip.offsetX',
    attrName: 'mc-tooltip[offset-x]',
    category: 'Tooltip (<mc-tooltip>)',
    control: 'range',
    min: 0,
    max: 40,
    step: 2,
    description:
      'Horizontal pixel offset from the cursor in "follow" mode.',
    defaultValue: 14
  },
  {
    configPath: 'tooltip.offsetY',
    attrName: 'mc-tooltip[offset-y]',
    category: 'Tooltip (<mc-tooltip>)',
    control: 'range',
    min: 0,
    max: 40,
    step: 2,
    description:
      'Vertical pixel offset from the cursor in "follow" mode.',
    defaultValue: 14
  },

  // Universal <mc-label>
  {
    configPath: 'labelMode',
    attrName: 'label-mode / mc-label[mode]',
    category: 'Universal Label (<mc-label>)',
    control: 'select',
    options: [
      { label: 'svg (<text> + <tspan>)', value: 'svg' },
      { label: 'foreignObject (HTML + Icons)', value: 'foreignObject' }
    ],
    description:
      'Switches every label in the chart between SVG <text> and Pretext-sized SVG <foreignObject>.',
    defaultValue: 'svg'
  },
  {
    configPath: '__labelIconPreset',
    attrName: 'mc-label[icon]',
    category: 'Universal Label (<mc-label>)',
    control: 'select',
    options: [
      { label: 'None', value: 'none' },
      { label: 'Check SVG Icon (<foreignObject>)', value: 'check' },
      { label: 'Alert Warning SVG Icon (<foreignObject>)', value: 'warn' },
      { label: 'Lightning Bolt SVG Icon (<foreignObject>)', value: 'bolt' }
    ],
    description:
      'Embeds an inline SVG icon inside every chart label <foreignObject>, measured via @chenglou/pretext.',
    defaultValue: 'none'
  },
  {
    configPath: 'labelOverflow.strategy',
    attrName: 'label-overflow / mc-truncate[strategy]',
    category: 'Universal Label (<mc-label>)',
    control: 'select',
    options: [
      { label: 'truncate (default ellipsis)', value: 'truncate' },
      { label: 'rotate (tilt up to maxRotation)', value: 'rotate' },
      { label: 'both (rotate + truncate)', value: 'both' },
      { label: 'wrap (keep all text)', value: 'wrap' },
      { label: 'wrap + truncate', value: 'wrap-truncate' },
      { label: 'rotate + wrap + truncate', value: 'rotate-wrap-truncate' },
      { label: 'none (no overflow handling)', value: 'none' }
    ],
    description:
      'Choose how @chenglou/pretext lays out long labels. Wrap keeps all text, and the truncating modes apply the configured limits.',
    defaultValue: 'truncate'
  },
  {
    configPath: 'labelOverflow.maxWidth',
    attrName: 'mc-truncate[max-width]',
    category: 'Universal Label (<mc-label>)',
    control: 'range',
    min: 0,
    max: 180,
    step: 4,
    description:
      'Maximum pixel width for labels before overflow triggers (0 = auto per-slot width).',
    defaultValue: 0
  },
  {
    configPath: 'labelOverflow.maxChars',
    attrName: 'mc-truncate[max-chars]',
    category: 'Universal Label (<mc-label>)',
    control: 'range',
    min: 0,
    max: 32,
    step: 1,
    description:
      'Grapheme limit for truncating modes, or a trigger for Rotate. Set 0 for unlimited.',
    defaultValue: 0
  },
  {
    configPath: 'labelOverflow.maxRotation',
    attrName: 'mc-truncate[max-rotation]',
    category: 'Universal Label (<mc-label>)',
    control: 'range',
    min: -90,
    max: 90,
    step: 5,
    description:
      'Automatic rotation angle in degrees for rotate, both, and rotate-wrap-truncate. Defaults to 45 and accepts negative angles.',
    defaultValue: 45
  },
  {
    configPath: 'labelOverflow.enableTooltip',
    attrName: 'mc-truncate[enable-tooltip]',
    category: 'Universal Label (<mc-label>)',
    control: 'boolean',
    description:
      'Shows the full text of truncated or automatically rotated labels on hover and keyboard focus. Enabled by default.',
    defaultValue: true
  },

  // Interactive Item Selection
  {
    configPath: 'selection.enabled',
    attrName: 'selectable',
    label: 'Selectable items',
    category: 'Selection',
    control: 'boolean',
    description:
      'Selectable items: Enables selecting and deselecting chart items with a pointer click or keyboard Enter / Space.',
    defaultValue: false
  },
  {
    configPath: 'selection.mode',
    attrName: 'selection-mode',
    label: 'Selection mode',
    category: 'Selection',
    control: 'select',
    options: [
      { label: 'single (Single-select)', value: 'single' },
      { label: 'multiple (Multi-select)', value: 'multiple' }
    ],
    description:
      'Selection mode: single-select replaces the current selection; multi-select adds or removes individual items.',
    defaultValue: 'single'
  },

  // Animation Layer
  {
    configPath: 'animate',
    attrName: 'animate / mc-animation-layer[enabled]',
    category: 'Animation (<mc-animation-layer>)',
    control: 'boolean',
    description: 'Enables or disables entry and transition animations.',
    defaultValue: true
  },
  {
    configPath: 'motionConfig',
    attrName: 'motion-config / mc-animation-layer[preset]',
    category: 'Animation (<mc-animation-layer>)',
    control: 'select',
    options: [
      { label: 'default (520ms cubic-out)', value: 'default' },
      { label: 'gentle (680ms quad-out)', value: 'gentle' },
      { label: 'wobbly (760ms elastic-out)', value: 'wobbly' },
      { label: 'stiff (320ms cubic-out)', value: 'stiff' },
      { label: 'slow (980ms cubic-out)', value: 'slow' },
      { label: 'molasses (1450ms quad-out)', value: 'molasses' },
      { label: 'elastic (820ms elastic-out)', value: 'elastic' },
      { label: 'bounce (780ms bounce-out)', value: 'bounce' }
    ],
    description: 'Nivo-style motionConfig preset driving <mc-animation-layer>.',
    defaultValue: 'default'
  },
  {
    configPath: 'animation.stagger',
    attrName: 'mc-animation-layer[stagger]',
    category: 'Animation (<mc-animation-layer>)',
    control: 'range',
    min: 0,
    max: 120,
    step: 5,
    description: 'Per-item stagger delay in milliseconds.',
    defaultValue: 32
  },

  // Accessibility Layer (<mc-aria-layer>)
  {
    configPath: 'ariaLabel',
    attrName: 'aria-label / mc-aria[label]',
    category: 'Accessibility (<mc-aria-layer>)',
    control: 'text',
    description: 'Accessible name applied to the chart SVG figure.',
    defaultValue: 'Interactive Chart Visualization'
  },
  {
    configPath: 'isInteractive',
    attrName: 'is-interactive',
    category: 'Accessibility (<mc-aria-layer>)',
    control: 'boolean',
    description:
      'Master interactivity switch (default true). When false, renders a fully static chart: no <mc-tooltip>, no hover styles/cursors, no listeners/events, no tabindex (overrides isFocusable), keeping role="img" and aria-label on the SVG.',
    defaultValue: true
  },
  {
    configPath: 'isFocusable',
    attrName: 'is-focusable / mc-aria[is-focusable]',
    category: 'Accessibility (<mc-aria-layer>)',
    control: 'boolean',
    description:
      'Controls keyboard focus (tabindex="0" and Arrow key navigation) when isInteractive is true. Set isInteractive: true, isFocusable: false for mouse-only interactive charts.',
    defaultValue: true
  },
  {
    configPath: 'aria.itemRole',
    attrName: 'mc-aria[item-role]',
    category: 'Accessibility (<mc-aria-layer>)',
    control: 'select',
    options: [
      { label: 'graphics-symbol', value: 'graphics-symbol' },
      { label: 'listitem', value: 'listitem' },
      { label: 'img', value: 'img' },
      { label: 'button', value: 'button' }
    ],
    description: 'ARIA role assigned to each individual chart item.',
    defaultValue: 'graphics-symbol'
  },
  {
    configPath: 'aria.itemLabel',
    attrName: 'mc-aria[item-label]',
    category: 'Accessibility (<mc-aria-layer>)',
    control: 'text',
    description:
      'Custom template string (e.g. "{{seriesId}} ({{category}}): {{value}}") for every item aria-label.',
    defaultValue: ''
  }
];

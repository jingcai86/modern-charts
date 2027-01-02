import { createAttributeControls } from './attribute-controls';
import type { ChartAttributeSpec } from './types';

const sizing = createAttributeControls('Sizing & Layout');
const internationalization = createAttributeControls('Internationalization');
const theme = createAttributeControls('Theme Layer (<mc-theme-layer>)');
const tooltip = createAttributeControls('Tooltip (<mc-tooltip>)');
const label = createAttributeControls('Universal Label (<mc-label>)');
const selection = createAttributeControls('Selection');
const animation = createAttributeControls('Animation (<mc-animation-layer>)');
const accessibility = createAttributeControls('Accessibility (<mc-aria-layer>)');

export const COMMON_ATTRIBUTES: ChartAttributeSpec[] = [
  sizing.toggle('autoSize', 'auto-size', true,
    'When true, the chart and legend fill their container and margins are computed automatically. When false, uses container snapshot size + .resize() and applies configured margins.'),
  sizing.text('title', 'chart-title', '', 'Chart heading rendered via universal <mc-label>.'),
  sizing.range('margin.top', 'margin (top)', 36,
    'Top inner margin in pixels.', { min: 0, max: 260, step: 1 }),
  sizing.range('margin.right', 'margin (right)', 28,
    'Right inner margin in pixels.', { min: 0, max: 260, step: 1 }),
  sizing.range('margin.bottom', 'margin (bottom)', 76,
    'Bottom inner margin in pixels.', { min: 0, max: 260, step: 1 }),
  sizing.range('margin.left', 'margin (left)', 56,
    'Left inner margin in pixels.', { min: 0, max: 260, step: 1 }),

  internationalization.text('i18n.locale', 'config only', '',
    'BCP 47 locale for chart numbers and dates, such as en-US, de-DE, or ar-EG. Leave blank to use the Studio language.'),
  internationalization.text('i18n.timeZone', 'config only', '',
    'IANA time zone for date labels, such as America/Los_Angeles or Asia/Tokyo. Leave blank to use the runtime time zone.'),
  internationalization.select('i18n.direction', 'config only', '',
    'Text direction for chart labels, legends, and tooltips.', [
      { label: 'Studio language', value: '' },
      { label: 'ltr (left to right)', value: 'ltr' },
      { label: 'rtl (right to left)', value: 'rtl' }
    ]),

  theme.select('themeMode', 'theme-mode', 'system',
    'Color scheme mode applied to the chart canvas and tooltips.', [
      { label: 'system (OS Default)', value: 'system' },
      'dark',
      'light'
    ]),
  theme.select('palette', 'palette', 'shadcn',
    'Choose a 20-color chart palette or Studio’s generated Neutral. A hex, RGB, or HSL seed in config.palette generates a light-to-dark ramp.', [
      { label: 'shadcn (20 colors)', value: 'shadcn' },
      { label: 'material (20 colors)', value: 'material' },
      { label: 'bootstrap (20 colors)', value: 'bootstrap' },
      { label: 'antd (20 colors)', value: 'antd' },
      { label: 'Neutral (generated)', value: 'neutral' }
    ]),
  theme.range('theme.fontSize', 'mc-theme-layer[font-size]', 12,
    'Base font size (px) passed to @chenglou/pretext measurement.', { min: 9, max: 18, step: 1 }),

  tooltip.toggle('tooltip.enabled', 'mc-tooltip[enabled]', true,
    'Shows or hides the unified chart tooltip singleton (<mc-tooltip>).'),
  tooltip.select('tooltip.position', 'tooltip-position / mc-tooltip[position]', '',
    'Choose whether the tooltip anchors cleanly on top of each active item ("item") or tracks the mouse cursor ("follow"). Keyboard Tab/Arrow focus always anchors to the focused item.', [
      { label: 'Auto (chart default)', value: '' },
      { label: 'item (anchored on top)', value: 'item' },
      { label: 'follow (follow mouse)', value: 'follow' }
    ]),
  tooltip.range('tooltip.anchorGap', 'mc-tooltip[anchor-gap]', 10,
    'Pixel gap between the active chart item and the tooltip in "item" anchor mode (overridden when tooltip.offsetY is set).', { min: 0, max: 32, step: 2 }),
  tooltip.range('tooltip.offsetX', 'mc-tooltip[offset-x]', 0,
    'Horizontal pixel offset from the item center in "item" mode (positive shifts right, negative shifts left) or from the cursor in "follow" mode (default 14).', { min: -40, max: 40, step: 2 }),
  tooltip.range('tooltip.offsetY', 'mc-tooltip[offset-y]', 10,
    'Vertical pixel offset in "item" mode (overrides anchorGap when set) or from the cursor in "follow" mode (default 14).', { min: -40, max: 40, step: 2 }),

  label.select('__labelIconPreset', 'mc-label[icon]', 'none',
    'Embeds an inline SVG icon inside every chart label <foreignObject>, measured via @chenglou/pretext.', [
      { label: 'None', value: 'none' },
      { label: 'Check SVG Icon (<foreignObject>)', value: 'check' },
      { label: 'Alert Warning SVG Icon (<foreignObject>)', value: 'warn' },
      { label: 'Lightning Bolt SVG Icon (<foreignObject>)', value: 'bolt' }
    ]),
  label.select('labelOverflow.strategy', 'label-overflow / mc-truncate[strategy]', 'truncate',
    'Choose how @chenglou/pretext lays out long labels. Wrap keeps all text, and the truncating modes apply the configured limits. Skip-family strategies drop colliding axis tick labels (on by default).', [
      { label: 'truncate (default ellipsis)', value: 'truncate' },
      { label: 'rotate (tilt up to maxRotation)', value: 'rotate' },
      { label: 'both (rotate + truncate)', value: 'both' },
      { label: 'wrap (keep all text)', value: 'wrap' },
      { label: 'wrap + truncate', value: 'wrap-truncate' },
      { label: 'rotate + wrap + truncate', value: 'rotate-wrap-truncate' },
      { label: 'skip (drop colliding axis labels)', value: 'skip' },
      { label: 'skip + rotate', value: 'skip-rotate' },
      { label: 'skip + wrap', value: 'skip-wrap' },
      { label: 'none (no overflow handling)', value: 'none' }
    ]),
  label.range('labelOverflow.maxWidth', 'mc-truncate[max-width]', 0,
    'Maximum pixel width for labels before overflow triggers (0 = auto per-slot width).', { min: 0, max: 180, step: 4 }),
  label.range('labelOverflow.maxChars', 'mc-truncate[max-chars]', 0,
    'Grapheme limit for truncating modes, or a trigger for Rotate. Set 0 for unlimited.', { min: 0, max: 32, step: 1 }),
  label.range('labelOverflow.maxRotation', 'mc-truncate[max-rotation]', 45,
    'Automatic rotation angle in degrees for rotate, both, rotate-wrap-truncate, and skip-rotate. Defaults to 45 and accepts negative angles.', { min: -90, max: 90, step: 5 }),
  label.range('labelOverflow.skipGap', 'mc-truncate[skip-gap]', 6,
    'Pixel gap between axis tick labels kept by the skip strategies (default 6). Added into the measured fit calculation.', { min: 0, max: 32, step: 2 }),
  label.toggle('labelOverflow.enableTooltip', 'mc-truncate[enable-tooltip]', false,
    'Shows the full text of truncated or automatically rotated labels on hover and keyboard focus. Disabled by default.'),

  selection.toggle('selection.enabled', 'selectable', false,
    'Selectable items: Enables selecting and deselecting chart items with a pointer click or keyboard Enter / Space.', { label: 'Selectable items' }),
  selection.select('selection.mode', 'selection-mode', 'single',
    'Selection mode: single-select replaces the current selection; multi-select adds or removes individual items.', [
      { label: 'single (Single-select)', value: 'single' },
      { label: 'multiple (Multi-select)', value: 'multiple' }
    ], 'Selection mode'),

  animation.toggle('animate', 'animate / mc-animation-layer[enabled]', true,
    'Enables or disables entry and transition animations.'),
  animation.select('motionConfig', 'motion-config / mc-animation-layer[preset]', 'default',
    'Nivo-style motionConfig preset driving <mc-animation-layer>.', [
      { label: 'default (520ms cubic-out)', value: 'default' },
      { label: 'gentle (680ms quad-out)', value: 'gentle' },
      { label: 'wobbly (760ms elastic-out)', value: 'wobbly' },
      { label: 'stiff (320ms cubic-out)', value: 'stiff' },
      { label: 'slow (980ms cubic-out)', value: 'slow' },
      { label: 'molasses (1450ms quad-out)', value: 'molasses' },
      { label: 'elastic (820ms elastic-out)', value: 'elastic' },
      { label: 'bounce (780ms bounce-out)', value: 'bounce' }
    ]),
  animation.range('animation.stagger', 'mc-animation-layer[stagger]', 32,
    'Per-item stagger delay in milliseconds.', { min: 0, max: 120, step: 5 }),

  accessibility.text('ariaLabel', 'aria-label / mc-aria[label]', 'Interactive Chart Visualization',
    'Accessible name applied to the chart SVG figure.'),
  accessibility.toggle('isInteractive', 'is-interactive', true,
    'Master interactivity switch (default true). When false, renders a fully static chart: no <mc-tooltip>, no hover styles/cursors, no listeners/events, no tabindex (overrides isFocusable), keeping role="img" and aria-label on the SVG.'),
  accessibility.toggle('isFocusable', 'is-focusable / mc-aria[is-focusable]', true,
    'Controls keyboard focus (tabindex="0" and Arrow key navigation) when isInteractive is true. Set isInteractive: true, isFocusable: false for mouse-only interactive charts.'),
  accessibility.select('aria.itemRole', 'mc-aria[item-role]', 'graphics-symbol',
    'ARIA role assigned to each individual chart item.', [
      'graphics-symbol',
      'listitem',
      'img',
      'button'
    ]),
  accessibility.text('aria.itemLabel', 'mc-aria[item-label]', '',
    'Custom template string (e.g. "{{seriesId}} ({{category}}): {{value}}") for every item aria-label.')
];

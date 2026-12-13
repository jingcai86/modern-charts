import type {
  ChartTheme,
  LegendAlignment,
  LegendItem,
  LegendPosition,
  MeasuredLabel,
  ResolvedLegendConfig
} from './types';

export const LEGEND_POSITIONS = [
  'top-left',
  'top-center',
  'top-right',
  'right-top',
  'right-center',
  'right-bottom',
  'bottom-right',
  'bottom-center',
  'bottom-left',
  'left-bottom',
  'left-center',
  'left-top'
] as const satisfies readonly LegendPosition[];

const LEGEND_MARGIN_SIDES = ['top', 'bottom', 'left', 'right'] as const;

export type LegendMarginSide = typeof LEGEND_MARGIN_SIDES[number];

export function isLegendPosition(value: unknown): value is LegendPosition {
  return typeof value === 'string' &&
    ((LEGEND_MARGIN_SIDES as readonly string[]).includes(value) ||
      (LEGEND_POSITIONS as readonly string[]).includes(value));
}

export function getLegendMarginSide(position: LegendPosition): LegendMarginSide {
  if (position.startsWith('left')) return 'left';
  if (position.startsWith('right')) return 'right';
  return position.startsWith('top') ? 'top' : 'bottom';
}

export function getLegendPlacementAlign(
  position: LegendPosition,
  sideAlignment: LegendAlignment = 'middle'
): LegendAlignment {
  if (position.endsWith('-left') || position.endsWith('-top')) return 'start';
  if (position.endsWith('-right') || position.endsWith('-bottom')) return 'end';
  if (position.endsWith('-center')) return 'middle';
  return sideAlignment;
}

export function getLegendAlignmentOffset(spare: number, align?: LegendAlignment): number {
  if (align === 'start') return 0;
  if (align === 'end') return spare;
  return spare / 2;
}

export interface PositionedLegendItem {
  item: LegendItem;
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rowIndex: number;
  colIndex: number;
  measured: MeasuredLabel;
}

export interface ComputedLegendLayout {
  position: LegendPosition;
  items: PositionedLegendItem[];
  rowCount: number;
  columnCount: number;
  contentWidth: number;
  contentHeight: number;
  /** Full box dimensions including padding (top/right/bottom/left) */
  boxWidth: number;
  boxHeight: number;
  swatchSize: number;
  swatchGap: number;
  lineSwatchWidth: number;
  fontSize: number;
}

/**
 * Pure Pretext-powered SVG legend layout engine.
 * Measures every legend item's exact text width & height via `@chenglou/pretext`
 * without DOM reflow, packs items into wrapped rows (top/bottom) or columns
 * (left/right) when `wrap: true`, and aligns every row or column inside
 * the padded available area.
 */
export function computeLegendLayout(
  items: LegendItem[],
  config: ResolvedLegendConfig,
  availableWidth: number,
  availableHeight: number,
  measureText: (
    text: string,
    options?: { type?: 'legend'; fontSize?: number; maxWidth?: number }
  ) => MeasuredLabel,
  theme: ChartTheme,
  direction: 'ltr' | 'rtl' = 'ltr'
): ComputedLegendLayout {
  const fontSize = config.fontSize ?? Math.max(10, theme.fontSize - 1);
  const swatchSize = config.swatchSize;
  const swatchGap = config.swatchGap;
  const lineSwatchWidth = config.lineSwatchWidth;
  const pad = config.padding;
  const side = getLegendMarginSide(config.position);
  const isVertical = side === 'left' || side === 'right';

  const measuredEntries = items.map((item, index) => {
    const measured = measureText(item.label, {
      type: 'legend',
      fontSize,
      maxWidth: config.maxItemWidth
    });
    const itemSwatchWidth =
      item.swatch === 'line' ? Math.max(swatchSize, lineSwatchWidth) : swatchSize;
    const width = Math.ceil(itemSwatchWidth + swatchGap + measured.boxWidth);
    const height = Math.max(swatchSize + 2, Math.ceil(measured.boxHeight));
    return { item, index, measured, width, height };
  });

  if (measuredEntries.length === 0) {
    return {
      position: config.position,
      items: [],
      rowCount: 0,
      columnCount: 0,
      contentWidth: 0,
      contentHeight: 0,
      boxWidth: pad.left + pad.right,
      boxHeight: pad.top + pad.bottom,
      swatchSize,
      swatchGap,
      lineSwatchWidth,
      fontSize
    };
  }

  const positioned: PositionedLegendItem[] = [];

  if (!isVertical) {
    // Horizontal layout (top/top-left/top-right or bottom/bottom-left/bottom-right):
    // pack items into rows, wrapping when wrap !== false
    const horizAlign = getLegendPlacementAlign(config.position);
    const isRtl = direction === 'rtl';
    const usableWidth = Math.max(40, availableWidth - pad.left - pad.right);
    const rows: typeof measuredEntries[] = [];
    let currentRow: typeof measuredEntries = [];
    let currentRowWidth = 0;

    for (const entry of measuredEntries) {
      const nextWidth =
        currentRow.length === 0
          ? entry.width
          : currentRowWidth + config.itemGap + entry.width;

      if (config.wrap && currentRow.length > 0 && nextWidth > usableWidth) {
        rows.push(currentRow);
        currentRow = [entry];
        currentRowWidth = entry.width;
      } else {
        currentRow.push(entry);
        currentRowWidth = nextWidth;
      }
    }
    if (currentRow.length > 0) {
      rows.push(currentRow);
    }

    let cursorY = 0;
    let maxRowWidth = 0;
    rows.forEach((row, rowIndex) => {
      const rowWidth = row.reduce(
        (acc, e, i) => acc + e.width + (i > 0 ? config.itemGap : 0),
        0
      );
      const rowHeight = Math.max(...row.map((e) => e.height));
      maxRowWidth = Math.max(maxRowWidth, rowWidth);

      // Per-row horizontal alignment inside [pad.left, availableWidth - pad.right]
      const rowStartX = pad.left + getLegendAlignmentOffset(usableWidth - rowWidth, horizAlign);
      let cursorX = rowStartX + (isRtl ? rowWidth : 0);

      row.forEach((entry, colIndex) => {
        if (isRtl) cursorX -= entry.width;
        positioned.push({
          item: entry.item,
          index: entry.index,
          x: cursorX,
          y: pad.top + cursorY + rowHeight / 2,
          width: entry.width,
          height: entry.height,
          rowIndex,
          colIndex,
          measured: entry.measured
        });
        cursorX += isRtl ? -config.itemGap : entry.width + config.itemGap;
      });

      cursorY += rowHeight + (rowIndex < rows.length - 1 ? config.rowGap : 0);
    });

    const contentHeight = cursorY;
    return {
      position: config.position,
      items: positioned,
      rowCount: rows.length,
      columnCount: Math.max(...rows.map((r) => r.length)),
      contentWidth: maxRowWidth,
      contentHeight,
      boxWidth: maxRowWidth + pad.left + pad.right,
      boxHeight: contentHeight + pad.top + pad.bottom,
      swatchSize,
      swatchGap,
      lineSwatchWidth,
      fontSize
    };
  }

  // Stack items vertically and wrap into more columns when needed.
  const verticalAlign = getLegendPlacementAlign(config.position);
  const usableHeight = Math.max(40, availableHeight - pad.top - pad.bottom);
  const columns: typeof measuredEntries[] = [];
  let currentCol: typeof measuredEntries = [];
  let currentColHeight = 0;

  for (const entry of measuredEntries) {
    const nextHeight =
      currentCol.length === 0
        ? entry.height
        : currentColHeight + config.rowGap + entry.height;

    if (config.wrap && currentCol.length > 0 && nextHeight > usableHeight) {
      columns.push(currentCol);
      currentCol = [entry];
      currentColHeight = entry.height;
    } else {
      currentCol.push(entry);
      currentColHeight = nextHeight;
    }
  }
  if (currentCol.length > 0) {
    columns.push(currentCol);
  }

  let cursorX = 0;
  let maxColHeight = 0;
  columns.forEach((col, colIndex) => {
    const colWidth = Math.max(...col.map((e) => e.width));
    const colHeight = col.reduce(
      (acc, e, i) => acc + e.height + (i > 0 ? config.rowGap : 0),
      0
    );
    maxColHeight = Math.max(maxColHeight, colHeight);

    const colStartY = pad.top + getLegendAlignmentOffset(usableHeight - colHeight, verticalAlign);
    let cursorY = colStartY;

    col.forEach((entry, rowIndex) => {
      positioned.push({
        item: entry.item,
        index: entry.index,
        x: pad.left + cursorX,
        y: cursorY + entry.height / 2,
        width: entry.width,
        height: entry.height,
        rowIndex,
        colIndex,
        measured: entry.measured
      });
      cursorY += entry.height + config.rowGap;
    });

    cursorX += colWidth + (colIndex < columns.length - 1 ? config.itemGap : 0);
  });

  const contentWidth = cursorX;
  if (direction === 'rtl') {
    for (const item of positioned) {
      item.x = 2 * pad.left + contentWidth - item.x - item.width;
    }
  }
  return {
    position: config.position,
    items: positioned,
    rowCount: Math.max(...columns.map((c) => c.length)),
    columnCount: columns.length,
    contentWidth,
    contentHeight: maxColHeight,
    boxWidth: contentWidth + pad.left + pad.right,
    boxHeight: maxColHeight + pad.top + pad.bottom,
    swatchSize,
    swatchGap,
    lineSwatchWidth,
    fontSize
  };
}

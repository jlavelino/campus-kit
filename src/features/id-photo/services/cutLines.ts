import { PAPER_SHEETS } from '../constants/presets';
import type { SheetTemplate } from '../constants/sheetTemplates';

/** Subtle light-gray hairline (~0.17 mm at 300 DPI) for clean trimming without harsh borders. */
export const CUT_LINE_COLOR = '#CBD5E1';
export const CUT_LINE_STROKE_PX = 2;

export interface CutLineSegment {
  id: string;
  orientation: 'horizontal' | 'vertical';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface CutLineOptions {
  /** Whether to include lines that sit directly on the paper's outer 0 / max edge (default: false). */
  includePaperEdges?: boolean;
}

interface Span {
  min: number;
  max: number;
}

function addSpan(map: Map<number, Span>, coord: number, start: number, end: number) {
  const existing = map.get(coord);
  if (!existing) {
    map.set(coord, { min: start, max: end });
    return;
  }
  existing.min = Math.min(existing.min, start);
  existing.max = Math.max(existing.max, end);
}

/**
 * Computes deduplicated horizontal and vertical cut-line segments around every photo slot
 * at 300 DPI. Each line spans only the slots that touch that coordinate, so mixed layouts
 * (e.g., 4× 2×2 + 8× 1×1) never draw cut lines across neighboring photos.
 */
export function generateCutLines(
  template: SheetTemplate,
  options: CutLineOptions = {}
): CutLineSegment[] {
  const { includePaperEdges = false } = options;
  const sheet = PAPER_SHEETS[template.paperSheet];

  const verticalSpans = new Map<number, Span>();
  const horizontalSpans = new Map<number, Span>();

  for (const slot of template.slots) {
    const left = slot.x;
    const right = slot.x + slot.width;
    const top = slot.y;
    const bottom = slot.y + slot.height;

    addSpan(verticalSpans, left, top, bottom);
    addSpan(verticalSpans, right, top, bottom);
    addSpan(horizontalSpans, top, left, right);
    addSpan(horizontalSpans, bottom, left, right);
  }

  const segments: CutLineSegment[] = [];

  for (const [x, span] of verticalSpans.entries()) {
    if (!includePaperEdges && (x <= 0 || x >= sheet.widthPx)) {
      continue;
    }
    segments.push({
      id: `v-${x}-${span.min}-${span.max}`,
      orientation: 'vertical',
      x1: x,
      y1: span.min,
      x2: x,
      y2: span.max,
    });
  }

  for (const [y, span] of horizontalSpans.entries()) {
    if (!includePaperEdges && (y <= 0 || y >= sheet.heightPx)) {
      continue;
    }
    segments.push({
      id: `h-${y}-${span.min}-${span.max}`,
      orientation: 'horizontal',
      x1: span.min,
      y1: y,
      x2: span.max,
      y2: y,
    });
  }

  return segments;
}

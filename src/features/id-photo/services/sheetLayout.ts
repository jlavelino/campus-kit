import { MM_PER_INCH, PAPER_SHEETS, PRINT_DPI, type PaperSheetKey } from '../constants/presets';
import type { SheetTemplate } from '../constants/sheetTemplates';

/**
 * Recommended outer border (in mm) to guard against 2-3% auto-zoom on borderless 4R photo-lab printers.
 */
export const SAFE_OUTER_MARGIN_MM = 4.5;
export const SAFE_OUTER_MARGIN_PX = Math.round(
  (SAFE_OUTER_MARGIN_MM / MM_PER_INCH) * PRINT_DPI
);

export interface SheetMargins {
  topPx: number;
  rightPx: number;
  bottomPx: number;
  leftPx: number;
  minMarginPx: number;
  minMarginMm: number;
}

export interface SafeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  marginPx: number;
}

export interface SheetLayoutAnalysis {
  margins: SheetMargins;
  meetsSafeMargin: boolean;
  isTightFit: boolean;
  printerTip: string | null;
}

export function mmToPixels(mm: number, dpi = PRINT_DPI): number {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

export function pixelsToMm(px: number, dpi = PRINT_DPI): number {
  return Number(((px / dpi) * MM_PER_INCH).toFixed(1));
}

/**
 * Returns the inner safe-zone rectangle for a given paper sheet at 300 DPI.
 */
export function computeSafeBounds(
  paperSheet: PaperSheetKey,
  marginMm = SAFE_OUTER_MARGIN_MM
): SafeBounds {
  const sheet = PAPER_SHEETS[paperSheet];
  const marginPx = mmToPixels(marginMm, PRINT_DPI);

  return {
    x: marginPx,
    y: marginPx,
    width: Math.max(1, sheet.widthPx - marginPx * 2),
    height: Math.max(1, sheet.heightPx - marginPx * 2),
    marginPx,
  };
}

/**
 * Computes the actual outer margins around all slots in a template and flags
 * edge-to-edge layouts that need "Actual Size / No Borderless Zoom" at local print shops.
 */
export function analyzeSheetLayout(
  template: SheetTemplate,
  requiredMarginMm = SAFE_OUTER_MARGIN_MM
): SheetLayoutAnalysis {
  const sheet = PAPER_SHEETS[template.paperSheet];

  if (template.slots.length === 0) {
    const halfW = Math.floor(sheet.widthPx / 2);
    const halfH = Math.floor(sheet.heightPx / 2);
    const minPx = Math.min(halfW, halfH);

    return {
      margins: {
        topPx: halfH,
        rightPx: halfW,
        bottomPx: halfH,
        leftPx: halfW,
        minMarginPx: minPx,
        minMarginMm: pixelsToMm(minPx),
      },
      meetsSafeMargin: true,
      isTightFit: false,
      printerTip: null,
    };
  }

  let minX = sheet.widthPx;
  let minY = sheet.heightPx;
  let maxX = 0;
  let maxY = 0;

  for (const slot of template.slots) {
    minX = Math.min(minX, slot.x);
    minY = Math.min(minY, slot.y);
    maxX = Math.max(maxX, slot.x + slot.width);
    maxY = Math.max(maxY, slot.y + slot.height);
  }

  const leftPx = Math.max(0, minX);
  const topPx = Math.max(0, minY);
  const rightPx = Math.max(0, sheet.widthPx - maxX);
  const bottomPx = Math.max(0, sheet.heightPx - maxY);
  const minMarginPx = Math.min(leftPx, topPx, rightPx, bottomPx);
  const minMarginMm = pixelsToMm(minMarginPx);

  const requiredMarginPx = mmToPixels(requiredMarginMm);
  const meetsSafeMargin = minMarginPx >= requiredMarginPx;
  const isTightFit = !meetsSafeMargin;

  const printerTip = isTightFit
    ? template.paperSheet === '4R'
      ? 'Tight edge-to-edge 4R fit: ask the print shop to print at 100% actual size (turn off borderless zoom) so outer edges are not clipped.'
      : 'Tight margin layout: disable "Fit to Page" when printing so physical ID sizes stay exact.'
    : null;

  return {
    margins: {
      topPx,
      rightPx,
      bottomPx,
      leftPx,
      minMarginPx,
      minMarginMm,
    },
    meetsSafeMargin,
    isTightFit,
    printerTip,
  };
}

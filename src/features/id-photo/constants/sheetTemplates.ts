import {
  ID_PRESETS,
  PAPER_SHEETS,
  type PaperSheetKey,
  type StandardIdPresetKey,
} from './presets';

export interface SheetSlot {
  id: string;
  presetKey: StandardIdPresetKey;
  /** X coordinate in 300 DPI sheet pixels */
  x: number;
  /** Y coordinate in 300 DPI sheet pixels */
  y: number;
  /** Slot width in 300 DPI pixels */
  width: number;
  /** Slot height in 300 DPI pixels */
  height: number;
  /** True when the ID photo is rotated 90 degrees clockwise to maximize sheet yield */
  rotated?: boolean;
}

export interface SheetTemplate {
  id: string;
  label: string;
  description: string;
  paperSheet: PaperSheetKey;
  slots: SheetSlot[];
  isMixed?: boolean;
}

interface GridConfig {
  paperSheet: PaperSheetKey;
  presetKey: StandardIdPresetKey;
  columns: number;
  rows: number;
  gapX?: number;
  gapY?: number;
  rotated?: boolean;
}

/**
 * Generates centered slot coordinates for a uniform grid at 300 DPI.
 */
export function buildGridSlots({
  paperSheet,
  presetKey,
  columns,
  rows,
  gapX = 0,
  gapY = 0,
  rotated = false,
}: GridConfig): SheetSlot[] {
  const sheet = PAPER_SHEETS[paperSheet];
  const preset = ID_PRESETS[presetKey];

  const slotWidth = rotated ? preset.heightPx : preset.widthPx;
  const slotHeight = rotated ? preset.widthPx : preset.heightPx;

  const totalWidth = columns * slotWidth + Math.max(0, columns - 1) * gapX;
  const totalHeight = rows * slotHeight + Math.max(0, rows - 1) * gapY;

  const startX = Math.round((sheet.widthPx - totalWidth) / 2);
  const startY = Math.round((sheet.heightPx - totalHeight) / 2);

  const slots: SheetSlot[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      slots.push({
        id: `${presetKey}-${row}-${col}`,
        presetKey,
        x: startX + col * (slotWidth + gapX),
        y: startY + row * (slotHeight + gapY),
        width: slotWidth,
        height: slotHeight,
        rotated,
      });
    }
  }

  return slots;
}

export const FOUR_R_SINGLE_TEMPLATES: SheetTemplate[] = [
  {
    id: '4r-4x-2x2',
    label: '4 pcs • 2×2 in',
    description: 'Balanced 2×2 grid on 4R with top/bottom margin for easy trimming.',
    paperSheet: '4R',
    slots: buildGridSlots({
      paperSheet: '4R',
      presetKey: '2x2',
      columns: 2,
      rows: 2,
      gapX: 0,
      gapY: 30,
    }),
  },
  {
    id: '4r-6x-2x2',
    label: '6 pcs • 2×2 in',
    description: 'Maximum-yield edge-to-edge 2×2 grid on 4R (best with non-borderless print).',
    paperSheet: '4R',
    slots: buildGridSlots({
      paperSheet: '4R',
      presetKey: '2x2',
      columns: 2,
      rows: 3,
      gapX: 0,
      gapY: 0,
    }),
  },
  {
    id: '4r-8x-passport',
    label: '8 pcs • Passport',
    description: '8 DFA-size (35×45 mm) photos rotated on 4R with generous outer margins.',
    paperSheet: '4R',
    slots: buildGridSlots({
      paperSheet: '4R',
      presetKey: 'passport',
      columns: 2,
      rows: 4,
      gapX: 18,
      gapY: 16,
      rotated: true,
    }),
  },
  {
    id: '4r-15x-1x1',
    label: '15 pcs • 1×1 in',
    description: '15 crisp 1×1 ID photos on 4R with wide cutting space and safe borders.',
    paperSheet: '4R',
    slots: buildGridSlots({
      paperSheet: '4R',
      presetKey: '1x1',
      columns: 3,
      rows: 5,
      gapX: 24,
      gapY: 24,
    }),
  },
];

export const SHEET_TEMPLATES: SheetTemplate[] = [...FOUR_R_SINGLE_TEMPLATES];

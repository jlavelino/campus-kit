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

function buildMixed4RPackageSlots(): SheetSlot[] {
  const twoByTwo = ID_PRESETS['2x2'];
  const oneByOne = ID_PRESETS['1x1'];
  const slots: SheetSlot[] = [];

  // Top section: 2x2 grid (4 pcs of 2x2 = 1200x1200 px)
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      slots.push({
        id: `mixed-2x2-${row}-${col}`,
        presetKey: '2x2',
        x: col * twoByTwo.widthPx,
        y: row * twoByTwo.heightPx,
        width: twoByTwo.widthPx,
        height: twoByTwo.heightPx,
      });
    }
  }

  // Bottom section: 4x2 grid (8 pcs of 1x1 = 1200x600 px)
  const bottomStartY = twoByTwo.heightPx * 2;
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      slots.push({
        id: `mixed-1x1-${row}-${col}`,
        presetKey: '1x1',
        x: col * oneByOne.widthPx,
        y: bottomStartY + row * oneByOne.heightPx,
        width: oneByOne.widthPx,
        height: oneByOne.heightPx,
      });
    }
  }

  return slots;
}

export const FOUR_R_MIXED_TEMPLATES: SheetTemplate[] = [
  {
    id: '4r-mixed-4x2x2-8x1x1',
    label: 'PH Package • 4× 2×2 + 8× 1×1',
    description: 'Classic Philippine rush-ID combo tiling a full 4R sheet with zero wasted space.',
    paperSheet: '4R',
    isMixed: true,
    slots: buildMixed4RPackageSlots(),
  },
];

export const A4_TEMPLATES: SheetTemplate[] = [
  {
    id: 'a4-15x-2x2',
    label: '15 pcs • 2×2 in',
    description: '3×5 grid of 2×2 photos on A4 with wide home-printer margins.',
    paperSheet: 'A4',
    slots: buildGridSlots({
      paperSheet: 'A4',
      presetKey: '2x2',
      columns: 3,
      rows: 5,
      gapX: 36,
      gapY: 36,
    }),
  },
  {
    id: 'a4-30x-passport',
    label: '30 pcs • Passport',
    description: '5×6 grid of DFA Passport (35×45 mm) photos on A4 with safe margins.',
    paperSheet: 'A4',
    slots: buildGridSlots({
      paperSheet: 'A4',
      presetKey: 'passport',
      columns: 5,
      rows: 6,
      gapX: 32,
      gapY: 24,
    }),
  },
  {
    id: 'a4-70x-1x1',
    label: '70 pcs • 1×1 in',
    description: '7×10 grid of 1×1 photos on A4 with ≥10 mm outer margins.',
    paperSheet: 'A4',
    slots: buildGridSlots({
      paperSheet: 'A4',
      presetKey: '1x1',
      columns: 7,
      rows: 10,
      gapX: 24,
      gapY: 24,
    }),
  },
];

export const SHEET_TEMPLATES: SheetTemplate[] = [
  ...FOUR_R_SINGLE_TEMPLATES,
  ...FOUR_R_MIXED_TEMPLATES,
  ...A4_TEMPLATES,
];

export function getTemplatesForPaper(paperSheet: PaperSheetKey): SheetTemplate[] {
  return SHEET_TEMPLATES.filter((template) => template.paperSheet === paperSheet);
}

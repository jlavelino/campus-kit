export const PRINT_DPI = 300;
export const MM_PER_INCH = 25.4;

export type DimensionUnit = 'in' | 'mm';

export type StandardIdPresetKey = '1x1' | '2x2' | 'passport';
export type IdPresetKey = StandardIdPresetKey | 'custom';

export interface CustomIdDimensions {
  width: number;
  height: number;
  unit: DimensionUnit;
}

export interface IdPreset {
  key: IdPresetKey;
  label: string;
  description: string;
  physicalLabel: string;
  widthInches: number;
  heightInches: number;
  widthPx: number;
  heightPx: number;
}

export const DEFAULT_CUSTOM_DIMENSIONS: CustomIdDimensions = {
  width: 1.5,
  height: 1.5,
  unit: 'in',
};

export function toInches(value: number, unit: DimensionUnit): number {
  return unit === 'mm' ? value / MM_PER_INCH : value;
}

export function inchesToPixels(inches: number, dpi = PRINT_DPI): number {
  return Math.max(1, Math.round(inches * dpi));
}

export function dimensionsToPixels(
  dimensions: CustomIdDimensions,
  dpi = PRINT_DPI
): { widthPx: number; heightPx: number } {
  const widthInches = toInches(dimensions.width, dimensions.unit);
  const heightInches = toInches(dimensions.height, dimensions.unit);

  return {
    widthPx: inchesToPixels(widthInches, dpi),
    heightPx: inchesToPixels(heightInches, dpi),
  };
}

export function formatPhysicalSize(
  width: number,
  height: number,
  unit: DimensionUnit
): string {
  const formatNum = (value: number) =>
    Number.isInteger(value) ? String(value) : Number(value.toFixed(2)).toString();
  return `${formatNum(width)} × ${formatNum(height)} ${unit}`;
}

export function buildCustomPreset(dimensions: CustomIdDimensions): IdPreset {
  const widthInches = toInches(dimensions.width, dimensions.unit);
  const heightInches = toInches(dimensions.height, dimensions.unit);
  const { widthPx, heightPx } = dimensionsToPixels(dimensions, PRINT_DPI);
  const physicalLabel = formatPhysicalSize(
    dimensions.width,
    dimensions.height,
    dimensions.unit
  );

  return {
    key: 'custom',
    label: 'Custom',
    description: 'User-defined ID photo dimensions',
    physicalLabel,
    widthInches,
    heightInches,
    widthPx,
    heightPx,
  };
}

export const ID_PRESETS: Record<StandardIdPresetKey, IdPreset> = {
  '1x1': {
    key: '1x1',
    label: '1×1 in',
    description: 'School forms, library & org IDs',
    physicalLabel: '1 × 1 in',
    widthInches: 1,
    heightInches: 1,
    widthPx: 300,
    heightPx: 300,
  },
  '2x2': {
    key: '2x2',
    label: '2×2 in',
    description: 'Enrollment, OJT, PRC, NBI, resumes',
    physicalLabel: '2 × 2 in',
    widthInches: 2,
    heightInches: 2,
    widthPx: 600,
    heightPx: 600,
  },
  passport: {
    key: 'passport',
    label: 'Passport (35×45 mm)',
    description: 'DFA passport & visa applications',
    physicalLabel: '35 × 45 mm',
    widthInches: 35 / MM_PER_INCH,
    heightInches: 45 / MM_PER_INCH,
    widthPx: 413,
    heightPx: 531,
  },
};

export function getActiveIdPreset(
  preset: IdPresetKey,
  customDimensions: CustomIdDimensions
): IdPreset {
  if (preset === 'custom') {
    return buildCustomPreset(customDimensions);
  }
  return ID_PRESETS[preset];
}

export type PaperSheetKey = '4R' | 'A4';

export interface PaperSheetSpec {
  key: PaperSheetKey;
  label: string;
  widthInches: number;
  heightInches: number;
  widthPx: number;
  heightPx: number;
  widthPt: number;
  heightPt: number;
}

export const PAPER_SHEETS: Record<PaperSheetKey, PaperSheetSpec> = {
  '4R': {
    key: '4R',
    label: '4R (4×6 in)',
    widthInches: 4,
    heightInches: 6,
    widthPx: 1200,
    heightPx: 1800,
    widthPt: 288,
    heightPt: 432,
  },
  A4: {
    key: 'A4',
    label: 'A4 (210×297 mm)',
    widthInches: 8.27,
    heightInches: 11.69,
    widthPx: 2480,
    heightPx: 3508,
    widthPt: 595,
    heightPt: 842,
  },
};

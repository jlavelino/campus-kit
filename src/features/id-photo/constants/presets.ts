export const PRINT_DPI = 300;

export type IdPresetKey = '1x1' | '2x2' | 'passport';

export interface IdPreset {
  key: IdPresetKey;
  label: string;
  description: string;
  widthInches: number;
  heightInches: number;
  widthPx: number;
  heightPx: number;
}

export const ID_PRESETS: Record<IdPresetKey, IdPreset> = {
  '1x1': {
    key: '1x1',
    label: '1×1 in',
    description: 'School forms, library & org IDs',
    widthInches: 1,
    heightInches: 1,
    widthPx: 300,
    heightPx: 300,
  },
  '2x2': {
    key: '2x2',
    label: '2×2 in',
    description: 'Enrollment, OJT, PRC, NBI, resumes',
    widthInches: 2,
    heightInches: 2,
    widthPx: 600,
    heightPx: 600,
  },
  passport: {
    key: 'passport',
    label: 'Passport (35×45 mm)',
    description: 'DFA passport & visa applications',
    widthInches: 35 / 25.4,
    heightInches: 45 / 25.4,
    widthPx: 413,
    heightPx: 531,
  },
};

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

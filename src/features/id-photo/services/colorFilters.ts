export interface PhotoAdjustments {
  /** Exposure offset from -50 (darker) to +50 (brighter). */
  brightness: number;
  /** Contrast from -50 (flatter) to +50 (punchier). */
  contrast: number;
  /** Color temperature from -50 (cooler) to +50 (warmer). */
  warmth: number;
}

export const ADJUSTMENT_MIN = -50;
export const ADJUSTMENT_MAX = 50;

export const DEFAULT_PHOTO_ADJUSTMENTS: PhotoAdjustments = {
  brightness: 0,
  contrast: 0,
  warmth: 0,
};

export const IDENTITY_COLOR_MATRIX: number[] = [
  1, 0, 0, 0, 0,
  0, 1, 0, 0, 0,
  0, 0, 1, 0, 0,
  0, 0, 0, 1, 0,
];

export function clampAdjustment(value: number): number {
  return Math.max(ADJUSTMENT_MIN, Math.min(ADJUSTMENT_MAX, Math.round(value)));
}

export function isDefaultAdjustments(adjustments: PhotoAdjustments): boolean {
  return (
    adjustments.brightness === 0 &&
    adjustments.contrast === 0 &&
    adjustments.warmth === 0
  );
}

/**
 * Multiplies two 4×5 row-major Skia ColorMatrix arrays (a × b).
 */
export function multiplyColorMatrices(a: number[], b: number[]): number[] {
  const out = new Array<number>(20).fill(0);

  for (let row = 0; row < 4; row += 1) {
    const r = row * 5;
    for (let col = 0; col < 5; col += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) {
        sum += a[r + k] * b[k * 5 + col];
      }
      if (col === 4) {
        sum += a[r + 4];
      }
      out[r + col] = sum;
    }
  }

  return out;
}

/**
 * Builds a combined 4×5 Skia ColorMatrix from brightness, contrast, and warmth values (-50..+50).
 * Tuned for natural skin tones in indoor/dorm lighting without harsh clipping.
 */
export function buildPhotoColorMatrix(adjustments: PhotoAdjustments): number[] {
  if (isDefaultAdjustments(adjustments)) {
    return [...IDENTITY_COLOR_MATRIX];
  }

  const brightnessOffset = (clampAdjustment(adjustments.brightness) / 100) * 0.35;
  const contrastScale = 1 + (clampAdjustment(adjustments.contrast) / 100) * 0.8;
  const contrastOffset = 0.5 * (1 - contrastScale);
  const warmthShift = (clampAdjustment(adjustments.warmth) / 100) * 0.22;

  const brightnessMatrix = [
    1, 0, 0, 0, brightnessOffset,
    0, 1, 0, 0, brightnessOffset,
    0, 0, 1, 0, brightnessOffset,
    0, 0, 0, 1, 0,
  ];

  const contrastMatrix = [
    contrastScale, 0, 0, 0, contrastOffset,
    0, contrastScale, 0, 0, contrastOffset,
    0, 0, contrastScale, 0, contrastOffset,
    0, 0, 0, 1, 0,
  ];

  const warmthMatrix = [
    1 + warmthShift, 0, 0, 0, 0,
    0, 1 + warmthShift * 0.25, 0, 0, 0,
    0, 0, 1 - warmthShift, 0, 0,
    0, 0, 0, 1, 0,
  ];

  return multiplyColorMatrices(
    warmthMatrix,
    multiplyColorMatrices(contrastMatrix, brightnessMatrix)
  );
}

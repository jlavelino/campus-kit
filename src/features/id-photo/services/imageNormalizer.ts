import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export const DEFAULT_MAX_LONG_EDGE = 2048;

export interface NormalizeImageInput {
  uri: string;
  width?: number;
  height?: number;
  maxLongEdge?: number;
  compress?: number;
}

export interface NormalizedImageResult {
  uri: string;
  width: number;
  height: number;
}

function getResizeTarget(
  width: number,
  height: number,
  maxLongEdge: number
): { width?: number; height?: number } | null {
  const longEdge = Math.max(width, height);
  if (longEdge <= maxLongEdge) {
    return null;
  }

  return width >= height ? { width: maxLongEdge } : { height: maxLongEdge };
}

/**
 * Normalizes an imported or captured image by:
 * 1. Baking EXIF orientation into the pixel buffer via ImageManipulator.
 * 2. Capping the longest edge to `maxLongEdge` (default 2048px) to avoid OOM crashes on budget devices.
 */
export async function normalizeImage({
  uri,
  width,
  height,
  maxLongEdge = DEFAULT_MAX_LONG_EDGE,
  compress = 0.92,
}: NormalizeImageInput): Promise<NormalizedImageResult> {
  const context = ImageManipulator.manipulate(uri);

  try {
    if (width && height) {
      const target = getResizeTarget(width, height, maxLongEdge);
      if (target) {
        context.resize(target);
      }
    }

    const rendered = await context.renderAsync();

    try {
      // Fallback resize when caller did not know original dimensions upfront.
      if ((!width || !height) && Math.max(rendered.width, rendered.height) > maxLongEdge) {
        const fallbackTarget = getResizeTarget(rendered.width, rendered.height, maxLongEdge);
        if (fallbackTarget) {
          const secondPass = ImageManipulator.manipulate(uri);
          try {
            secondPass.resize(fallbackTarget);
            const resized = await secondPass.renderAsync();
            try {
              const saved = await resized.saveAsync({
                format: SaveFormat.JPEG,
                compress,
              });
              return {
                uri: saved.uri,
                width: saved.width,
                height: saved.height,
              };
            } finally {
              resized.release();
            }
          } finally {
            secondPass.release();
          }
        }
      }

      const saved = await rendered.saveAsync({
        format: SaveFormat.JPEG,
        compress,
      });

      return {
        uri: saved.uri,
        width: saved.width,
        height: saved.height,
      };
    } finally {
      rendered.release();
    }
  } finally {
    context.release();
  }
}

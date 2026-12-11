import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export interface CropTransformInput {
  sourceUri: string;
  sourceWidth: number;
  sourceHeight: number;
  baseWidth: number;
  baseHeight: number;
  frameWidth: number;
  frameHeight: number;
  translateX: number;
  translateY: number;
  scale: number;
  targetWidthPx: number;
  targetHeightPx: number;
}

export interface CropRect {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

export interface CroppedPhotoResult {
  uri: string;
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Maps the crop viewport's pan/zoom transform into exact source-image pixel coordinates.
 */
export function computeSourceCropRect(input: CropTransformInput): CropRect {
  const renderedWidth = input.baseWidth * input.scale;
  const renderedHeight = input.baseHeight * input.scale;

  const offsetX = (renderedWidth - input.frameWidth) / 2 - input.translateX;
  const offsetY = (renderedHeight - input.frameHeight) / 2 - input.translateY;

  const ratioX = input.sourceWidth / renderedWidth;
  const ratioY = input.sourceHeight / renderedHeight;

  const originX = Math.round(clamp(offsetX * ratioX, 0, input.sourceWidth - 1));
  const originY = Math.round(clamp(offsetY * ratioY, 0, input.sourceHeight - 1));

  const width = Math.round(
    clamp(input.frameWidth * ratioX, 1, input.sourceWidth - originX)
  );
  const height = Math.round(
    clamp(input.frameHeight * ratioY, 1, input.sourceHeight - originY)
  );

  return { originX, originY, width, height };
}

/**
 * Extracts the framed ID photo region and resizes it to the exact 300 DPI target dimensions.
 * Saves as lossless PNG so subsequent background removal and sheet compositing stay crisp.
 */
export async function cropIdPhoto(
  input: CropTransformInput
): Promise<CroppedPhotoResult> {
  const cropRect = computeSourceCropRect(input);
  const context = ImageManipulator.manipulate(input.sourceUri);

  try {
    context
      .crop(cropRect)
      .resize({
        width: input.targetWidthPx,
        height: input.targetHeightPx,
      });

    const rendered = await context.renderAsync();

    try {
      const saved = await rendered.saveAsync({
        format: SaveFormat.PNG,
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

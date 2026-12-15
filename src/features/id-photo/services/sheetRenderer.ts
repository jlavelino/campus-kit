import {
  FilterMode,
  ImageFormat,
  MipmapMode,
  Skia,
  type SkCanvas,
  type SkImage,
} from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';
import { PAPER_SHEETS, type PaperSheetKey } from '../constants/presets';
import type { SheetTemplate } from '../constants/sheetTemplates';
import {
  CUT_LINE_COLOR,
  CUT_LINE_STROKE_PX,
  generateCutLines,
} from './cutLines';

export type ExportImageFormat = 'jpeg' | 'png';

export interface RenderSingleIdPhotoInput {
  photoUri: string;
  widthPx: number;
  heightPx: number;
  backgroundColor?: string;
  format?: ExportImageFormat;
  /** JPEG quality (0–100, default: 95). Ignored for PNG. */
  quality?: number;
}

export interface RenderedImageResult {
  uri: string;
  widthPx: number;
  heightPx: number;
  format: ExportImageFormat;
}

export interface RenderPrintSheetInput {
  photoUri: string;
  template: SheetTemplate;
  showCutLines?: boolean;
  format?: ExportImageFormat;
  /** JPEG quality (0–100, default: 95). Ignored for PNG. */
  quality?: number;
}

export interface RenderedSheetResult extends RenderedImageResult {
  templateId: string;
  paperSheet: PaperSheetKey;
}

export async function loadSkiaImage(uri: string): Promise<SkImage> {
  const data = await Skia.Data.fromURI(uri);
  try {
    const image = Skia.Image.MakeImageFromEncoded(data);
    if (!image) {
      throw new Error('Failed to decode image for 300 DPI rendering.');
    }
    return image;
  } finally {
    data.dispose();
  }
}

/**
 * Draws a Skia image into a target rectangle using center-crop ("cover") semantics
 * with linear + mipmap sampling so downscaled/upscaled prints stay crisp.
 */
export function drawImageCover(
  canvas: SkCanvas,
  image: SkImage,
  dstX: number,
  dstY: number,
  dstW: number,
  dstH: number
) {
  const imgW = image.width();
  const imgH = image.height();
  const imgRatio = imgW / imgH;
  const dstRatio = dstW / dstH;

  let srcX = 0;
  let srcY = 0;
  let srcW = imgW;
  let srcH = imgH;

  if (imgRatio > dstRatio) {
    srcW = imgH * dstRatio;
    srcX = (imgW - srcW) / 2;
  } else {
    srcH = imgW / dstRatio;
    srcY = (imgH - srcH) / 2;
  }

  const paint = Skia.Paint();
  try {
    canvas.drawImageRectOptions(
      image,
      Skia.XYWHRect(srcX, srcY, srcW, srcH),
      Skia.XYWHRect(dstX, dstY, dstW, dstH),
      FilterMode.Linear,
      MipmapMode.Linear,
      paint
    );
  } finally {
    paint.dispose();
  }
}

export function writeRenderedBytes(
  bytes: Uint8Array,
  prefix: string,
  format: ExportImageFormat
): string {
  const ext = format === 'png' ? 'png' : 'jpg';
  const filename = `${prefix}-${Date.now()}.${ext}`;
  const file = new File(Paths.cache, filename);
  file.write(bytes);
  return file.uri;
}

/**
 * Renders a single ID photo off-screen via Skia at exact 300 DPI pixel dimensions
 * and saves the encoded JPG/PNG to the local cache directory.
 */
export async function renderSingleIdPhoto({
  photoUri,
  widthPx,
  heightPx,
  backgroundColor = '#FFFFFF',
  format = 'jpeg',
  quality = 95,
}: RenderSingleIdPhotoInput): Promise<RenderedImageResult> {
  const surface = Skia.Surface.MakeOffscreen(widthPx, heightPx);
  if (!surface) {
    throw new Error(
      `Unable to allocate off-screen Skia surface (${widthPx}×${heightPx} px).`
    );
  }

  const image = await loadSkiaImage(photoUri);

  try {
    const canvas = surface.getCanvas();
    canvas.drawColor(Skia.Color(backgroundColor));
    drawImageCover(canvas, image, 0, 0, widthPx, heightPx);
    surface.flush();

    const snapshot = surface.makeImageSnapshot();
    try {
      const skFormat = format === 'png' ? ImageFormat.PNG : ImageFormat.JPEG;
      const bytes = snapshot.encodeToBytes(skFormat, quality);
      const uri = writeRenderedBytes(bytes, 'campuskit-id', format);

      return {
        uri,
        widthPx,
        heightPx,
        format,
      };
    } finally {
      snapshot.dispose();
    }
  } finally {
    image.dispose();
    surface.dispose();
  }
}

/**
 * Composites all photo slots (including rotated Passport slots and mixed 2x2 + 1x1 layouts)
 * plus optional cut lines onto a full 300 DPI 4R or A4 off-screen Skia surface.
 */
export async function renderPrintSheet({
  photoUri,
  template,
  showCutLines = true,
  format = 'jpeg',
  quality = 95,
}: RenderPrintSheetInput): Promise<RenderedSheetResult> {
  const sheet = PAPER_SHEETS[template.paperSheet];
  const surface = Skia.Surface.MakeOffscreen(sheet.widthPx, sheet.heightPx);
  if (!surface) {
    throw new Error(
      `Unable to allocate off-screen ${template.paperSheet} surface (${sheet.widthPx}×${sheet.heightPx} px).`
    );
  }

  const image = await loadSkiaImage(photoUri);

  try {
    const canvas = surface.getCanvas();
    canvas.drawColor(Skia.Color('#FFFFFF'));

    for (const slot of template.slots) {
      if (slot.rotated) {
        const centerX = slot.x + slot.width / 2;
        const centerY = slot.y + slot.height / 2;
        const drawX = slot.x + (slot.width - slot.height) / 2;
        const drawY = slot.y + (slot.height - slot.width) / 2;

        canvas.save();
        canvas.rotate(90, centerX, centerY);
        drawImageCover(canvas, image, drawX, drawY, slot.height, slot.width);
        canvas.restore();
      } else {
        drawImageCover(canvas, image, slot.x, slot.y, slot.width, slot.height);
      }
    }

    if (showCutLines) {
      const cutLines = generateCutLines(template);
      const linePaint = Skia.Paint();
      try {
        linePaint.setColor(Skia.Color(CUT_LINE_COLOR));
        linePaint.setStrokeWidth(CUT_LINE_STROKE_PX);
        linePaint.setAntiAlias(true);

        for (const line of cutLines) {
          canvas.drawLine(line.x1, line.y1, line.x2, line.y2, linePaint);
        }
      } finally {
        linePaint.dispose();
      }
    }

    surface.flush();

    const snapshot = surface.makeImageSnapshot();
    try {
      const skFormat = format === 'png' ? ImageFormat.PNG : ImageFormat.JPEG;
      const bytes = snapshot.encodeToBytes(skFormat, quality);
      const prefix = `campuskit-${template.paperSheet.toLowerCase()}`;
      const uri = writeRenderedBytes(bytes, prefix, format);

      return {
        uri,
        widthPx: sheet.widthPx,
        heightPx: sheet.heightPx,
        format,
        templateId: template.id,
        paperSheet: template.paperSheet,
      };
    } finally {
      snapshot.dispose();
    }
  } finally {
    image.dispose();
    surface.dispose();
  }
}

import {
  BlendMode,
  FilterMode,
  ImageFormat,
  MipmapMode,
  Skia,
  TileMode,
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
  maskUri?: string | null;
  widthPx: number;
  heightPx: number;
  backgroundColor?: string;
  edgeFeathering?: boolean;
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
  maskUri?: string | null;
  backgroundColor?: string;
  edgeFeathering?: boolean;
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

const EXPORT_FEATHER_SIGMA = 1.5;

/**
 * Composites a foreground photo with an optional alpha mask (and optional edge feathering)
 * onto a solid background color inside a new SkImage. Caller must dispose the returned SkImage.
 */
async function buildCompositedPhotoImage(
  photoUri: string,
  maskUri: string | null | undefined,
  backgroundColor: string,
  edgeFeathering: boolean
): Promise<SkImage> {
  const foreground = await loadSkiaImage(photoUri);

  if (!maskUri) {
    return foreground;
  }

  const mask = await loadSkiaImage(maskUri);
  const width = foreground.width();
  const height = foreground.height();
  const surface = Skia.Surface.MakeOffscreen(width, height);

  if (!surface) {
    mask.dispose();
    foreground.dispose();
    throw new Error(
      `Unable to allocate compositing surface (${width}×${height} px).`
    );
  }

  try {
    const canvas = surface.getCanvas();
    canvas.drawColor(Skia.Color(backgroundColor));

    // Isolate foreground + DstIn mask inside an offscreen layer so the solid backdrop stays intact.
    canvas.saveLayer();
    drawImageCover(canvas, foreground, 0, 0, width, height);

    const maskPaint = Skia.Paint();
    const blurFilter = edgeFeathering
      ? Skia.ImageFilter.MakeBlur(
          EXPORT_FEATHER_SIGMA,
          EXPORT_FEATHER_SIGMA,
          TileMode.Clamp,
          null
        )
      : null;

    try {
      maskPaint.setBlendMode(BlendMode.DstIn);
      if (blurFilter) {
        maskPaint.setImageFilter(blurFilter);
      }

      canvas.drawImageRectOptions(
        mask,
        Skia.XYWHRect(0, 0, mask.width(), mask.height()),
        Skia.XYWHRect(0, 0, width, height),
        FilterMode.Linear,
        MipmapMode.Linear,
        maskPaint
      );
    } finally {
      blurFilter?.dispose();
      maskPaint.dispose();
    }

    canvas.restore();
    surface.flush();

    return surface.makeImageSnapshot();
  } finally {
    mask.dispose();
    foreground.dispose();
    surface.dispose();
  }
}

/**
 * Renders a single ID photo off-screen via Skia at exact 300 DPI pixel dimensions
 * and saves the encoded JPG/PNG to the local cache directory.
 */
export async function renderSingleIdPhoto({
  photoUri,
  maskUri = null,
  widthPx,
  heightPx,
  backgroundColor = '#FFFFFF',
  edgeFeathering = true,
  format = 'jpeg',
  quality = 95,
}: RenderSingleIdPhotoInput): Promise<RenderedImageResult> {
  const surface = Skia.Surface.MakeOffscreen(widthPx, heightPx);
  if (!surface) {
    throw new Error(
      `Unable to allocate off-screen Skia surface (${widthPx}×${heightPx} px).`
    );
  }

  const image = await buildCompositedPhotoImage(
    photoUri,
    maskUri,
    backgroundColor,
    edgeFeathering
  );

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
  maskUri = null,
  backgroundColor = '#FFFFFF',
  edgeFeathering = true,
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

  const image = await buildCompositedPhotoImage(
    photoUri,
    maskUri,
    backgroundColor,
    edgeFeathering
  );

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

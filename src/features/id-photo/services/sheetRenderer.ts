import { Platform } from 'react-native';
import {
  BlendMode,
  BlurStyle,
  FilterMode,
  ImageFormat,
  matchFont,
  MipmapMode,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  TileMode,
  type SkCanvas,
  type SkImage,
} from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';
import { PAPER_SHEETS, type PaperSheetKey } from '../constants/presets';
import type { SheetTemplate } from '../constants/sheetTemplates';
import { buildSkiaPathFromPoints } from '../components/SkiaMaskEditor';
import type { MaskStroke } from '../store/useIdPhotoStore';
import {
  buildPhotoColorMatrix,
  DEFAULT_PHOTO_ADJUSTMENTS,
  isDefaultAdjustments,
  type PhotoAdjustments,
} from './colorFilters';
import {
  CUT_LINE_COLOR,
  CUT_LINE_STROKE_PX,
  generateCutLines,
} from './cutLines';

export type ExportImageFormat = 'jpeg' | 'png';

export interface RenderSingleIdPhotoInput {
  photoUri: string;
  maskUri?: string | null;
  maskStrokes?: MaskStroke[];
  adjustments?: PhotoAdjustments;
  nameTagText?: string | null;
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
  maskStrokes?: MaskStroke[];
  adjustments?: PhotoAdjustments;
  nameTagText?: string | null;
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
  dstH: number,
  colorMatrix?: number[]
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
  const colorFilter = colorMatrix
    ? Skia.ColorFilter.MakeMatrix(colorMatrix)
    : null;
  try {
    if (colorFilter) {
      paint.setColorFilter(colorFilter);
    }
    canvas.drawImageRectOptions(
      image,
      Skia.XYWHRect(srcX, srcY, srcW, srcH),
      Skia.XYWHRect(dstX, dstY, dstW, dstH),
      FilterMode.Linear,
      MipmapMode.Linear,
      paint
    );
  } finally {
    colorFilter?.dispose();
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
const NAME_TAG_HEIGHT_RATIO = 0.13;

function drawNameTagStrip(
  canvas: SkCanvas,
  width: number,
  height: number,
  rawText: string
) {
  const text = rawText.trim().toUpperCase();
  if (!text) return;

  const stripHeight = Math.max(24, Math.round(height * NAME_TAG_HEIGHT_RATIO));
  const stripY = height - stripHeight;
  const maxTextWidth = width * 0.9;
  const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });

  let fontSize = Math.max(12, Math.round(stripHeight * 0.42));
  let font = matchFont({ fontFamily, fontSize, fontWeight: 'bold' });
  let bounds = font.measureText(text);

  while (bounds.width > maxTextWidth && fontSize > 10) {
    fontSize -= 2;
    font = matchFont({ fontFamily, fontSize, fontWeight: 'bold' });
    bounds = font.measureText(text);
  }

  const stripPaint = Skia.Paint();
  const dividerPaint = Skia.Paint();
  const textPaint = Skia.Paint();

  try {
    stripPaint.setColor(Skia.Color('#FFFFFF'));
    canvas.drawRect(Skia.XYWHRect(0, stripY, width, stripHeight), stripPaint);

    dividerPaint.setColor(Skia.Color('#CBD5E1'));
    canvas.drawRect(
      Skia.XYWHRect(0, stripY, width, Math.max(1, Math.round(height * 0.003))),
      dividerPaint
    );

    textPaint.setColor(Skia.Color('#000000'));
    textPaint.setAntiAlias(true);
    const textX = Math.max(8, (width - bounds.width) / 2);
    const textY = stripY + stripHeight / 2 + bounds.height * 0.35;
    canvas.drawText(text, textX, textY, textPaint, font);
  } finally {
    textPaint.dispose();
    dividerPaint.dispose();
    stripPaint.dispose();
  }
}

function buildRefinedMaskImage(
  baseMask: SkImage,
  width: number,
  height: number,
  edgeFeathering: boolean,
  maskStrokes: MaskStroke[]
): SkImage {
  const maskSurface = Skia.Surface.MakeOffscreen(width, height);
  if (!maskSurface) {
    throw new Error(
      `Unable to allocate off-screen mask surface (${width}×${height} px).`
    );
  }

  try {
    const maskCanvas = maskSurface.getCanvas();
    maskCanvas.clear(Skia.Color('transparent'));

    const basePaint = Skia.Paint();
    const blurFilter = edgeFeathering
      ? Skia.ImageFilter.MakeBlur(
          EXPORT_FEATHER_SIGMA,
          EXPORT_FEATHER_SIGMA,
          TileMode.Clamp,
          null
        )
      : null;

    try {
      if (blurFilter) {
        basePaint.setImageFilter(blurFilter);
      }
      maskCanvas.drawImageRectOptions(
        baseMask,
        Skia.XYWHRect(0, 0, baseMask.width(), baseMask.height()),
        Skia.XYWHRect(0, 0, width, height),
        FilterMode.Linear,
        MipmapMode.Linear,
        basePaint
      );
    } finally {
      blurFilter?.dispose();
      basePaint.dispose();
    }

    for (const stroke of maskStrokes) {
      const strokeWidth = Math.max(2, stroke.sizeRatio * width);
      const path = buildSkiaPathFromPoints(stroke.points, width, height);
      const strokePaint = Skia.Paint();
      const maskFilter =
        stroke.hardness === 'soft'
          ? Skia.MaskFilter.MakeBlur(
              BlurStyle.Normal,
              Math.max(1.5, strokeWidth * 0.22),
              true
            )
          : null;

      try {
        strokePaint.setStyle(PaintStyle.Stroke);
        strokePaint.setStrokeWidth(strokeWidth);
        strokePaint.setStrokeCap(StrokeCap.Round);
        strokePaint.setStrokeJoin(StrokeJoin.Round);
        strokePaint.setAntiAlias(true);

        if (stroke.mode === 'erase') {
          strokePaint.setBlendMode(BlendMode.Clear);
          strokePaint.setColor(Skia.Color('#000000'));
        } else {
          strokePaint.setBlendMode(BlendMode.SrcOver);
          strokePaint.setColor(Skia.Color('#FFFFFF'));
        }

        if (maskFilter) {
          strokePaint.setMaskFilter(maskFilter);
        }

        maskCanvas.drawPath(path, strokePaint);
      } finally {
        maskFilter?.dispose();
        strokePaint.dispose();
        path.dispose();
      }
    }

    maskSurface.flush();
    return maskSurface.makeImageSnapshot();
  } finally {
    maskSurface.dispose();
  }
}

/**
 * Composites a foreground photo with an optional alpha mask (plus manual Erase/Restore
 * brush strokes and edge feathering) onto a solid background color inside a new SkImage.
 * Caller must dispose the returned SkImage.
 */
async function buildCompositedPhotoImage(
  photoUri: string,
  maskUri: string | null | undefined,
  maskStrokes: MaskStroke[],
  adjustments: PhotoAdjustments,
  nameTagText: string | null | undefined,
  backgroundColor: string,
  edgeFeathering: boolean
): Promise<SkImage> {
  const foreground = await loadSkiaImage(photoUri);
  const colorMatrix = isDefaultAdjustments(adjustments)
    ? undefined
    : buildPhotoColorMatrix(adjustments);
  const normalizedNameTag = nameTagText?.trim() || null;

  if (!maskUri && !colorMatrix && !normalizedNameTag) {
    return foreground;
  }

  const width = foreground.width();
  const height = foreground.height();
  const surface = Skia.Surface.MakeOffscreen(width, height);

  if (!surface) {
    foreground.dispose();
    throw new Error(
      `Unable to allocate compositing surface (${width}×${height} px).`
    );
  }

  if (!maskUri) {
    try {
      const canvas = surface.getCanvas();
      canvas.drawColor(Skia.Color(backgroundColor));
      drawImageCover(canvas, foreground, 0, 0, width, height, colorMatrix);
      if (normalizedNameTag) {
        drawNameTagStrip(canvas, width, height, normalizedNameTag);
      }
      surface.flush();
      return surface.makeImageSnapshot();
    } finally {
      foreground.dispose();
      surface.dispose();
    }
  }

  const baseMask = await loadSkiaImage(maskUri);
  const refinedMask = buildRefinedMaskImage(
    baseMask,
    width,
    height,
    edgeFeathering,
    maskStrokes
  );

  try {
    const canvas = surface.getCanvas();
    canvas.drawColor(Skia.Color(backgroundColor));

    // Isolate foreground + DstIn mask inside an offscreen layer so the solid backdrop stays intact.
    canvas.saveLayer();
    drawImageCover(canvas, foreground, 0, 0, width, height, colorMatrix);

    const maskPaint = Skia.Paint();
    try {
      maskPaint.setBlendMode(BlendMode.DstIn);
      canvas.drawImageRectOptions(
        refinedMask,
        Skia.XYWHRect(0, 0, refinedMask.width(), refinedMask.height()),
        Skia.XYWHRect(0, 0, width, height),
        FilterMode.Linear,
        MipmapMode.Linear,
        maskPaint
      );
    } finally {
      maskPaint.dispose();
    }

    canvas.restore();
    if (normalizedNameTag) {
      drawNameTagStrip(canvas, width, height, normalizedNameTag);
    }
    surface.flush();

    return surface.makeImageSnapshot();
  } finally {
    refinedMask.dispose();
    baseMask.dispose();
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
  maskStrokes = [],
  adjustments = DEFAULT_PHOTO_ADJUSTMENTS,
  nameTagText = null,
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
    maskStrokes,
    adjustments,
    nameTagText,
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
  maskStrokes = [],
  adjustments = DEFAULT_PHOTO_ADJUSTMENTS,
  nameTagText = null,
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
    maskStrokes,
    adjustments,
    nameTagText,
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

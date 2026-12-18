import { useMemo, useState } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  Blur,
  BlurMask,
  Canvas,
  Circle,
  ColorMatrix,
  Group,
  Image as SkiaImage,
  Mask,
  matchFont,
  Path,
  Rect,
  Skia,
  Text as SkiaText,
  useImage,
} from '@shopify/react-native-skia';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { COLORS, RADIUS } from '@/shared/theme';
import {
  buildPhotoColorMatrix,
  isDefaultAdjustments,
} from '../services/colorFilters';
import {
  useIdPhotoStore,
  type MaskStroke,
  type NormalizedPoint,
} from '../store/useIdPhotoStore';

export interface SkiaMaskEditorProps {
  photoUri: string;
  maskUri?: string | null;
  backgroundColor?: string;
  edgeFeathering?: boolean;
  aspectRatio: number;
  editable?: boolean;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
}

const DEFAULT_MAX_WIDTH = 280;
const PREVIEW_FEATHER_BLUR = 1.2;
const NAME_TAG_HEIGHT_RATIO = 0.13;
const LOUPE_SIZE = 96;
const LOUPE_ZOOM = 2.2;
const LOUPE_MARGIN = 10;

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loupeContainer: {
    position: 'absolute',
    top: LOUPE_MARGIN,
    width: LOUPE_SIZE,
    height: LOUPE_SIZE,
    borderRadius: LOUPE_SIZE / 2,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: COLORS.white,
    backgroundColor: COLORS.surface,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 6,
  },
  loupeLeft: {
    left: LOUPE_MARGIN,
  },
  loupeRight: {
    right: LOUPE_MARGIN,
  },
});

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function buildSkiaPathFromPoints(
  points: NormalizedPoint[],
  width: number,
  height: number
) {
  const builder = Skia.PathBuilder.Make();
  try {
    if (points.length === 0) {
      return builder.build();
    }

    const first = points[0];
    builder.moveTo(first.x * width, first.y * height);

    if (points.length === 1) {
      // Tiny segment ensures single-tap dots render with round caps.
      builder.lineTo(first.x * width + 0.1, first.y * height + 0.1);
      return builder.build();
    }

    for (let i = 1; i < points.length; i += 1) {
      builder.lineTo(points[i].x * width, points[i].y * height);
    }

    return builder.build();
  } finally {
    builder.dispose();
  }
}

/**
 * Interactive Skia mask editor that composites the foreground photo, ML Kit alpha mask,
 * and non-destructive touch-painted Erase strokes over the solid backdrop.
 */
export function SkiaMaskEditor({
  photoUri,
  maskUri = null,
  backgroundColor = '#FFFFFF',
  edgeFeathering = true,
  aspectRatio,
  editable = true,
  maxWidth = DEFAULT_MAX_WIDTH,
  style,
}: SkiaMaskEditorProps) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [activeStroke, setActiveStroke] = useState<MaskStroke | null>(null);
  const [loupePoint, setLoupePoint] = useState<NormalizedPoint | null>(null);

  const brushMode = useIdPhotoStore((state) => state.brushMode);
  const brushSize = useIdPhotoStore((state) => state.brushSize);
  const brushHardness = useIdPhotoStore((state) => state.brushHardness);
  const maskStrokes = useIdPhotoStore((state) => state.maskStrokes);
  const adjustments = useIdPhotoStore((state) => state.adjustments);
  const presetKey = useIdPhotoStore((state) => state.preset);
  const nameTagEnabled = useIdPhotoStore((state) => state.nameTagEnabled);
  const nameTagText = useIdPhotoStore((state) => state.nameTagText);
  const pushStroke = useIdPhotoStore((state) => state.pushStroke);

  const hasColorFilter = !isDefaultAdjustments(adjustments);
  const colorMatrix = useMemo(
    () => buildPhotoColorMatrix(adjustments),
    [adjustments]
  );

  const activeNameTag =
    presetKey === '2x2' && nameTagEnabled
      ? nameTagText.trim().toUpperCase() || 'DELA CRUZ, JUAN A.'
      : null;

  const photoImage = useImage(photoUri);
  const maskImage = useImage(maskUri ?? undefined);

  const canvasSize = useMemo(() => {
    if (containerWidth <= 0) return null;
    const width = Math.round(Math.min(containerWidth, maxWidth));
    const height = Math.max(1, Math.round(width / aspectRatio));
    return { width, height };
  }, [containerWidth, maxWidth, aspectRatio]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && nextWidth !== containerWidth) {
      setContainerWidth(nextWidth);
    }
  };

  const canPaint = editable && Boolean(maskUri) && Boolean(canvasSize);

  const brushGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(canPaint)
        .minDistance(0)
        .runOnJS(true)
        .onBegin((event) => {
          if (!canvasSize) return;
          const point: NormalizedPoint = {
            x: clamp01(event.x / canvasSize.width),
            y: clamp01(event.y / canvasSize.height),
          };
          setLoupePoint(point);
          setActiveStroke({
            id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            mode: brushMode,
            points: [point],
            sizeRatio: brushSize / canvasSize.width,
            hardness: brushHardness,
          });
        })
        .onUpdate((event) => {
          if (!canvasSize) return;
          const point: NormalizedPoint = {
            x: clamp01(event.x / canvasSize.width),
            y: clamp01(event.y / canvasSize.height),
          };
          setLoupePoint(point);
          setActiveStroke((current) => {
            if (!current) return current;
            const prev = current.points[current.points.length - 1];
            const dx = (point.x - prev.x) * canvasSize.width;
            const dy = (point.y - prev.y) * canvasSize.height;
            if (dx * dx + dy * dy < 4) {
              return current;
            }
            return {
              ...current,
              points: [...current.points, point],
            };
          });
        })
        .onFinalize(() => {
          setLoupePoint(null);
          setActiveStroke((current) => {
            if (current && current.points.length > 0) {
              pushStroke(current);
            }
            return null;
          });
        }),
    [canPaint, canvasSize, brushMode, brushSize, brushHardness, pushStroke]
  );

  const allStrokes = useMemo(
    () => (activeStroke ? [...maskStrokes, activeStroke] : maskStrokes),
    [maskStrokes, activeStroke]
  );

  const renderedStrokes = useMemo(() => {
    if (!canvasSize) return [];
    return allStrokes.map((stroke) => {
      const strokeWidth = Math.max(2, stroke.sizeRatio * canvasSize.width);
      return {
        stroke,
        strokeWidth,
        path: buildSkiaPathFromPoints(
          stroke.points,
          canvasSize.width,
          canvasSize.height
        ),
      };
    });
  }, [allStrokes, canvasSize]);

  const nameTagLayout = useMemo(() => {
    if (!activeNameTag || !canvasSize) return null;

    const stripHeight = Math.max(
      20,
      Math.round(canvasSize.height * NAME_TAG_HEIGHT_RATIO)
    );
    const stripY = canvasSize.height - stripHeight;
    const maxTextWidth = canvasSize.width * 0.9;
    const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });

    let fontSize = Math.max(9, Math.round(stripHeight * 0.42));
    let font = matchFont({ fontFamily, fontSize, fontWeight: 'bold' });
    let bounds = font.measureText(activeNameTag);

    while (bounds.width > maxTextWidth && fontSize > 7) {
      fontSize -= 1;
      font = matchFont({ fontFamily, fontSize, fontWeight: 'bold' });
      bounds = font.measureText(activeNameTag);
    }

    const textX = Math.max(4, (canvasSize.width - bounds.width) / 2);
    const textY = stripY + stripHeight / 2 + bounds.height * 0.35;

    return { stripY, stripHeight, font, textX, textY };
  }, [activeNameTag, canvasSize]);

  const renderCompositedScene = () => {
    if (!canvasSize) return null;

    return (
      <>
        <Rect
          x={0}
          y={0}
          width={canvasSize.width}
          height={canvasSize.height}
          color={backgroundColor}
        />

        {photoImage && maskImage ? (
          <Mask
            mode="alpha"
            mask={
              <Group layer>
                <SkiaImage
                  image={maskImage}
                  x={0}
                  y={0}
                  width={canvasSize.width}
                  height={canvasSize.height}
                  fit="cover"
                >
                  {edgeFeathering ? <Blur blur={PREVIEW_FEATHER_BLUR} /> : null}
                </SkiaImage>

                {renderedStrokes.map(({ stroke, strokeWidth, path }) => {
                  const isErase = stroke.mode === 'erase';
                  return (
                    <Path
                      key={stroke.id}
                      path={path}
                      style="stroke"
                      strokeWidth={strokeWidth}
                      strokeCap="round"
                      strokeJoin="round"
                      blendMode={isErase ? 'clear' : 'srcOver'}
                      color={isErase ? '#000000' : '#FFFFFF'}
                    >
                      {stroke.hardness === 'soft' ? (
                        <BlurMask
                          blur={Math.max(1.5, strokeWidth * 0.22)}
                          style="normal"
                        />
                      ) : null}
                    </Path>
                  );
                })}
              </Group>
            }
          >
            <SkiaImage
              image={photoImage}
              x={0}
              y={0}
              width={canvasSize.width}
              height={canvasSize.height}
              fit="cover"
            >
              {hasColorFilter ? <ColorMatrix matrix={colorMatrix} /> : null}
            </SkiaImage>
          </Mask>
        ) : photoImage ? (
            <SkiaImage
            image={photoImage}
            x={0}
            y={0}
            width={canvasSize.width}
            height={canvasSize.height}
            fit="cover"
          >
            {hasColorFilter ? <ColorMatrix matrix={colorMatrix} /> : null}
          </SkiaImage>
        ) : null}

        {nameTagLayout && activeNameTag ? (
          <>
            <Rect
              x={0}
              y={nameTagLayout.stripY}
              width={canvasSize.width}
              height={nameTagLayout.stripHeight}
              color="#FFFFFF"
            />
            <Rect
              x={0}
              y={nameTagLayout.stripY}
              width={canvasSize.width}
              height={1}
              color="#CBD5E1"
            />
            <SkiaText
              x={nameTagLayout.textX}
              y={nameTagLayout.textY}
              text={activeNameTag}
              font={nameTagLayout.font}
              color="#000000"
            />
          </>
        ) : null}
      </>
    );
  };

  const showLoupe = Boolean(loupePoint && canvasSize && photoImage && maskImage);
  const loupeOnLeft = loupePoint ? loupePoint.x >= 0.5 : false;
  const loupeTouchX =
    loupePoint && canvasSize ? loupePoint.x * canvasSize.width : 0;
  const loupeTouchY =
    loupePoint && canvasSize ? loupePoint.y * canvasSize.height : 0;
  const loupeBrushRadius = Math.min(
    LOUPE_SIZE * 0.42,
    Math.max(4, (brushSize * LOUPE_ZOOM) / 2)
  );

  return (
    <View style={[styles.wrapper, style]} onLayout={handleLayout}>
      {canvasSize ? (
        <GestureDetector gesture={brushGesture}>
          <View
            style={[
              styles.frame,
              { width: canvasSize.width, height: canvasSize.height },
            ]}
          >
            <Canvas style={{ width: canvasSize.width, height: canvasSize.height }}>
              {renderCompositedScene()}
            </Canvas>

            {showLoupe ? (
              <View
                pointerEvents="none"
                style={[
                  styles.loupeContainer,
                  loupeOnLeft ? styles.loupeLeft : styles.loupeRight,
                ]}
              >
                <Canvas style={{ width: LOUPE_SIZE, height: LOUPE_SIZE }}>
                  <Rect
                    x={0}
                    y={0}
                    width={LOUPE_SIZE}
                    height={LOUPE_SIZE}
                    color={backgroundColor}
                  />
                  <Group
                    transform={[
                      { translateX: LOUPE_SIZE / 2 - loupeTouchX * LOUPE_ZOOM },
                      { translateY: LOUPE_SIZE / 2 - loupeTouchY * LOUPE_ZOOM },
                      { scale: LOUPE_ZOOM },
                    ]}
                  >
                    {renderCompositedScene()}
                  </Group>
                  <Circle
                    cx={LOUPE_SIZE / 2}
                    cy={LOUPE_SIZE / 2}
                    r={loupeBrushRadius}
                    style="stroke"
                    strokeWidth={1.75}
                    color={brushMode === 'erase' ? '#EF4444' : '#22C55E'}
                  />
                  <Circle
                    cx={LOUPE_SIZE / 2}
                    cy={LOUPE_SIZE / 2}
                    r={2}
                    color={brushMode === 'erase' ? '#EF4444' : '#22C55E'}
                  />
                </Canvas>
              </View>
            ) : null}
          </View>
        </GestureDetector>
      ) : null}
    </View>
  );
}

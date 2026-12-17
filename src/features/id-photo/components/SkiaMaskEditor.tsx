import { useMemo, useState } from 'react';
import {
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
  Group,
  Image as SkiaImage,
  Mask,
  Path,
  Rect,
  Skia,
  useImage,
} from '@shopify/react-native-skia';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { COLORS, RADIUS } from '@/shared/theme';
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

  const brushMode = useIdPhotoStore((state) => state.brushMode);
  const brushSize = useIdPhotoStore((state) => state.brushSize);
  const brushHardness = useIdPhotoStore((state) => state.brushHardness);
  const maskStrokes = useIdPhotoStore((state) => state.maskStrokes);
  const pushStroke = useIdPhotoStore((state) => state.pushStroke);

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
                        {edgeFeathering ? (
                          <Blur blur={PREVIEW_FEATHER_BLUR} />
                        ) : null}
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
                  />
                </Mask>
              ) : photoImage ? (
                <SkiaImage
                  image={photoImage}
                  x={0}
                  y={0}
                  width={canvasSize.width}
                  height={canvasSize.height}
                  fit="cover"
                />
              ) : null}
            </Canvas>
          </View>
        </GestureDetector>
      ) : null}
    </View>
  );
}

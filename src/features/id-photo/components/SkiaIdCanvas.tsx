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
  Canvas,
  Image as SkiaImage,
  Mask,
  Rect,
  useImage,
} from '@shopify/react-native-skia';
import { COLORS, RADIUS } from '@/shared/theme';

export interface SkiaIdCanvasProps {
  photoUri: string;
  maskUri?: string | null;
  backgroundColor?: string;
  edgeFeathering?: boolean;
  aspectRatio: number;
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

/**
 * Non-destructively composites a cropped ID photo, its on-device alpha mask,
 * and a solid background color using @shopify/react-native-skia.
 */
export function SkiaIdCanvas({
  photoUri,
  maskUri = null,
  backgroundColor = '#FFFFFF',
  edgeFeathering = true,
  aspectRatio,
  maxWidth = DEFAULT_MAX_WIDTH,
  style,
}: SkiaIdCanvasProps) {
  const [containerWidth, setContainerWidth] = useState(0);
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

  return (
    <View style={[styles.wrapper, style]} onLayout={handleLayout}>
      {canvasSize ? (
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
      ) : null}
    </View>
  );
}

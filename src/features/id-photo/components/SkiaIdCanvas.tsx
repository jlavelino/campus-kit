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
  Canvas,
  Image as SkiaImage,
  Mask,
  matchFont,
  Rect,
  Text as SkiaText,
  useImage,
} from '@shopify/react-native-skia';
import { COLORS, RADIUS } from '@/shared/theme';

export interface SkiaIdCanvasProps {
  photoUri: string;
  maskUri?: string | null;
  backgroundColor?: string;
  edgeFeathering?: boolean;
  nameTagText?: string | null;
  aspectRatio: number;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
}

const DEFAULT_MAX_WIDTH = 280;
const PREVIEW_FEATHER_BLUR = 1.2;
const NAME_TAG_HEIGHT_RATIO = 0.13;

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
  nameTagText = null,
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

  const formattedNameTag = nameTagText?.trim().toUpperCase() || null;

  const nameTagLayout = useMemo(() => {
    if (!formattedNameTag || !canvasSize) return null;

    const stripHeight = Math.max(20, Math.round(canvasSize.height * NAME_TAG_HEIGHT_RATIO));
    const stripY = canvasSize.height - stripHeight;
    const maxTextWidth = canvasSize.width * 0.9;
    const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });

    let fontSize = Math.max(9, Math.round(stripHeight * 0.42));
    let font = matchFont({ fontFamily, fontSize, fontWeight: 'bold' });
    let bounds = font.measureText(formattedNameTag);

    while (bounds.width > maxTextWidth && fontSize > 7) {
      fontSize -= 1;
      font = matchFont({ fontFamily, fontSize, fontWeight: 'bold' });
      bounds = font.measureText(formattedNameTag);
    }

    const textX = Math.max(4, (canvasSize.width - bounds.width) / 2);
    const textY = stripY + stripHeight / 2 + bounds.height * 0.35;

    return { stripY, stripHeight, font, textX, textY };
  }, [formattedNameTag, canvasSize]);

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

            {nameTagLayout && formattedNameTag ? (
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
                  text={formattedNameTag}
                  font={nameTagLayout.font}
                  color="#000000"
                />
              </>
            ) : null}
          </Canvas>
        </View>
      ) : null}
    </View>
  );
}

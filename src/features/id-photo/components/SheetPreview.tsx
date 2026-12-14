import { useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  Canvas,
  Group,
  Image as SkiaImage,
  Line,
  Rect,
  useImage,
  vec,
} from '@shopify/react-native-skia';
import { COLORS, RADIUS } from '@/shared/theme';
import { PAPER_SHEETS } from '../constants/presets';
import type { SheetTemplate } from '../constants/sheetTemplates';
import {
  CUT_LINE_COLOR,
  CUT_LINE_STROKE_PX,
  generateCutLines,
} from '../services/cutLines';

export interface SheetPreviewProps {
  photoUri: string;
  template: SheetTemplate;
  showCutLines?: boolean;
  maxHeight?: number;
  style?: StyleProp<ViewStyle>;
}

const DEFAULT_MAX_HEIGHT = 360;

export function SheetPreview({
  photoUri,
  template,
  showCutLines = true,
  maxHeight = DEFAULT_MAX_HEIGHT,
  style,
}: SheetPreviewProps) {
  const [containerWidth, setContainerWidth] = useState(0);
  const skImage = useImage(photoUri);

  const sheet = PAPER_SHEETS[template.paperSheet];
  const aspectRatio = sheet.widthPx / sheet.heightPx;

  const cutLines = useMemo(
    () => (showCutLines ? generateCutLines(template) : []),
    [template, showCutLines]
  );

  const previewSize = useMemo(() => {
    if (containerWidth <= 0) {
      return null;
    }

    let width = containerWidth;
    let height = width / aspectRatio;

    if (height > maxHeight) {
      height = maxHeight;
      width = height * aspectRatio;
    }

    return {
      width: Math.round(width),
      height: Math.round(height),
      scale: width / sheet.widthPx,
    };
  }, [containerWidth, aspectRatio, maxHeight, sheet.widthPx]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && nextWidth !== containerWidth) {
      setContainerWidth(nextWidth);
    }
  };

  return (
    <View style={[styles.wrapper, style]} onLayout={handleLayout}>
      {previewSize ? (
        <View
          style={[
            styles.paperFrame,
            { width: previewSize.width, height: previewSize.height },
          ]}
        >
          <Canvas
            style={{ width: previewSize.width, height: previewSize.height }}
          >
            <Rect
              x={0}
              y={0}
              width={previewSize.width}
              height={previewSize.height}
              color="#FFFFFF"
            />

            {template.slots.map((slot) => {
              const sx = slot.x * previewSize.scale;
              const sy = slot.y * previewSize.scale;
              const sw = slot.width * previewSize.scale;
              const sh = slot.height * previewSize.scale;

              if (!skImage) {
                return (
                  <Rect
                    key={slot.id}
                    x={sx}
                    y={sy}
                    width={sw}
                    height={sh}
                    color={COLORS.surfaceMuted}
                  />
                );
              }

              if (slot.rotated) {
                const center = vec(sx + sw / 2, sy + sh / 2);
                const drawX = sx + (sw - sh) / 2;
                const drawY = sy + (sh - sw) / 2;

                return (
                  <Group
                    key={slot.id}
                    origin={center}
                    transform={[{ rotate: Math.PI / 2 }]}
                  >
                    <SkiaImage
                      image={skImage}
                      x={drawX}
                      y={drawY}
                      width={sh}
                      height={sw}
                      fit="cover"
                    />
                  </Group>
                );
              }

              return (
                <SkiaImage
                  key={slot.id}
                  image={skImage}
                  x={sx}
                  y={sy}
                  width={sw}
                  height={sh}
                  fit="cover"
                />
              );
            })}

            {cutLines.map((line) => (
              <Line
                key={line.id}
                p1={vec(
                  line.x1 * previewSize.scale,
                  line.y1 * previewSize.scale
                )}
                p2={vec(
                  line.x2 * previewSize.scale,
                  line.y2 * previewSize.scale
                )}
                color={CUT_LINE_COLOR}
                strokeWidth={Math.max(1, CUT_LINE_STROKE_PX * previewSize.scale)}
              />
            ))}
          </Canvas>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paperFrame: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
});

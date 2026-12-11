import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { Button, Card, ScreenHeader } from '@/shared/components';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { CustomSizeModal } from '@/features/id-photo/components/CustomSizeModal';
import { PresetSelector } from '@/features/id-photo/components/PresetSelector';
import { getActiveIdPreset } from '@/features/id-photo/constants/presets';
import { useIdPhotoStore } from '@/features/id-photo/store/useIdPhotoStore';

interface Size {
  width: number;
  height: number;
}

const STAGE_PADDING = 24;
const MIN_SCALE = 1;
const MAX_SCALE = 4;

function computeCropFrame(stage: Size, aspectRatio: number) {
  const maxWidth = Math.max(1, stage.width - STAGE_PADDING * 2);
  const maxHeight = Math.max(1, stage.height - STAGE_PADDING * 2);

  let width = maxWidth;
  let height = width / aspectRatio;

  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }

  return {
    width,
    height,
    left: (stage.width - width) / 2,
    top: (stage.height - height) / 2,
  };
}

function computeCoverImageSize(
  cropFrame: Size,
  sourceDimensions: Size | null
): Size {
  if (!sourceDimensions || sourceDimensions.width <= 0 || sourceDimensions.height <= 0) {
    return cropFrame;
  }

  const imageRatio = sourceDimensions.width / sourceDimensions.height;
  const frameRatio = cropFrame.width / cropFrame.height;

  if (imageRatio > frameRatio) {
    return {
      width: cropFrame.height * imageRatio,
      height: cropFrame.height,
    };
  }

  return {
    width: cropFrame.width,
    height: cropFrame.width / imageRatio,
  };
}

export default function IdPhotoCropScreen() {
  const router = useRouter();
  const sourceUri = useIdPhotoStore((state) => state.sourceUri);
  const sourceDimensions = useIdPhotoStore((state) => state.sourceDimensions);
  const presetKey = useIdPhotoStore((state) => state.preset);
  const customDimensions = useIdPhotoStore((state) => state.customDimensions);

  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [stageSize, setStageSize] = useState<Size>({ width: 0, height: 0 });

  const activePreset = getActiveIdPreset(presetKey, customDimensions);
  const aspectRatio = activePreset.widthInches / activePreset.heightInches;

  const cropFrame = useMemo(() => {
    if (stageSize.width <= 0 || stageSize.height <= 0) {
      return null;
    }
    return computeCropFrame(stageSize, aspectRatio);
  }, [stageSize, aspectRatio]);

  const baseImageSize = useMemo(() => {
    if (!cropFrame) return null;
    return computeCoverImageSize(cropFrame, sourceDimensions);
  }, [cropFrame, sourceDimensions]);

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);
  const scale = useSharedValue(MIN_SCALE);
  const savedScale = useSharedValue(MIN_SCALE);
  const baseWidth = useSharedValue(0);
  const baseHeight = useSharedValue(0);
  const frameWidth = useSharedValue(0);
  const frameHeight = useSharedValue(0);

  useEffect(() => {
    if (!cropFrame || !baseImageSize) {
      baseWidth.value = 0;
      baseHeight.value = 0;
      frameWidth.value = 0;
      frameHeight.value = 0;
      return;
    }

    baseWidth.value = baseImageSize.width;
    baseHeight.value = baseImageSize.height;
    frameWidth.value = cropFrame.width;
    frameHeight.value = cropFrame.height;

    translateX.value = 0;
    translateY.value = 0;
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
    scale.value = MIN_SCALE;
    savedScale.value = MIN_SCALE;
  }, [
    cropFrame,
    baseImageSize,
    baseWidth,
    baseHeight,
    frameWidth,
    frameHeight,
    translateX,
    translateY,
    savedTranslateX,
    savedTranslateY,
    scale,
    savedScale,
  ]);

  const composedGesture = useMemo(() => {
    const panGesture = Gesture.Pan()
      .onUpdate((event) => {
        const currentMaxX = Math.max(
          0,
          (baseWidth.value * scale.value - frameWidth.value) / 2
        );
        const currentMaxY = Math.max(
          0,
          (baseHeight.value * scale.value - frameHeight.value) / 2
        );

        const nextX = savedTranslateX.value + event.translationX;
        const nextY = savedTranslateY.value + event.translationY;

        translateX.value = Math.max(-currentMaxX, Math.min(currentMaxX, nextX));
        translateY.value = Math.max(-currentMaxY, Math.min(currentMaxY, nextY));
      })
      .onEnd(() => {
        savedTranslateX.value = translateX.value;
        savedTranslateY.value = translateY.value;
      });

    const pinchGesture = Gesture.Pinch()
      .onUpdate((event) => {
        const nextScale = Math.max(
          MIN_SCALE,
          Math.min(MAX_SCALE, savedScale.value * event.scale)
        );
        scale.value = nextScale;

        const currentMaxX = Math.max(
          0,
          (baseWidth.value * nextScale - frameWidth.value) / 2
        );
        const currentMaxY = Math.max(
          0,
          (baseHeight.value * nextScale - frameHeight.value) / 2
        );

        translateX.value = Math.max(
          -currentMaxX,
          Math.min(currentMaxX, translateX.value)
        );
        translateY.value = Math.max(
          -currentMaxY,
          Math.min(currentMaxY, translateY.value)
        );
      })
      .onEnd(() => {
        savedScale.value = scale.value;
        savedTranslateX.value = translateX.value;
        savedTranslateY.value = translateY.value;
      });

    return Gesture.Simultaneous(panGesture, pinchGesture);
  }, [
    baseWidth,
    baseHeight,
    frameWidth,
    frameHeight,
    scale,
    savedScale,
    translateX,
    translateY,
    savedTranslateX,
    savedTranslateY,
  ]);

  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const handleStageLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width !== stageSize.width || height !== stageSize.height) {
      setStageSize({ width, height });
    }
  };

  if (!sourceUri) {
    return (
      <SafeAreaView style={styles.emptySafeArea} edges={['bottom']}>
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No Photo Selected</Text>
          <Text style={styles.emptyText}>
            Please select a photo from your gallery or take one with the camera first.
          </Text>
          <Button
            label="Select a Photo"
            onPress={() => router.back()}
            fullWidth
          />
        </Card>
      </SafeAreaView>
    );
  }

  const handleApplyCrop = () => {
    Alert.alert(
      'Crop Extraction',
      `Target format: ${activePreset.physicalLabel} (${activePreset.widthPx}×${activePreset.heightPx} px). Interactive crop extraction will be wired in Step 2.10.`
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <View style={styles.container}>
        <ScreenHeader
          badge="Step 2 of 4"
          title="Crop & Format"
          subtitle={`${activePreset.physicalLabel} • ${activePreset.widthPx}×${activePreset.heightPx} px @ 300 DPI`}
          style={styles.header}
        />

        <GestureDetector gesture={composedGesture}>
          <View style={styles.stage} onLayout={handleStageLayout}>
            {baseImageSize ? (
              <Animated.View style={animatedImageStyle}>
                <Image
                  source={{ uri: sourceUri }}
                  style={{
                    width: baseImageSize.width,
                    height: baseImageSize.height,
                  }}
                  contentFit="cover"
                />
              </Animated.View>
            ) : null}

          {cropFrame ? (
            <View style={styles.maskOverlay} pointerEvents="none">
              <View style={[styles.scrim, { top: 0, left: 0, right: 0, height: cropFrame.top }]} />
              <View
                style={[
                  styles.scrim,
                  {
                    top: cropFrame.top + cropFrame.height,
                    left: 0,
                    right: 0,
                    bottom: 0,
                  },
                ]}
              />
              <View
                style={[
                  styles.scrim,
                  {
                    top: cropFrame.top,
                    left: 0,
                    width: cropFrame.left,
                    height: cropFrame.height,
                  },
                ]}
              />
              <View
                style={[
                  styles.scrim,
                  {
                    top: cropFrame.top,
                    left: cropFrame.left + cropFrame.width,
                    right: 0,
                    height: cropFrame.height,
                  },
                ]}
              />

              <View
                style={[
                  styles.cropFrameBorder,
                  {
                    top: cropFrame.top,
                    left: cropFrame.left,
                    width: cropFrame.width,
                    height: cropFrame.height,
                  },
                ]}
              >
                <View style={[styles.corner, styles.cornerTopLeft]} />
                <View style={[styles.corner, styles.cornerTopRight]} />
                <View style={[styles.corner, styles.cornerBottomLeft]} />
                <View style={[styles.corner, styles.cornerBottomRight]} />
              </View>
            </View>
          ) : null}

            <View style={styles.specBadge} pointerEvents="none">
              <Text style={styles.specBadgeText}>
                {activePreset.label} ({activePreset.widthPx}×{activePreset.heightPx})
              </Text>
            </View>
          </View>
        </GestureDetector>

        <View style={styles.bottomPanel}>
          <PresetSelector
            onPressCustom={() => setCustomModalVisible(true)}
            style={styles.presetSelector}
          />
          <Button
            label="Apply Crop"
            onPress={handleApplyCrop}
            fullWidth
          />
        </View>
      </View>

      <CustomSizeModal
        visible={customModalVisible}
        onClose={() => setCustomModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const CORNER_SIZE = 18;
const CORNER_THICKNESS = 3;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  header: {
    marginBottom: SPACING.md,
  },
  stage: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  maskOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  scrim: {
    position: 'absolute',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  cropFrameBorder: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: COLORS.white,
  },
  cornerTopLeft: {
    top: -1,
    left: -1,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
  },
  cornerTopRight: {
    top: -1,
    right: -1,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
  },
  cornerBottomLeft: {
    bottom: -1,
    left: -1,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
  },
  cornerBottomRight: {
    bottom: -1,
    right: -1,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
  },
  specBadge: {
    position: 'absolute',
    bottom: SPACING.sm,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  specBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  bottomPanel: {
    gap: SPACING.md,
  },
  presetSelector: {
    marginBottom: SPACING.xs,
  },
  emptySafeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  emptyCard: {
    gap: SPACING.md,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
});

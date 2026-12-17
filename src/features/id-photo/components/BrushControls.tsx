import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import {
  useIdPhotoStore,
  type BrushHardness,
  type BrushMode,
} from '../store/useIdPhotoStore';

export interface BrushControlsProps {
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const BRUSH_SIZE_PRESETS = [12, 20, 32, 48] as const;
const BRUSH_STEP = 4;

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  disabledContainer: {
    opacity: 0.55,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  hint: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.md,
    padding: 4,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  segmentButtonActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  segmentLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  sizeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  sizeValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  sizeControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  stepButton: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  presetDotsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  presetDotButton: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  presetDotButtonActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  presetDot: {
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.text,
  },
  presetDotActive: {
    backgroundColor: COLORS.primary,
  },
});

export function BrushControls({ disabled = false, style }: BrushControlsProps) {
  const brushMode = useIdPhotoStore((state) => state.brushMode);
  const brushSize = useIdPhotoStore((state) => state.brushSize);
  const brushHardness = useIdPhotoStore((state) => state.brushHardness);
  const setBrushMode = useIdPhotoStore((state) => state.setBrushMode);
  const setBrushSize = useIdPhotoStore((state) => state.setBrushSize);
  const setBrushHardness = useIdPhotoStore((state) => state.setBrushHardness);

  return (
    <View
      style={[styles.container, disabled && styles.disabledContainer, style]}
      pointerEvents={disabled ? 'none' : 'auto'}
    >
      <View style={styles.headerRow}>
        <Text style={styles.title}>Manual Touch-Up Brush</Text>
        <Text style={styles.hint}>
          {disabled ? 'Remove background first' : 'Paint directly on photo'}
        </Text>
      </View>

      <View style={styles.segmentRow}>
        {(['erase', 'restore'] as BrushMode[]).map((mode) => {
          const active = brushMode === mode;
          return (
            <Pressable
              key={mode}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled }}
              onPress={() => setBrushMode(mode)}
              style={[styles.segmentButton, active && styles.segmentButtonActive]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  active && styles.segmentLabelActive,
                ]}
              >
                {mode === 'erase' ? 'Erase Background' : 'Restore Subject'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View>
        <View style={styles.sizeHeaderRow}>
          <Text style={styles.subLabel}>Brush Size</Text>
          <Text style={styles.sizeValue}>{brushSize} px</Text>
        </View>

        <View style={styles.sizeControlsRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Decrease brush size"
            onPress={() => setBrushSize(brushSize - BRUSH_STEP)}
            style={styles.stepButton}
          >
            <Text style={styles.stepButtonText}>−</Text>
          </Pressable>

          <View style={styles.presetDotsRow}>
            {BRUSH_SIZE_PRESETS.map((size) => {
              const active = brushSize === size;
              const visualDot = Math.round(8 + (size / 48) * 18);
              return (
                <Pressable
                  key={size}
                  accessibilityRole="button"
                  accessibilityLabel={`Brush size ${size} pixels`}
                  accessibilityState={{ selected: active }}
                  onPress={() => setBrushSize(size)}
                  style={[
                    styles.presetDotButton,
                    active && styles.presetDotButtonActive,
                  ]}
                >
                  <View
                    style={[
                      styles.presetDot,
                      active && styles.presetDotActive,
                      { width: visualDot, height: visualDot },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Increase brush size"
            onPress={() => setBrushSize(brushSize + BRUSH_STEP)}
            style={styles.stepButton}
          >
            <Text style={styles.stepButtonText}>+</Text>
          </Pressable>
        </View>
      </View>

      <View>
        <View style={styles.sizeHeaderRow}>
          <Text style={styles.subLabel}>Edge Softness</Text>
        </View>
        <View style={styles.segmentRow}>
          {(['soft', 'hard'] as BrushHardness[]).map((hardness) => {
            const active = brushHardness === hardness;
            return (
              <Pressable
                key={hardness}
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled }}
                onPress={() => setBrushHardness(hardness)}
                style={[
                  styles.segmentButton,
                  active && styles.segmentButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    active && styles.segmentLabelActive,
                  ]}
                >
                  {hardness === 'soft' ? 'Soft Brush' : 'Hard Brush'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import {
  ADJUSTMENT_MAX,
  ADJUSTMENT_MIN,
  clampAdjustment,
  isDefaultAdjustments,
  type PhotoAdjustments,
} from '../services/colorFilters';
import { useIdPhotoStore } from '../store/useIdPhotoStore';

export interface PhotoPolishControlsProps {
  style?: StyleProp<ViewStyle>;
}

interface SliderConfig {
  key: keyof PhotoAdjustments;
  label: string;
  lowLabel: string;
  highLabel: string;
}

const SLIDER_CONFIGS: SliderConfig[] = [
  { key: 'brightness', label: 'Brightness', lowLabel: 'Darker', highLabel: 'Brighter' },
  { key: 'contrast', label: 'Contrast', lowLabel: 'Softer', highLabel: 'Crisper' },
  { key: 'warmth', label: 'Warmth', lowLabel: 'Cooler', highLabel: 'Warmer' },
];

const STEP = 5;

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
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
  resetText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  resetDisabled: {
    color: COLORS.textMuted,
    opacity: 0.5,
  },
  sliderBlock: {
    gap: 6,
  },
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sliderLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  sliderValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    minWidth: 32,
    textAlign: 'right',
  },
  sliderValueNeutral: {
    color: COLORS.textMuted,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  stepButton: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  trackTouchArea: {
    flex: 1,
    height: 30,
    justifyContent: 'center',
  },
  trackBg: {
    height: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  centerTick: {
    position: 'absolute',
    left: '50%',
    width: 2,
    height: 12,
    marginLeft: -1,
    backgroundColor: COLORS.border,
    borderRadius: 1,
  },
  activeFill: {
    position: 'absolute',
    height: 6,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
  },
  thumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    marginLeft: -9,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
    elevation: 2,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 38,
  },
  rangeText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
});

interface AdjustmentRowProps {
  config: SliderConfig;
  value: number;
  onChange: (next: number) => void;
}

function AdjustmentRow({ config, value, onChange }: AdjustmentRowProps) {
  const [trackWidth, setTrackWidth] = useState(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && nextWidth !== trackWidth) {
      setTrackWidth(nextWidth);
    }
  };

  const valueFromX = (x: number) => {
    if (trackWidth <= 0) return value;
    const ratio = Math.max(0, Math.min(1, x / trackWidth));
    const raw = ADJUSTMENT_MIN + ratio * (ADJUSTMENT_MAX - ADJUSTMENT_MIN);
    return clampAdjustment(raw);
  };

  const panGesture = Gesture.Pan()
    .minDistance(0)
    .runOnJS(true)
    .onBegin((event) => {
      onChange(valueFromX(event.x));
    })
    .onUpdate((event) => {
      onChange(valueFromX(event.x));
    });

  const percent =
    ((value - ADJUSTMENT_MIN) / (ADJUSTMENT_MAX - ADJUSTMENT_MIN)) * 100;
  const fillLeft = Math.min(50, percent);
  const fillWidth = Math.abs(percent - 50);

  const formattedValue = value > 0 ? `+${value}` : String(value);

  return (
    <View style={styles.sliderBlock}>
      <View style={styles.sliderHeader}>
        <Text style={styles.sliderLabel}>{config.label}</Text>
        <Text
          style={[
            styles.sliderValue,
            value === 0 && styles.sliderValueNeutral,
          ]}
        >
          {formattedValue}
        </Text>
      </View>

      <View style={styles.trackRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${config.label}`}
          onPress={() => onChange(clampAdjustment(value - STEP))}
          style={styles.stepButton}
        >
          <Text style={styles.stepButtonText}>−</Text>
        </Pressable>

        <GestureDetector gesture={panGesture}>
          <View style={styles.trackTouchArea} onLayout={handleLayout}>
            <View style={styles.trackBg}>
              <View
                style={[
                  styles.activeFill,
                  { left: `${fillLeft}%`, width: `${fillWidth}%` },
                ]}
              />
            </View>
            <View style={styles.centerTick} pointerEvents="none" />
            <View
              style={[styles.thumb, { left: `${percent}%` }]}
              pointerEvents="none"
            />
          </View>
        </GestureDetector>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${config.label}`}
          onPress={() => onChange(clampAdjustment(value + STEP))}
          style={styles.stepButton}
        >
          <Text style={styles.stepButtonText}>+</Text>
        </Pressable>
      </View>

      <View style={styles.rangeLabels}>
        <Text style={styles.rangeText}>{config.lowLabel}</Text>
        <Text style={styles.rangeText}>{config.highLabel}</Text>
      </View>
    </View>
  );
}

export function PhotoPolishControls({ style }: PhotoPolishControlsProps) {
  const adjustments = useIdPhotoStore((state) => state.adjustments);
  const setAdjustment = useIdPhotoStore((state) => state.setAdjustment);
  const resetAdjustments = useIdPhotoStore((state) => state.resetAdjustments);

  const isDefault = isDefaultAdjustments(adjustments);

  return (
    <View style={[styles.container, style]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Lighting & Polish</Text>
        <Pressable
          accessibilityRole="button"
          disabled={isDefault}
          onPress={resetAdjustments}
        >
          <Text style={[styles.resetText, isDefault && styles.resetDisabled]}>
            Reset
          </Text>
        </Pressable>
      </View>

      {SLIDER_CONFIGS.map((config) => (
        <AdjustmentRow
          key={config.key}
          config={config}
          value={adjustments[config.key]}
          onChange={(next) => setAdjustment(config.key, next)}
        />
      ))}
    </View>
  );
}

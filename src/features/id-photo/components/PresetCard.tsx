import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import type { IdPreset } from '../constants/presets';

export interface PresetCardProps {
  preset: IdPreset;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

const PREVIEW_MAX_SIZE = 28;

function getPreviewDimensions(widthInches: number, heightInches: number) {
  const ratio = widthInches / heightInches;
  if (ratio >= 1) {
    return {
      width: PREVIEW_MAX_SIZE,
      height: Math.max(12, Math.round(PREVIEW_MAX_SIZE / ratio)),
    };
  }
  return {
    width: Math.max(12, Math.round(PREVIEW_MAX_SIZE * ratio)),
    height: PREVIEW_MAX_SIZE,
  };
}

export function PresetCard({
  preset,
  selected,
  onPress,
  style,
}: PresetCardProps) {
  const previewSize = getPreviewDimensions(
    preset.widthInches,
    preset.heightInches
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        selected && styles.cardSelected,
        pressed && styles.cardPressed,
        style,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.previewSlot}>
          <View
            style={[
              styles.ratioBox,
              previewSize,
              selected && styles.ratioBoxSelected,
            ]}
          />
        </View>
        {selected ? <View style={styles.selectedDot} /> : null}
      </View>

      <Text
        style={[styles.label, selected && styles.labelSelected]}
        numberOfLines={1}
      >
        {preset.label}
      </Text>
      <Text style={styles.physical} numberOfLines={1}>
        {preset.physicalLabel}
      </Text>
      <Text style={[styles.pixels, selected && styles.pixelsSelected]}>
        {preset.widthPx}×{preset.heightPx} px
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minWidth: 132,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  cardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  previewSlot: {
    width: PREVIEW_MAX_SIZE,
    height: PREVIEW_MAX_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratioBox: {
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
    backgroundColor: COLORS.surfaceMuted,
  },
  ratioBoxSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  selectedDot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  labelSelected: {
    color: COLORS.primaryDark,
  },
  physical: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  pixels: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  pixelsSelected: {
    color: COLORS.primary,
  },
});

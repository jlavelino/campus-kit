import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { useIdPhotoStore } from '../store/useIdPhotoStore';

export interface BackgroundSwatch {
  id: string;
  label: string;
  hex: string;
}

export const BACKGROUND_SWATCHES: BackgroundSwatch[] = [
  { id: 'white', label: 'White', hex: '#FFFFFF' },
  { id: 'royal-blue', label: 'Royal Blue', hex: '#1D4ED8' },
  { id: 'sky-blue', label: 'Sky Blue', hex: '#93C5FD' },
  { id: 'red', label: 'Red', hex: '#DC2626' },
  { id: 'studio-gray', label: 'Gray', hex: '#E2E8F0' },
];

export interface BackgroundColorPickerProps {
  style?: StyleProp<ViewStyle>;
}

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

function normalizeHexInput(raw: string): string {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return '';
  return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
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
  activeHex: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  swatchButton: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    minWidth: 66,
    gap: 5,
  },
  swatchButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  swatchCircle: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.2)',
  },
  swatchLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.text,
  },
  swatchLabelSelected: {
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  customPreviewDot: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  customInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  applyButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  applyButtonDisabled: {
    opacity: 0.45,
  },
  applyButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.danger,
  },
});

export function BackgroundColorPicker({ style }: BackgroundColorPickerProps) {
  const backgroundColor = useIdPhotoStore((state) => state.backgroundColor);
  const setBackgroundColor = useIdPhotoStore(
    (state) => state.setBackgroundColor
  );

  const [customInput, setCustomInput] = useState(backgroundColor);

  const normalizedCustom = normalizeHexInput(customInput);
  const isCustomValid = HEX_COLOR_REGEX.test(normalizedCustom);

  const handleSelectSwatch = (hex: string) => {
    setBackgroundColor(hex);
    setCustomInput(hex);
  };

  const handleApplyCustom = () => {
    if (!isCustomValid) return;
    setBackgroundColor(normalizedCustom);
    setCustomInput(normalizedCustom);
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Background Color</Text>
        <Text style={styles.activeHex}>{backgroundColor.toUpperCase()}</Text>
      </View>

      <View style={styles.swatchRow}>
        {BACKGROUND_SWATCHES.map((swatch) => {
          const selected =
            backgroundColor.toUpperCase() === swatch.hex.toUpperCase();
          return (
            <Pressable
              key={swatch.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => handleSelectSwatch(swatch.hex)}
              style={[
                styles.swatchButton,
                selected && styles.swatchButtonSelected,
              ]}
            >
              <View
                style={[styles.swatchCircle, { backgroundColor: swatch.hex }]}
              />
              <Text
                style={[
                  styles.swatchLabel,
                  selected && styles.swatchLabelSelected,
                ]}
              >
                {swatch.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.customRow}>
        <View
          style={[
            styles.customPreviewDot,
            { backgroundColor: isCustomValid ? normalizedCustom : backgroundColor },
          ]}
        />
        <TextInput
          value={customInput}
          onChangeText={setCustomInput}
          placeholder="#FFFFFF"
          placeholderTextColor={COLORS.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          style={styles.customInput}
        />
        <Pressable
          accessibilityRole="button"
          disabled={!isCustomValid}
          onPress={handleApplyCustom}
          style={[
            styles.applyButton,
            !isCustomValid && styles.applyButtonDisabled,
          ]}
        >
          <Text style={styles.applyButtonText}>Apply</Text>
        </Pressable>
      </View>

      {customInput.trim().length > 0 && !isCustomValid ? (
        <Text style={styles.errorText}>
          Enter a 6-digit hex color (e.g., #FFFFFF or #1D4ED8).
        </Text>
      ) : null}
    </View>
  );
}

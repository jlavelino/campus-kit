import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from '@/shared/components';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import {
  dimensionsToPixels,
  formatPhysicalSize,
  MM_PER_INCH,
  PRINT_DPI,
  toInches,
  type DimensionUnit,
} from '../constants/presets';
import { useIdPhotoStore } from '../store/useIdPhotoStore';

export interface CustomSizeModalProps {
  visible: boolean;
  onClose: () => void;
}

const MIN_INCHES = 0.5;
const MAX_INCHES = 6;

function formatInputNumber(value: number, unit: DimensionUnit): string {
  const decimals = unit === 'mm' ? 1 : 2;
  return Number(value.toFixed(decimals)).toString();
}

export function CustomSizeModal({ visible, onClose }: CustomSizeModalProps) {
  const customDimensions = useIdPhotoStore((state) => state.customDimensions);
  const setCustomDimensions = useIdPhotoStore(
    (state) => state.setCustomDimensions
  );

  const [unit, setUnit] = useState<DimensionUnit>(customDimensions.unit);
  const [widthText, setWidthText] = useState(
    formatInputNumber(customDimensions.width, customDimensions.unit)
  );
  const [heightText, setHeightText] = useState(
    formatInputNumber(customDimensions.height, customDimensions.unit)
  );

  useEffect(() => {
    if (visible) {
      setUnit(customDimensions.unit);
      setWidthText(
        formatInputNumber(customDimensions.width, customDimensions.unit)
      );
      setHeightText(
        formatInputNumber(customDimensions.height, customDimensions.unit)
      );
    }
  }, [visible, customDimensions]);

  const parsedWidth = Number.parseFloat(widthText);
  const parsedHeight = Number.parseFloat(heightText);

  const isWidthNumber = Number.isFinite(parsedWidth) && parsedWidth > 0;
  const isHeightNumber = Number.isFinite(parsedHeight) && parsedHeight > 0;

  const widthInches = isWidthNumber ? toInches(parsedWidth, unit) : 0;
  const heightInches = isHeightNumber ? toInches(parsedHeight, unit) : 0;

  const isInRange =
    widthInches >= MIN_INCHES &&
    widthInches <= MAX_INCHES &&
    heightInches >= MIN_INCHES &&
    heightInches <= MAX_INCHES;

  const isValid = isWidthNumber && isHeightNumber && isInRange;

  const validationError = !isWidthNumber || !isHeightNumber
    ? 'Enter valid positive numbers for width and height.'
    : !isInRange
      ? unit === 'in'
        ? `Keep dimensions between ${MIN_INCHES} and ${MAX_INCHES} in.`
        : `Keep dimensions between ${Math.round(MIN_INCHES * MM_PER_INCH)} and ${Math.round(MAX_INCHES * MM_PER_INCH)} mm.`
      : null;

  const livePixels = isValid
    ? dimensionsToPixels(
        { width: parsedWidth, height: parsedHeight, unit },
        PRINT_DPI
      )
    : null;

  const handleUnitChange = (nextUnit: DimensionUnit) => {
    if (nextUnit === unit) return;

    if (isWidthNumber) {
      const convertedW =
        nextUnit === 'mm'
          ? parsedWidth * MM_PER_INCH
          : parsedWidth / MM_PER_INCH;
      setWidthText(formatInputNumber(convertedW, nextUnit));
    }

    if (isHeightNumber) {
      const convertedH =
        nextUnit === 'mm'
          ? parsedHeight * MM_PER_INCH
          : parsedHeight / MM_PER_INCH;
      setHeightText(formatInputNumber(convertedH, nextUnit));
    }

    setUnit(nextUnit);
  };

  const handleApply = () => {
    if (!isValid) return;

    setCustomDimensions({
      width: Number(parsedWidth.toFixed(2)),
      height: Number(parsedHeight.toFixed(2)),
      unit,
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={styles.backdropTap} onPress={onClose} />

        <View style={styles.sheet}>
          <Text style={styles.title}>Custom ID Size</Text>
          <Text style={styles.subtitle}>
            Enter exact physical dimensions. Export resolution is calculated at {PRINT_DPI} DPI.
          </Text>

          <View style={styles.unitRow}>
            {(['in', 'mm'] as const).map((option) => {
              const active = unit === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => handleUnitChange(option)}
                  style={[styles.unitButton, active && styles.unitButtonActive]}
                >
                  <Text
                    style={[
                      styles.unitButtonText,
                      active && styles.unitButtonTextActive,
                    ]}
                  >
                    {option === 'in' ? 'Inches (in)' : 'Millimeters (mm)'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.inputRow}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Width ({unit})</Text>
              <TextInput
                value={widthText}
                onChangeText={setWidthText}
                keyboardType="decimal-pad"
                placeholder={unit === 'in' ? '1.5' : '38'}
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
                returnKeyType="next"
              />
            </View>

            <Text style={styles.timesSymbol}>×</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Height ({unit})</Text>
              <TextInput
                value={heightText}
                onChangeText={setHeightText}
                keyboardType="decimal-pad"
                placeholder={unit === 'in' ? '1.5' : '38'}
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
                returnKeyType="done"
              />
            </View>
          </View>

          {validationError ? (
            <Text style={styles.errorText}>{validationError}</Text>
          ) : livePixels ? (
            <View style={styles.previewBox}>
              <Text style={styles.previewLabel}>300 DPI Output</Text>
              <Text style={styles.previewValue}>
                {livePixels.widthPx} × {livePixels.heightPx} px
              </Text>
              <Text style={styles.previewPhysical}>
                {formatPhysicalSize(parsedWidth, parsedHeight, unit)}
              </Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={onClose}
              style={styles.actionButton}
            />
            <Button
              label="Apply Size"
              onPress={handleApply}
              disabled={!isValid}
              style={styles.actionButton}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  backdropTap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 19,
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  unitRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.md,
    padding: 4,
    marginBottom: SPACING.md,
  },
  unitButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  unitButtonActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  unitButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  unitButtonTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  timesSymbol: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textMuted,
    paddingBottom: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.danger,
    marginBottom: SPACING.md,
  },
  previewBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  previewLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  previewPhysical: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
  },
});

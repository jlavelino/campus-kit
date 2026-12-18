import {
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { useIdPhotoStore } from '../store/useIdPhotoStore';

export interface NameTagControlsProps {
  style?: StyleProp<ViewStyle>;
}

const MAX_NAME_TAG_LENGTH = 40;

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  textCol: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  inputSection: {
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hintText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  counterText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  stripPreview: {
    marginTop: SPACING.xs,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingVertical: 7,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
  },
  stripPreviewText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: '#000000',
  },
});

export function NameTagControls({ style }: NameTagControlsProps) {
  const nameTagEnabled = useIdPhotoStore((state) => state.nameTagEnabled);
  const nameTagText = useIdPhotoStore((state) => state.nameTagText);
  const setNameTagEnabled = useIdPhotoStore((state) => state.setNameTagEnabled);
  const setNameTagText = useIdPhotoStore((state) => state.setNameTagText);

  const formattedPreview =
    nameTagText.trim().toUpperCase() || 'DELA CRUZ, JUAN A.';

  return (
    <View style={[styles.container, style]}>
      <View style={styles.headerRow}>
        <View style={styles.textCol}>
          <Text style={styles.title}>2×2 Name Tag Strip</Text>
          <Text style={styles.subtitle}>
            Optional white bottom band for PRC, NBI, and school forms
          </Text>
        </View>
        <Switch
          value={nameTagEnabled}
          onValueChange={setNameTagEnabled}
          trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
          thumbColor={nameTagEnabled ? COLORS.primary : COLORS.surface}
        />
      </View>

      {nameTagEnabled ? (
        <View style={styles.inputSection}>
          <TextInput
            value={nameTagText}
            onChangeText={setNameTagText}
            placeholder="DELA CRUZ, JUAN A."
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={MAX_NAME_TAG_LENGTH}
            style={styles.input}
          />
          <View style={styles.metaRow}>
            <Text style={styles.hintText}>
              Format: LAST NAME, FIRST NAME M.I.
            </Text>
            <Text style={styles.counterText}>
              {nameTagText.length}/{MAX_NAME_TAG_LENGTH}
            </Text>
          </View>

          <View style={styles.stripPreview}>
            <Text style={styles.stripPreviewText} numberOfLines={1}>
              {formattedPreview}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

import { ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS, SPACING } from '@/shared/theme';
import {
  buildCustomPreset,
  ID_PRESETS,
  type IdPreset,
  type IdPresetKey,
} from '../constants/presets';
import { useIdPhotoStore } from '../store/useIdPhotoStore';
import { PresetCard } from './PresetCard';

export interface PresetSelectorProps {
  onPressCustom?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function PresetSelector({ onPressCustom, style }: PresetSelectorProps) {
  const activePreset = useIdPhotoStore((state) => state.preset);
  const customDimensions = useIdPhotoStore((state) => state.customDimensions);
  const setPreset = useIdPhotoStore((state) => state.setPreset);

  const presets: IdPreset[] = [
    ID_PRESETS['2x2'],
    ID_PRESETS['1x1'],
    ID_PRESETS.passport,
    buildCustomPreset(customDimensions),
  ];

  const handleSelect = (key: IdPresetKey) => {
    setPreset(key);
    if (key === 'custom') {
      onPressCustom?.();
    }
  };

  return (
    <View style={style}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>ID Format</Text>
        <Text style={styles.dpiTag}>300 DPI</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      >
        {presets.map((item) => (
          <PresetCard
            key={item.key}
            preset={item}
            selected={activePreset === item.key}
            onPress={() => handleSelect(item.key)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  dpiTag: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  listContent: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
});

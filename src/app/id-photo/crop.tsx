import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Button, Card, ScreenHeader } from '@/shared/components';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { CustomSizeModal } from '@/features/id-photo/components/CustomSizeModal';
import { PresetSelector } from '@/features/id-photo/components/PresetSelector';
import { getActiveIdPreset } from '@/features/id-photo/constants/presets';
import { useIdPhotoStore } from '@/features/id-photo/store/useIdPhotoStore';

export default function IdPhotoCropScreen() {
  const router = useRouter();
  const sourceUri = useIdPhotoStore((state) => state.sourceUri);
  const presetKey = useIdPhotoStore((state) => state.preset);
  const customDimensions = useIdPhotoStore((state) => state.customDimensions);

  const [customModalVisible, setCustomModalVisible] = useState(false);

  const activePreset = getActiveIdPreset(presetKey, customDimensions);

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

        <View style={styles.stage}>
          <Image
            source={{ uri: sourceUri }}
            style={styles.previewImage}
            contentFit="contain"
          />
          <View style={styles.specBadge}>
            <Text style={styles.specBadgeText}>
              {activePreset.label} ({activePreset.widthPx}×{activePreset.heightPx})
            </Text>
          </View>
        </View>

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
  previewImage: {
    width: '100%',
    height: '100%',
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

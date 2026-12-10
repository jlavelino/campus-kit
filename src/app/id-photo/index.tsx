import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Button, Card, ScreenHeader } from '@/shared/components';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { normalizeImage } from '@/features/id-photo/services/imageNormalizer';
import { useIdPhotoStore } from '@/features/id-photo/store/useIdPhotoStore';

const PHOTO_TIPS = [
  'Face the camera directly with neutral expression and both ears visible.',
  'Stand in even lighting to avoid harsh shadows on your face or wall.',
  'A plain wall helps background removal, though any background works.',
];

export default function IdPhotoSourceScreen() {
  const sourceUri = useIdPhotoStore((state) => state.sourceUri);
  const sourceDimensions = useIdPhotoStore((state) => state.sourceDimensions);
  const setSourcePhoto = useIdPhotoStore((state) => state.setSourcePhoto);
  const [isPicking, setIsPicking] = useState(false);

  const handlePickFromGallery = async () => {
    try {
      setIsPicking(true);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Gallery Permission Required',
          'Please allow photo library access in your device settings to choose an ID photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
        exif: true,
      });

      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        const normalized = await normalizeImage({
          uri: asset.uri,
          width: asset.width,
          height: asset.height,
        });
        setSourcePhoto(normalized.uri, {
          width: normalized.width,
          height: normalized.height,
        });
      }
    } catch (error) {
      Alert.alert(
        'Could Not Process Photo',
        error instanceof Error ? error.message : 'Something went wrong while preparing your photo.'
      );
    } finally {
      setIsPicking(false);
    }
  };

  const handleOpenCamera = () => {
    Alert.alert(
      'In-App Camera',
      'Camera capture with the head-and-shoulders alignment guide will be added in Step 1.5.'
    );
  };

  const handleContinueToCrop = () => {
    Alert.alert(
      'Photo Ready',
      'Your selected photo is saved in state. The interactive 1×1 / 2×2 / Passport cropper arrives in Phase 2.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          badge="Step 1 of 4"
          title="Select a Photo"
          subtitle="Choose an existing photo from your gallery or take a fresh one offline."
          style={styles.header}
        />

        {sourceUri ? (
          <Card style={styles.previewCard}>
            <View style={styles.previewFrame}>
              <Image
                source={{ uri: sourceUri }}
                style={styles.previewImage}
                contentFit="contain"
              />
            </View>
            {sourceDimensions ? (
              <Text style={styles.metaText}>
                Ready for editing • {sourceDimensions.width} × {sourceDimensions.height} px
              </Text>
            ) : null}
            <View style={styles.previewActions}>
              <Button
                label="Change Photo"
                variant="outline"
                onPress={handlePickFromGallery}
                loading={isPicking}
                style={styles.halfButton}
              />
              <Button
                label="Continue"
                onPress={handleContinueToCrop}
                style={styles.halfButton}
              />
            </View>
          </Card>
        ) : (
          <View style={styles.sourceOptions}>
            <Card onPress={handlePickFromGallery} style={styles.optionCard}>
              <Text style={styles.optionTitle}>Choose from Gallery</Text>
              <Text style={styles.optionDescription}>
                Import a clear portrait photo stored on your device. Works 100% offline.
              </Text>
              <Button
                label="Open Gallery"
                onPress={handlePickFromGallery}
                loading={isPicking}
                fullWidth
              />
            </Card>

            <Card onPress={handleOpenCamera} muted style={styles.optionCard}>
              <View style={styles.optionHeader}>
                <Text style={styles.optionTitle}>Take a Photo</Text>
                <Text style={styles.nextBadge}>Step 1.5</Text>
              </View>
              <Text style={styles.optionDescription}>
                Use the in-app camera with a head-and-shoulders framing guide.
              </Text>
              <Button
                label="Open Camera"
                variant="outline"
                onPress={handleOpenCamera}
                fullWidth
              />
            </Card>
          </View>
        )}

        <Card muted style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>Tips for Clean ID Photos</Text>
          <View style={styles.tipsList}>
            {PHOTO_TIPS.map((tip) => (
              <View key={tip} style={styles.tipRow}>
                <View style={styles.tipDot} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  header: {
    marginBottom: SPACING.lg,
  },
  sourceOptions: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  optionCard: {
    gap: SPACING.sm,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  optionDescription: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 20,
    marginBottom: SPACING.xs,
  },
  nextBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewCard: {
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  previewFrame: {
    width: '100%',
    aspectRatio: 3 / 4,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  previewActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  halfButton: {
    flex: 1,
  },
  tipsCard: {
    padding: SPACING.md,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  tipsList: {
    gap: SPACING.sm,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    marginTop: 7,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 19,
  },
});

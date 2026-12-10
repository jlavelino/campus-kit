import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { Button } from '@/shared/components';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { CameraGuideOverlay } from '@/features/id-photo/components/CameraGuideOverlay';
import { normalizeImage } from '@/features/id-photo/services/imageNormalizer';
import { useIdPhotoStore } from '@/features/id-photo/store/useIdPhotoStore';

export default function IdPhotoCameraScreen() {
  const router = useRouter();
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [showGuide, setShowGuide] = useState(true);
  const [isCapturing, setIsCapturing] = useState(false);

  const setSourcePhoto = useIdPhotoStore((state) => state.setSourcePhoto);

  const handleToggleFacing = () => {
    setFacing((current) => (current === 'front' ? 'back' : 'front'));
  };

  const handleCapture = async () => {
    if (!cameraRef.current || isCapturing) {
      return;
    }

    try {
      setIsCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.92,
        exif: true,
      });

      if (!photo?.uri) {
        throw new Error('No image was captured. Please try again.');
      }

      const normalized = await normalizeImage({
        uri: photo.uri,
        width: photo.width,
        height: photo.height,
      });

      setSourcePhoto(normalized.uri, {
        width: normalized.width,
        height: normalized.height,
      });

      router.back();
    } catch (error) {
      Alert.alert(
        'Capture Failed',
        error instanceof Error ? error.message : 'Unable to capture photo right now.'
      );
    } finally {
      setIsCapturing(false);
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <View style={styles.permissionCard}>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionText}>
            CampusKit uses your camera offline to take ID photos with a head-and-shoulders framing guide.
          </Text>
          <Button
            label="Allow Camera Access"
            onPress={requestPermission}
            fullWidth
          />
          <Button
            label="Go Back"
            variant="ghost"
            onPress={() => router.back()}
            fullWidth
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
      />

      {showGuide ? <CameraGuideOverlay /> : null}

      <SafeAreaView style={styles.topBar} edges={['top']}>
        <Pressable style={styles.pillButton} onPress={() => router.back()}>
          <Text style={styles.pillButtonText}>Close</Text>
        </Pressable>

        <Pressable
          style={styles.pillButton}
          onPress={() => setShowGuide((prev) => !prev)}
        >
          <Text style={styles.pillButtonText}>
            {showGuide ? 'Guide: On' : 'Guide: Off'}
          </Text>
        </Pressable>
      </SafeAreaView>

      <SafeAreaView style={styles.bottomBar} edges={['bottom']}>
        <View style={styles.sideSlot}>
          <Text style={styles.cameraModeLabel}>
            {facing === 'front' ? 'Front' : 'Rear'}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Capture ID photo"
          disabled={isCapturing}
          onPress={handleCapture}
          style={({ pressed }) => [
            styles.shutterOuter,
            pressed && !isCapturing && styles.shutterPressed,
            isCapturing && styles.shutterDisabled,
          ]}
        >
          {isCapturing ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : (
            <View style={styles.shutterInner} />
          )}
        </Pressable>

        <View style={styles.sideSlot}>
          <Pressable
            style={styles.pillButton}
            disabled={isCapturing}
            onPress={handleToggleFacing}
          >
            <Text style={styles.pillButtonText}>Flip</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  sideSlot: {
    width: 84,
    alignItems: 'center',
  },
  cameraModeLabel: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 13,
    fontWeight: '600',
  },
  pillButton: {
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  pillButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: RADIUS.full,
    borderWidth: 4,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
  },
  shutterPressed: {
    transform: [{ scale: 0.94 }],
  },
  shutterDisabled: {
    opacity: 0.7,
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  permissionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  permissionText: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 21,
  },
});

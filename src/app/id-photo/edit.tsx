import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button, Card, ScreenHeader } from '@/shared/components';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { BackgroundColorPicker } from '@/features/id-photo/components/BackgroundColorPicker';
import { BrushControls } from '@/features/id-photo/components/BrushControls';
import { NameTagControls } from '@/features/id-photo/components/NameTagControls';
import { PhotoPolishControls } from '@/features/id-photo/components/PhotoPolishControls';
import { SkiaMaskEditor } from '@/features/id-photo/components/SkiaMaskEditor';
import { getActiveIdPreset } from '@/features/id-photo/constants/presets';
import {
  extractForegroundMask,
  formatBgRemovalError,
  isOfflineBgRemovalSupported,
} from '@/features/id-photo/services/bgRemoval';
import { useIdPhotoStore } from '@/features/id-photo/store/useIdPhotoStore';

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
    marginBottom: SPACING.md,
  },
  previewCard: {
    padding: SPACING.md,
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  previewFrame: {
    width: '100%',
    maxWidth: 280,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.textMuted,
  },
  statusDotReady: {
    backgroundColor: COLORS.success,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  historyRow: {
    width: '100%',
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  historyButton: {
    flex: 1,
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#991B1B',
    lineHeight: 19,
  },
  toolCard: {
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  toolTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  toolDescription: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 19,
  },
  toolActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  halfButton: {
    flex: 1,
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  switchTextCol: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  switchSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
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

export default function IdPhotoEditScreen() {
  const router = useRouter();
  const croppedUri = useIdPhotoStore((state) => state.croppedUri);
  const presetKey = useIdPhotoStore((state) => state.preset);
  const customDimensions = useIdPhotoStore((state) => state.customDimensions);
  const maskUri = useIdPhotoStore((state) => state.maskUri);
  const backgroundColor = useIdPhotoStore((state) => state.backgroundColor);
  const edgeFeathering = useIdPhotoStore((state) => state.edgeFeathering);
  const setEdgeFeathering = useIdPhotoStore((state) => state.setEdgeFeathering);
  const brushMode = useIdPhotoStore((state) => state.brushMode);
  const maskStrokes = useIdPhotoStore((state) => state.maskStrokes);
  const redoStrokes = useIdPhotoStore((state) => state.redoStrokes);
  const undoStroke = useIdPhotoStore((state) => state.undoStroke);
  const redoStroke = useIdPhotoStore((state) => state.redoStroke);
  const clearStrokes = useIdPhotoStore((state) => state.clearStrokes);
  const isSegmenting = useIdPhotoStore((state) => state.isSegmenting);
  const segmentationError = useIdPhotoStore((state) => state.segmentationError);
  const startSegmentation = useIdPhotoStore((state) => state.startSegmentation);
  const setMaskUri = useIdPhotoStore((state) => state.setMaskUri);
  const setSegmentationError = useIdPhotoStore(
    (state) => state.setSegmentationError
  );
  const clearSegmentation = useIdPhotoStore((state) => state.clearSegmentation);

  const activePreset = getActiveIdPreset(presetKey, customDimensions);
  const aspectRatio = activePreset.widthInches / activePreset.heightInches;
  const bgRemovalSupported = isOfflineBgRemovalSupported();

  const canUndo = maskStrokes.length > 0 && !isSegmenting;
  const canRedo = redoStrokes.length > 0 && !isSegmenting;
  const canResetMask =
    (maskStrokes.length > 0 || redoStrokes.length > 0) && !isSegmenting;

  if (!croppedUri) {
    return (
      <SafeAreaView style={styles.emptySafeArea} edges={['bottom']}>
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No Cropped Photo Yet</Text>
          <Text style={styles.emptyText}>
            Please crop your ID photo first before removing the background.
          </Text>
          <Button
            label="Back to Crop"
            onPress={() => router.back()}
            fullWidth
          />
        </Card>
      </SafeAreaView>
    );
  }

  const handleRunSegmentation = async (forceRefresh = false) => {
    if (isSegmenting) return;

    try {
      startSegmentation();
      const result = await extractForegroundMask(croppedUri, { forceRefresh });
      setMaskUri(result.maskUri);
    } catch (error) {
      setSegmentationError(formatBgRemovalError(error));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          badge="Step 3 of 4"
          title="Background & Edit"
          subtitle={`${activePreset.physicalLabel} • ${activePreset.widthPx}×${activePreset.heightPx} px @ 300 DPI`}
          style={styles.header}
        />

        <Card muted style={styles.previewCard}>
          <SkiaMaskEditor
            photoUri={croppedUri}
            maskUri={maskUri}
            backgroundColor={backgroundColor}
            edgeFeathering={edgeFeathering}
            aspectRatio={aspectRatio}
          />
          <View style={styles.statusRow}>
            <View
              style={[styles.statusDot, maskUri ? styles.statusDotReady : null]}
            />
            <Text style={styles.statusText}>
              {isSegmenting
                ? 'Removing background offline...'
                : maskUri
                  ? brushMode === 'erase'
                    ? 'Erase mode • Drag to remove stray background'
                    : 'Restore mode • Drag to bring back foreground'
                  : 'Original background'}
            </Text>
          </View>

          {maskUri ? (
            <View style={styles.historyRow}>
              <Button
                label={maskStrokes.length > 0 ? `Undo (${maskStrokes.length})` : 'Undo'}
                size="sm"
                variant="outline"
                onPress={undoStroke}
                disabled={!canUndo}
                style={styles.historyButton}
              />
              <Button
                label="Redo"
                size="sm"
                variant="outline"
                onPress={redoStroke}
                disabled={!canRedo}
                style={styles.historyButton}
              />
              <Button
                label="Reset Mask"
                size="sm"
                variant="ghost"
                onPress={clearStrokes}
                disabled={!canResetMask}
                style={styles.historyButton}
              />
            </View>
          ) : null}
        </Card>

        {segmentationError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{segmentationError}</Text>
          </View>
        ) : null}

        <Card style={styles.toolCard}>
          <Text style={styles.toolTitle}>Offline Background Removal</Text>
          <Text style={styles.toolDescription}>
            {bgRemovalSupported
              ? 'Uses on-device ML Kit Subject Segmentation to separate you from the background with zero internet required.'
              : 'On-device ML Kit segmentation runs on the Android Development Build. You can still continue directly to Print & Export.'}
          </Text>

          {maskUri ? (
            <View style={styles.toolActions}>
              <Button
                label="Restore Original"
                variant="outline"
                onPress={clearSegmentation}
                disabled={isSegmenting}
                style={styles.halfButton}
              />
              <Button
                label="Re-run"
                variant="secondary"
                onPress={() => handleRunSegmentation(true)}
                loading={isSegmenting}
                style={styles.halfButton}
              />
            </View>
          ) : (
            <Button
              label={
                segmentationError ? 'Retry Background Removal' : 'Remove Background'
              }
              variant="secondary"
              onPress={() => handleRunSegmentation(false)}
              loading={isSegmenting}
              fullWidth
            />
          )}
        </Card>

        <Card style={styles.toolCard}>
          <BrushControls disabled={!maskUri || isSegmenting} />
        </Card>

        <Card style={styles.toolCard}>
          <BackgroundColorPicker />
        </Card>

        <Card style={styles.toolCard}>
          <PhotoPolishControls />
        </Card>

        {presetKey === '2x2' ? (
          <Card style={styles.toolCard}>
            <NameTagControls />
          </Card>
        ) : null}

        <Card style={styles.switchCard}>
          <View style={styles.switchTextCol}>
            <Text style={styles.switchTitle}>Edge Feathering</Text>
            <Text style={styles.switchSubtitle}>
              Soften hair and shoulder edges against the solid backdrop
            </Text>
          </View>
          <Switch
            value={edgeFeathering}
            onValueChange={setEdgeFeathering}
            trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
            thumbColor={edgeFeathering ? COLORS.primary : COLORS.surface}
          />
        </Card>

        <Button
          label="Continue to Print & Export"
          onPress={() => router.push('./export')}
          disabled={isSegmenting}
          fullWidth
        />
      </ScrollView>
    </SafeAreaView>
  );
}

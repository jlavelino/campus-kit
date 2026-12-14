import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button, Card, ScreenHeader } from '@/shared/components';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { SheetPreview } from '@/features/id-photo/components/SheetPreview';
import { PAPER_SHEETS, type PaperSheetKey } from '@/features/id-photo/constants/presets';
import { getTemplatesForPaper } from '@/features/id-photo/constants/sheetTemplates';
import { analyzeSheetLayout } from '@/features/id-photo/services/sheetLayout';
import { useIdPhotoStore } from '@/features/id-photo/store/useIdPhotoStore';

export default function IdPhotoExportScreen() {
  const router = useRouter();
  const croppedUri = useIdPhotoStore((state) => state.croppedUri);
  const paperSheet = useIdPhotoStore((state) => state.paperSheet);
  const setPaperSheet = useIdPhotoStore((state) => state.setPaperSheet);

  const templates = useMemo(
    () => getTemplatesForPaper(paperSheet),
    [paperSheet]
  );

  const [selectedTemplateId, setSelectedTemplateId] = useState(
    templates[0]?.id ?? ''
  );
  const [showCutLines, setShowCutLines] = useState(true);

  useEffect(() => {
    const stillValid = templates.some((t) => t.id === selectedTemplateId);
    if (!stillValid && templates.length > 0) {
      setSelectedTemplateId(templates[0].id);
    }
  }, [templates, selectedTemplateId]);

  const activeTemplate =
    templates.find((t) => t.id === selectedTemplateId) ?? templates[0];

  const sheetSpec = PAPER_SHEETS[paperSheet];
  const layoutAnalysis = useMemo(
    () => (activeTemplate ? analyzeSheetLayout(activeTemplate) : null),
    [activeTemplate]
  );

  if (!croppedUri || !activeTemplate) {
    return (
      <SafeAreaView style={styles.emptySafeArea} edges={['bottom']}>
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No Cropped Photo Yet</Text>
          <Text style={styles.emptyText}>
            Please crop your ID photo first before arranging a printable 4R or A4 sheet.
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

  const handleSaveSingle = () => {
    Alert.alert(
      'Save Single JPG',
      'Off-screen 300 DPI gallery export will be wired in Steps 3.8–3.11.'
    );
  };

  const handleSaveSheet = () => {
    Alert.alert(
      'Save Sheet JPG',
      `${activeTemplate.label} (${sheetSpec.widthPx}×${sheetSpec.heightPx} px) export will be wired in Steps 3.9–3.11.`
    );
  };

  const handleExportPdf = () => {
    Alert.alert(
      'Export Print PDF',
      `Exact ${sheetSpec.widthPt}×${sheetSpec.heightPt} pt PDF export will be wired in Step 3.12.`
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          badge="Step 4 of 4"
          title="Print & Export"
          subtitle={`${sheetSpec.label} • ${sheetSpec.widthPx}×${sheetSpec.heightPx} px @ 300 DPI`}
          style={styles.header}
        />

        <Card muted style={styles.previewCard}>
          <SheetPreview
            photoUri={croppedUri}
            template={activeTemplate}
            showCutLines={showCutLines}
            maxHeight={340}
          />
          <Text style={styles.previewCaption}>
            {activeTemplate.label} • {activeTemplate.slots.length} photos
          </Text>
        </Card>

        {layoutAnalysis?.printerTip ? (
          <View style={styles.tipBanner}>
            <Text style={styles.tipBannerTitle}>Print-Shop Tip</Text>
            <Text style={styles.tipBannerText}>{layoutAnalysis.printerTip}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionLabel}>PAPER SIZE</Text>
        <View style={styles.segmentRow}>
          {(['4R', 'A4'] as PaperSheetKey[]).map((key) => {
            const active = paperSheet === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setPaperSheet(key)}
                style={[styles.segmentButton, active && styles.segmentButtonActive]}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    active && styles.segmentLabelActive,
                  ]}
                >
                  {PAPER_SHEETS[key].label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>LAYOUT TEMPLATE</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.templateList}
        >
          {templates.map((template) => {
            const selected = template.id === activeTemplate.id;
            return (
              <Pressable
                key={template.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setSelectedTemplateId(template.id)}
                style={[
                  styles.templateChip,
                  selected && styles.templateChipSelected,
                ]}
              >
                <Text
                  style={[
                    styles.templateChipTitle,
                    selected && styles.templateChipTitleSelected,
                  ]}
                >
                  {template.label}
                </Text>
                <Text style={styles.templateChipSub} numberOfLines={1}>
                  {template.slots.length} pcs
                  {template.isMixed ? ' • Mixed' : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Card style={styles.switchCard}>
          <View style={styles.switchTextCol}>
            <Text style={styles.switchTitle}>Cut Lines</Text>
            <Text style={styles.switchSubtitle}>
              Draw subtle light-gray trimming guides around each photo
            </Text>
          </View>
          <Switch
            value={showCutLines}
            onValueChange={setShowCutLines}
            trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
            thumbColor={showCutLines ? COLORS.primary : COLORS.surface}
          />
        </Card>

        <View style={styles.exportActions}>
          <Button
            label="Export Print-Ready PDF"
            onPress={handleExportPdf}
            fullWidth
          />
          <View style={styles.secondaryRow}>
            <Button
              label="Save Sheet JPG"
              variant="secondary"
              onPress={handleSaveSheet}
              style={styles.halfButton}
            />
            <Button
              label="Save Single JPG"
              variant="outline"
              onPress={handleSaveSingle}
              style={styles.halfButton}
            />
          </View>
        </View>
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
    marginBottom: SPACING.md,
  },
  previewCard: {
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  previewCaption: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  tipBanner: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  tipBannerTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
    marginBottom: 2,
  },
  tipBannerText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 18,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.md,
    padding: 4,
    marginBottom: SPACING.md,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  segmentButtonActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  segmentLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  templateList: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  templateChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    minWidth: 148,
  },
  templateChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  templateChipTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  templateChipTitleSelected: {
    color: COLORS.primaryDark,
  },
  templateChipSub: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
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
  exportActions: {
    gap: SPACING.sm,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  halfButton: {
    flex: 1,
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

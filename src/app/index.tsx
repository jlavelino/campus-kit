import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button, Card, ScreenHeader } from '@/shared/components';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { ID_PRESETS } from '@/features/id-photo/constants/presets';

interface UpcomingTool {
  id: string;
  title: string;
  description: string;
  tag: string;
}

const UPCOMING_TOOLS: UpcomingTool[] = [
  {
    id: 'pdf-tools',
    title: 'PDF Utilities',
    description: 'Convert handwritten photos to PDF, merge files, and split pages offline.',
    tag: 'Coming Soon',
  },
  {
    id: 'image-compressor',
    title: 'Image Compressor',
    description: 'Resize and shrink images under 1–2 MB for LMS and portal uploads.',
    tag: 'Coming Soon',
  },
  {
    id: 'gwa-calculator',
    title: 'GWA Calculator',
    description: 'Compute weighted grades across Philippine 1.0–5.0, 4.0, and percentage scales.',
    tag: 'Coming Soon',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const presetLabels = Object.values(ID_PRESETS).map((preset) => preset.label);

  const handleOpenIdPhotoStudio = () => {
    router.push('/id-photo');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          badge="Offline Student Toolkit"
          title="CampusKit"
          subtitle="Everyday academic and administrative tools for students in the Philippines."
          rightAction={
            <Button
              label="Saved IDs"
              size="sm"
              variant="outline"
              onPress={() => router.push('./history')}
            />
          }
          style={styles.header}
        />

        <Text style={styles.sectionLabel}>AVAILABLE NOW</Text>
        <Card onPress={handleOpenIdPhotoStudio} style={styles.featuredCard}>
          <View style={styles.featuredHeader}>
            <View style={styles.activePill}>
              <View style={styles.activeDot} />
              <Text style={styles.activePillText}>300 DPI Print-Ready</Text>
            </View>
          </View>

          <Text style={styles.featuredTitle}>ID Photo Studio</Text>
          <Text style={styles.featuredDescription}>
            Create compliant ID photos offline, swap backgrounds, and auto-arrange printable 4R and A4 sheets.
          </Text>

          <View style={styles.chipRow}>
            {presetLabels.map((label) => (
              <View key={label} style={styles.chip}>
                <Text style={styles.chipText}>{label}</Text>
              </View>
            ))}
            <View style={styles.chip}>
              <Text style={styles.chipText}>4R & A4</Text>
            </View>
          </View>

          <Button
            label="Open ID Photo Studio"
            onPress={handleOpenIdPhotoStudio}
            fullWidth
          />
        </Card>

        <Text style={[styles.sectionLabel, styles.upcomingLabel]}>UPCOMING TOOLS</Text>
        <View style={styles.upcomingList}>
          {UPCOMING_TOOLS.map((tool) => (
            <Card key={tool.id} muted disabled style={styles.upcomingCard}>
              <View style={styles.upcomingHeader}>
                <Text style={styles.upcomingTitle}>{tool.title}</Text>
                <View style={styles.soonBadge}>
                  <Text style={styles.soonBadgeText}>{tool.tag}</Text>
                </View>
              </View>
              <Text style={styles.upcomingDescription}>{tool.description}</Text>
            </Card>
          ))}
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
    marginBottom: SPACING.lg,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
  },
  upcomingLabel: {
    marginTop: SPACING.lg,
  },
  featuredCard: {
    borderColor: COLORS.primaryLight,
    borderWidth: 1.5,
  },
  featuredHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    gap: 6,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.success,
  },
  activePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.success,
  },
  featuredTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  featuredDescription: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 21,
    marginBottom: SPACING.md,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  chip: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  upcomingList: {
    gap: SPACING.md,
  },
  upcomingCard: {
    padding: SPACING.md,
  },
  upcomingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
    gap: SPACING.sm,
  },
  upcomingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  soonBadge: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  soonBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  upcomingDescription: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 19,
  },
});

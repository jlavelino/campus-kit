import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import { Button, Card } from '@/shared/components';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';
import { getActiveIdPreset } from '../constants/presets';
import type { SavedIdProject } from '../services/projectStorage';

export interface SavedProjectCardProps {
  project: SavedIdProject;
  onReexport: (project: SavedIdProject) => void;
  onDelete: (project: SavedIdProject) => void;
  style?: StyleProp<ViewStyle>;
}

const styles = StyleSheet.create({
  card: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  topRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'center',
  },
  thumbnailFrame: {
    width: 76,
    height: 76,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  presetBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  paperBadge: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  paperBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.2)',
  },
  dimensionsText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  nameTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.text,
  },
  dateText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  primaryAction: {
    flex: 2,
  },
  deleteAction: {
    flex: 1,
  },
});

function formatSavedDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Saved offline';
  }
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function SavedProjectCard({
  project,
  onReexport,
  onDelete,
  style,
}: SavedProjectCardProps) {
  const preset = getActiveIdPreset(project.preset, project.customDimensions);

  return (
    <Card style={[styles.card, style]}>
      <View style={styles.topRow}>
        <View style={styles.thumbnailFrame}>
          <Image
            source={{ uri: project.thumbnailUri }}
            style={styles.thumbnail}
            contentFit="cover"
          />
        </View>

        <View style={styles.infoCol}>
          <View style={styles.badgeRow}>
            <View style={styles.presetBadge}>
              <Text style={styles.presetBadgeText}>{preset.label}</Text>
            </View>
            <View style={styles.paperBadge}>
              <Text style={styles.paperBadgeText}>{project.paperSheet}</Text>
            </View>
            <View
              style={[
                styles.colorDot,
                { backgroundColor: project.backgroundColor },
              ]}
            />
          </View>

          <Text style={styles.dimensionsText} numberOfLines={1}>
            {preset.physicalLabel} • {project.widthPx}×{project.heightPx} px
          </Text>

          {project.nameTagEnabled && project.nameTagText.trim() ? (
            <Text style={styles.nameTagText} numberOfLines={1}>
              {project.nameTagText.trim().toUpperCase()}
            </Text>
          ) : null}

          <Text style={styles.dateText}>
            Saved {formatSavedDate(project.updatedAt)}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Button
          label="Re-export Sheet"
          variant="secondary"
          size="sm"
          onPress={() => onReexport(project)}
          style={styles.primaryAction}
        />
        <Button
          label="Delete"
          variant="outline"
          size="sm"
          onPress={() => onDelete(project)}
          style={styles.deleteAction}
        />
      </View>
    </Card>
  );
}

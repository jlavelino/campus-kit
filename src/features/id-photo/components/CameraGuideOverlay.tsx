import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/shared/theme';

export function CameraGuideOverlay() {
  return (
    <View style={styles.overlay} pointerEvents="none">
      <View style={styles.hintPill}>
        <Text style={styles.hintText}>
          Align head in oval • Keep shoulders level
        </Text>
      </View>

      <View style={styles.guideFrame}>
        <View style={styles.headOval}>
          <View style={styles.eyeLine} />
        </View>
        <View style={styles.shouldersArc} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  hintPill: {
    position: 'absolute',
    top: SPACING.lg,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  hintText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  guideFrame: {
    width: 260,
    height: 340,
    alignItems: 'center',
    justifyContent: 'flex-start',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    borderRadius: RADIUS.lg,
    paddingTop: 32,
    overflow: 'hidden',
  },
  headOval: {
    width: 148,
    height: 192,
    borderRadius: 96,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeLine: {
    width: '82%',
    height: 1,
    backgroundColor: 'rgba(96, 165, 250, 0.85)',
    marginBottom: 14,
  },
  shouldersArc: {
    width: 248,
    height: 150,
    borderTopLeftRadius: 124,
    borderTopRightRadius: 124,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.85)',
    marginTop: 18,
  },
});

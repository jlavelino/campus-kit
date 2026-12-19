import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button, Card, ScreenHeader } from '@/shared/components';
import { COLORS, SPACING } from '@/shared/theme';
import { SavedProjectCard } from '@/features/id-photo/components/SavedProjectCard';
import {
  deleteProject,
  listProjects,
  type SavedIdProject,
} from '@/features/id-photo/services/projectStorage';
import { useIdPhotoStore } from '@/features/id-photo/store/useIdPhotoStore';

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    flexGrow: 1,
  },
  header: {
    marginBottom: SPACING.lg,
  },
  separator: {
    height: SPACING.md,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyCard: {
    gap: SPACING.md,
    alignItems: 'flex-start',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 21,
  },
});

export default function SavedHistoryScreen() {
  const router = useRouter();
  const loadSavedProject = useIdPhotoStore((state) => state.loadSavedProject);
  const [projects, setProjects] = useState<SavedIdProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProjects = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const items = await listProjects();
      setProjects(items);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadProjects(false);
    }, [loadProjects])
  );

  const handleReexport = (project: SavedIdProject) => {
    loadSavedProject(project);
    router.push('./id-photo/export');
  };

  const handleDelete = (project: SavedIdProject) => {
    Alert.alert(
      'Delete Saved ID?',
      'This will permanently remove this saved ID photo from your device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteProject(project.id);
              setProjects((current) =>
                current.filter((item) => item.id !== project.id)
              );
            } catch (error) {
              Alert.alert(
                'Delete Failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to delete this saved project.'
              );
            }
          },
        },
      ]
    );
  };

  const subtitle =
    projects.length === 0
      ? 'Re-export 4R or A4 print sheets anytime without re-editing.'
      : `${projects.length} saved ID ${projects.length === 1 ? 'photo' : 'photos'} stored offline on this device.`;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={projects}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadProjects(true)}
            tintColor={COLORS.primary}
          />
        }
        ListHeaderComponent={
          <ScreenHeader
            badge="Offline Archive"
            title="Saved IDs"
            subtitle={subtitle}
            style={styles.header}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No Saved ID Photos Yet</Text>
              <Text style={styles.emptyText}>
                Create an ID photo and save it from the Print & Export screen so you can reprint 4R or A4 sheets anytime offline.
              </Text>
              <Button
                label="Create an ID Photo"
                onPress={() => router.push('./id-photo')}
                fullWidth
              />
            </Card>
          )
        }
        renderItem={({ item }) => (
          <SavedProjectCard
            project={item}
            onReexport={handleReexport}
            onDelete={handleDelete}
          />
        )}
      />
    </SafeAreaView>
  );
}

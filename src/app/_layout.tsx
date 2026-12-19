import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          contentStyle: { backgroundColor: '#F8FAFC' },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="history" options={{ title: 'Saved IDs' }} />
        <Stack.Screen name="id-photo/index" options={{ title: 'ID Photo Studio' }} />
        <Stack.Screen name="id-photo/camera" options={{ headerShown: false }} />
        <Stack.Screen name="id-photo/crop" options={{ title: 'Crop & Format' }} />
        <Stack.Screen name="id-photo/edit" options={{ title: 'Background & Edit' }} />
        <Stack.Screen name="id-photo/export" options={{ title: 'Print & Export' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

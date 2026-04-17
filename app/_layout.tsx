import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { initDatabase } from '../db/database';

export default function RootLayout() {
  useEffect(() => {
    initDatabase();
    checkOnboarding();
  }, []);

  const checkOnboarding = async () => {
    const done = await AsyncStorage.getItem('onboarding_done');
    if (!done) {
      // First time opening the app
      router.replace('/onboarding');
    }
    // If done, stay on index (home screen)
  };

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="cashier" />
      <Stack.Screen name="customer" />
    </Stack>
  );
}
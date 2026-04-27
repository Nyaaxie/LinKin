import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import 'react-native-url-polyfill/auto';
import { } from '../db/supabase';

export default function RootLayout() {

  useEffect(() => {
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
/**
 * Secure token storage helper for mobile-deft.
 * - Native (iOS / Android): Uses hardware-backed `expo-secure-store` (Keychain / Keystore).
 * - Web: Falls back to `AsyncStorage` (SecureStore is native-only).
 * - Automatically migrates legacy plaintext tokens from AsyncStorage on first read.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export const ACCESS_TOKEN_KEY = 'access_token';
export const REFRESH_TOKEN_KEY = 'refresh_token';

const isNativeSecure = Platform.OS === 'ios' || Platform.OS === 'android';

export async function getSecureItem(key: string): Promise<string | null> {
  if (!isNativeSecure) {
    return AsyncStorage.getItem(key);
  }
  try {
    const val = await SecureStore.getItemAsync(key);
    if (val !== null) return val;

    // One-time migration from legacy AsyncStorage
    const legacy = await AsyncStorage.getItem(key);
    if (legacy !== null) {
      await SecureStore.setItemAsync(key, legacy);
      await AsyncStorage.removeItem(key);
      return legacy;
    }
    return null;
  } catch {
    return AsyncStorage.getItem(key);
  }
}

export async function setSecureItem(key: string, value: string): Promise<void> {
  if (!isNativeSecure) {
    await AsyncStorage.setItem(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
    await AsyncStorage.removeItem(key).catch(() => {});
  } catch {
    await AsyncStorage.setItem(key, value);
  }
}

export async function deleteSecureItem(key: string): Promise<void> {
  if (!isNativeSecure) {
    await AsyncStorage.removeItem(key);
    return;
  }
  await Promise.all([
    SecureStore.deleteItemAsync(key).catch(() => {}),
    AsyncStorage.removeItem(key).catch(() => {}),
  ]);
}

export async function clearAuthTokens(): Promise<void> {
  await Promise.all([
    deleteSecureItem(ACCESS_TOKEN_KEY),
    deleteSecureItem(REFRESH_TOKEN_KEY),
    AsyncStorage.removeItem('user').catch(() => {}),
  ]);
}

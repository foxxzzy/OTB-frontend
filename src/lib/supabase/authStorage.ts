import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {createSecureSessionStorage} from './secureSessionStorage';

const options: SecureStore.SecureStoreOptions = {
  keychainService: 'otb.auth',
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

// Fail closed if secure storage is unavailable; never fall back to plaintext.
export const authStorage = createSecureSessionStorage({
  getItem: key => SecureStore.getItemAsync(key, options),
  setItem: (key, value) => SecureStore.setItemAsync(key, value, options),
  removeItem: key => SecureStore.deleteItemAsync(key, options),
}, AsyncStorage);

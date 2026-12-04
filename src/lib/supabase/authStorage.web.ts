import AsyncStorage from '@react-native-async-storage/async-storage';

// Browsers have no native Keychain/Keystore. Web XSS defenses remain essential.
export const authStorage = AsyncStorage;

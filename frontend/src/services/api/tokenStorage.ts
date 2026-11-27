import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { TokenSet } from '../../types';

const KEY = 'auth.tokens';

// SecureStore (Keychain/Keystore) no celular. Não existe na web, então lá usamos localStorage.
// Nunca AsyncStorage: ele não é criptografado.
async function read(): Promise<string | null> {
  if (Platform.OS === 'web') return localStorage.getItem(KEY);
  return SecureStore.getItemAsync(KEY);
}

export const tokenStorage = {
  async get(): Promise<TokenSet | null> {
    const raw = await read();
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as TokenSet;
      return parsed.accessToken ? parsed : null;
    } catch {
      return null;
    }
  },

  async set(tokens: TokenSet): Promise<void> {
    const raw = JSON.stringify(tokens);
    if (Platform.OS === 'web') return localStorage.setItem(KEY, raw);
    await SecureStore.setItemAsync(KEY, raw);
  },

  async clear(): Promise<void> {
    if (Platform.OS === 'web') return localStorage.removeItem(KEY);
    await SecureStore.deleteItemAsync(KEY);
  },
};

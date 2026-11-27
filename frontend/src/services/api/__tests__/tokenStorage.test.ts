import * as SecureStore from 'expo-secure-store';
import { tokenStorage } from '../tokenStorage';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const store = SecureStore as jest.Mocked<typeof SecureStore>;

describe('tokenStorage (mobile)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('guarda os tokens no SecureStore como JSON', async () => {
    await tokenStorage.set({ accessToken: 'a', refreshToken: 'r' });

    expect(store.setItemAsync).toHaveBeenCalledWith(
      'auth.tokens',
      JSON.stringify({ accessToken: 'a', refreshToken: 'r' }),
    );
  });

  it('lê os tokens salvos', async () => {
    store.getItemAsync.mockResolvedValue(JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));

    expect(await tokenStorage.get()).toEqual({ accessToken: 'a', refreshToken: 'r' });
  });

  it('devolve null quando não há nada salvo', async () => {
    store.getItemAsync.mockResolvedValue(null);

    expect(await tokenStorage.get()).toBeNull();
  });

  it('devolve null quando o conteúdo salvo está corrompido', async () => {
    store.getItemAsync.mockResolvedValue('{isto nao e json');

    expect(await tokenStorage.get()).toBeNull();
  });

  it('clear apaga a chave', async () => {
    await tokenStorage.clear();

    expect(store.deleteItemAsync).toHaveBeenCalledWith('auth.tokens');
  });
});

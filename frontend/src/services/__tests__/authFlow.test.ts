import { ApiError } from '../api/apiClient';
import { authApi } from '../api/authApi';
import { AuthCancelledError, oauthClient } from '../api/oauthClient';
import { tokenStorage } from '../api/tokenStorage';
import { registerAndSignIn, restoreSession, signIn, signOut } from '../authFlow';

jest.mock('../api/tokenStorage', () => ({
  tokenStorage: { get: jest.fn(), set: jest.fn(), clear: jest.fn() },
}));
jest.mock('../api/oauthClient', () => {
  class AuthCancelledError extends Error {}
  return { AuthCancelledError, oauthClient: { signIn: jest.fn() } };
});
jest.mock('../api/authApi', () => ({ authApi: { register: jest.fn(), getCurrentUser: jest.fn() } }));

const storage = tokenStorage as jest.Mocked<typeof tokenStorage>;
const oauth = oauthClient as jest.Mocked<typeof oauthClient>;
const api = authApi as jest.Mocked<typeof authApi>;

const maria = { id: 'u1', name: 'Maria', email: 'maria@email.com', phone: '1', type: 'cliente' as const };
const tokens = { accessToken: 'a', refreshToken: 'r' };

describe('authFlow', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('restoreSession', () => {
    it('sem token salvo, não chama a API', async () => {
      storage.get.mockResolvedValue(null);

      expect(await restoreSession()).toBeNull();
      expect(api.getCurrentUser).not.toHaveBeenCalled();
    });

    it('token válido devolve o usuário', async () => {
      storage.get.mockResolvedValue(tokens);
      api.getCurrentUser.mockResolvedValue(maria);

      expect(await restoreSession()).toEqual(maria);
    });

    it('401 apaga os tokens e devolve null (vai para o login)', async () => {
      storage.get.mockResolvedValue(tokens);
      api.getCurrentUser.mockRejectedValue(new ApiError(401, 'x'));

      expect(await restoreSession()).toBeNull();
      expect(storage.clear).toHaveBeenCalled();
    });

    it('sem conexão mantém os tokens', async () => {
      storage.get.mockResolvedValue(tokens);
      api.getCurrentUser.mockRejectedValue(new ApiError(0, 'Sem conexão'));

      expect(await restoreSession()).toBeNull();
      expect(storage.clear).not.toHaveBeenCalled();
    });
  });

  describe('signIn', () => {
    it('salva os tokens e devolve o usuário', async () => {
      oauth.signIn.mockResolvedValue(tokens);
      api.getCurrentUser.mockResolvedValue(maria);

      expect(await signIn()).toEqual(maria);
      expect(storage.set).toHaveBeenCalledWith(tokens);
    });

    it('usuário desistiu: propaga AuthCancelledError sem salvar nada', async () => {
      oauth.signIn.mockRejectedValue(new AuthCancelledError());

      await expect(signIn()).rejects.toBeInstanceOf(AuthCancelledError);
      expect(storage.set).not.toHaveBeenCalled();
    });

    it('falha ao carregar o usuário apaga os tokens recém-salvos', async () => {
      oauth.signIn.mockResolvedValue(tokens);
      api.getCurrentUser.mockRejectedValue(new ApiError(500, 'erro'));

      await expect(signIn()).rejects.toBeInstanceOf(ApiError);
      expect(storage.clear).toHaveBeenCalled();
    });
  });

  describe('registerAndSignIn', () => {
    const data = { name: 'Maria', email: 'maria@email.com', phone: '1', password: '123456', type: 'cliente' as const };

    it('cria a conta e depois faz o login OAuth2', async () => {
      api.register.mockResolvedValue({ userId: 'u1', name: 'Maria', email: 'maria@email.com', userType: 'CLIENT' });
      oauth.signIn.mockResolvedValue(tokens);
      api.getCurrentUser.mockResolvedValue(maria);

      expect(await registerAndSignIn(data)).toEqual(maria);
      expect(api.register).toHaveBeenCalledWith(data);
    });

    it('cadastro inválido não abre o login', async () => {
      api.register.mockRejectedValue(new ApiError(400, 'inválido', { email: 'Invalid email format' }));

      await expect(registerAndSignIn(data)).rejects.toMatchObject({ fieldErrors: { email: 'Invalid email format' } });
      expect(oauth.signIn).not.toHaveBeenCalled();
    });
  });

  it('signOut apaga os tokens', async () => {
    await signOut();

    expect(storage.clear).toHaveBeenCalled();
  });
});

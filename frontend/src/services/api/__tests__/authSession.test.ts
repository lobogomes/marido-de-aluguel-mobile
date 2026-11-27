import { refreshSession } from '../authSession';
import { oauthClient } from '../oauthClient';
import { tokenStorage } from '../tokenStorage';

jest.mock('../tokenStorage', () => ({
  tokenStorage: { get: jest.fn(), set: jest.fn(), clear: jest.fn() },
}));
jest.mock('../oauthClient', () => ({
  oauthClient: { refresh: jest.fn() },
  isTokenRejected: (e: unknown) => (e as { rejected?: boolean })?.rejected === true,
}));

const storage = tokenStorage as jest.Mocked<typeof tokenStorage>;
const oauth = oauthClient as jest.Mocked<typeof oauthClient>;

describe('refreshSession', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renova e salva o novo par de tokens (rotação)', async () => {
    storage.get.mockResolvedValue({ accessToken: 'old', refreshToken: 'r1' });
    oauth.refresh.mockResolvedValue({ accessToken: 'new', refreshToken: 'r2' });

    expect(await refreshSession()).toBe(true);
    expect(oauth.refresh).toHaveBeenCalledWith('r1');
    expect(storage.set).toHaveBeenCalledWith({ accessToken: 'new', refreshToken: 'r2' });
  });

  it('sem refresh token salvo, não renova', async () => {
    storage.get.mockResolvedValue({ accessToken: 'old', refreshToken: null });

    expect(await refreshSession()).toBe(false);
    expect(oauth.refresh).not.toHaveBeenCalled();
  });

  it('servidor recusou o refresh token: apaga a sessão', async () => {
    storage.get.mockResolvedValue({ accessToken: 'old', refreshToken: 'r1' });
    oauth.refresh.mockRejectedValue({ rejected: true });

    expect(await refreshSession()).toBe(false);
    expect(storage.clear).toHaveBeenCalled();
  });

  it('falha de rede não apaga os tokens', async () => {
    storage.get.mockResolvedValue({ accessToken: 'old', refreshToken: 'r1' });
    oauth.refresh.mockRejectedValue(new Error('Network request failed'));

    expect(await refreshSession()).toBe(false);
    expect(storage.clear).not.toHaveBeenCalled();
  });

  it('chamadas simultâneas compartilham uma única renovação', async () => {
    storage.get.mockResolvedValue({ accessToken: 'old', refreshToken: 'r1' });
    oauth.refresh.mockResolvedValue({ accessToken: 'new', refreshToken: 'r2' });

    const results = await Promise.all([refreshSession(), refreshSession(), refreshSession()]);

    expect(results).toEqual([true, true, true]);
    expect(oauth.refresh).toHaveBeenCalledTimes(1);
  });
});

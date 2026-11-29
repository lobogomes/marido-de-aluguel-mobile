import { ApiError, apiRequest, setSessionExpiredHandler } from '../apiClient';
import { refreshSession } from '../authSession';
import { tokenStorage } from '../tokenStorage';

jest.mock('../tokenStorage', () => ({ tokenStorage: { get: jest.fn() } }));
jest.mock('../authSession', () => ({ refreshSession: jest.fn() }));

const storage = tokenStorage as jest.Mocked<typeof tokenStorage>;
const refresh = refreshSession as jest.MockedFunction<typeof refreshSession>;
const fetchMock = jest.fn();

const json = (status: number, body: unknown) =>
  ({ status, ok: status >= 200 && status < 300, json: async () => body }) as Response;

describe('apiRequest', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    setSessionExpiredHandler(null);
    storage.get.mockResolvedValue({ accessToken: 'abc', refreshToken: 'r' });
  });

  it('envia o access token no header Authorization', async () => {
    fetchMock.mockResolvedValue(json(200, { ok: true }));

    await apiRequest('/users/me');

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/users/me'),
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer abc' }) }),
    );
  });

  it('rota pública não envia token', async () => {
    fetchMock.mockResolvedValue(json(201, {}));

    await apiRequest('/auth/register', { method: 'POST', auth: false, body: { a: 1 } });

    const headers = fetchMock.mock.calls[0][1].headers;
    expect(headers.Authorization).toBeUndefined();
    expect(headers['Content-Type']).toBe('application/json');
  });

  it('401: renova a sessão uma vez e repete a chamada', async () => {
    fetchMock.mockResolvedValueOnce(json(401, null)).mockResolvedValueOnce(json(200, { name: 'Maria' }));
    refresh.mockResolvedValue(true);

    await expect(apiRequest('/users/me')).resolves.toEqual({ name: 'Maria' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('401 e a renovação falhou: avisa sessão expirada e lança ApiError 401', async () => {
    const expired = jest.fn();
    setSessionExpiredHandler(expired);
    fetchMock.mockResolvedValue(json(401, null));
    refresh.mockResolvedValue(false);

    await expect(apiRequest('/users/me')).rejects.toMatchObject({ status: 401 });
    expect(expired).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('401 em rota pública não tenta renovar', async () => {
    fetchMock.mockResolvedValue(json(401, { message: 'x' }));

    await expect(apiRequest('/categories', { auth: false })).rejects.toBeInstanceOf(ApiError);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('erro de validação expõe message e fieldErrors da API', async () => {
    fetchMock.mockResolvedValue(
      json(400, { message: 'Confira os campos destacados.', fieldErrors: { email: 'E-mail inválido.' } }),
    );

    await expect(apiRequest('/auth/register', { method: 'POST', auth: false, body: {} })).rejects.toMatchObject({
      status: 400,
      message: 'Confira os campos destacados.',
      fieldErrors: { email: 'E-mail inválido.' },
    });
  });

  it('sem conexão vira ApiError com status 0', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    await expect(apiRequest('/users/me')).rejects.toMatchObject({ status: 0, message: 'Sem conexão com o servidor.' });
  });

  it('monta a query ignorando valores vazios', async () => {
    fetchMock.mockResolvedValue(json(200, []));

    await apiRequest('/providers', { query: { page: 0, categoryId: undefined, q: 'a b' } });

    expect(fetchMock.mock.calls[0][0]).toMatch(/\/providers\?page=0&q=a%20b$/);
  });
});

describe('fallbackMessage', () => {
  it('sem mensagem do servidor, mostra um texto em português conforme o status', () => {
    const { fallbackMessage } = jest.requireActual('../apiClient');
    expect(fallbackMessage(401)).toBe('Sua sessão expirou. Entre novamente.');
    expect(fallbackMessage(403)).toBe('Você não tem permissão para fazer isso.');
    expect(fallbackMessage(502)).toBe('O servidor está com problemas. Tente novamente em instantes.');
    expect(fallbackMessage(418)).toBe('Não foi possível concluir a operação. Tente novamente.');
  });
});

describe('apiRequest com FormData', () => {
  it('não força JSON: o fetch monta o multipart', async () => {
    const { apiRequest: real } = jest.requireActual('../apiClient');
    const fetchMock = jest.fn().mockResolvedValue({ status: 204, ok: true, json: async () => null });
    const original = globalThis.fetch;
    globalThis.fetch = fetchMock as never;
    const form = new FormData();

    await real('/users/me/avatar', { method: 'POST', body: form, auth: false });

    const init = fetchMock.mock.calls[0][1];
    expect(init.body).toBe(form);
    expect(init.headers['Content-Type']).toBeUndefined();
    globalThis.fetch = original;
  });
});

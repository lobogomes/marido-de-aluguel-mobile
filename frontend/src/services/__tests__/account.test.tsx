import React, { ReactNode } from 'react';
import { Alert } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import * as StoreReview from 'expo-store-review';
import { AccountServiceProvider, useAccountService } from '../AccountService';
import { useAuthService } from '../AuthService';
import { usePushService } from '../PushService';
import { useAddresses } from '../useAddresses';
import { accountApi, addressApi, addressFromApi, formatAddress } from '../api/accountApi';
import { apiRequest } from '../api/apiClient';
import { PhotoPermissionError, pickAvatar } from '../../utils/avatarPicker';
import { rateApp, openLegal } from '../../utils/externalLinks';
import { maskPhone, maskZip } from '../../utils/format';
import { User } from '../../types';

jest.mock('../AuthService', () => ({ useAuthService: jest.fn() }));
jest.mock('../PushService', () => ({ usePushService: jest.fn() }));
jest.mock('../api/apiClient', () => ({ apiRequest: jest.fn() }));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-image-manipulator', () => {
  const context = { resize: jest.fn(), renderAsync: jest.fn() };
  const image = { saveAsync: jest.fn().mockResolvedValue({ uri: 'file:///small.jpg' }) };
  context.renderAsync.mockResolvedValue(image);
  return { ImageManipulator: { manipulate: jest.fn(() => context) }, SaveFormat: { JPEG: 'jpeg' }, __context: context };
});
jest.mock('expo-store-review', () => ({ hasAction: jest.fn(), requestReview: jest.fn() }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));

const request = apiRequest as jest.Mock;
const replaceUser = jest.fn();
const logout = jest.fn();
const unregister = jest.fn().mockResolvedValue(undefined);
(useAuthService as jest.Mock).mockReturnValue({ replaceUser, logout });
(usePushService as jest.Mock).mockReturnValue({ unregister });

const apiProfile = {
  id: 'u1', name: 'Ana', email: 'ana@email.com', phone: '(11) 91234-5678', type: 'CLIENT',
  avatarUrl: 'https://cdn/a.jpg', notifyPush: false, notifyEmail: true, createdAt: '2026-01-01',
};
const apiAddress = {
  id: 'a1', label: 'Casa', street: 'Rua das Flores, 123', complement: 'Apto 4', district: 'Centro',
  city: 'São Paulo', state: 'SP', zipCode: '01310-100', isDefault: true,
};

const wrapper = ({ children }: { children: ReactNode }) => <AccountServiceProvider>{children}</AccountServiceProvider>;

beforeEach(() => jest.clearAllMocks());

describe('AccountService', () => {
  it('editar o perfil atualiza o usuário logado com a resposta da API', async () => {
    request.mockResolvedValue(apiProfile);
    const { result } = await renderHook(() => useAccountService(), { wrapper });

    await act(() => result.current.updateProfile({ name: 'Ana', phone: '(11) 91234-5678' }));

    expect(request).toHaveBeenCalledWith('/users/me', { method: 'PUT', body: { name: 'Ana', phone: '(11) 91234-5678' } });
    expect(replaceUser).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ana', notifyPush: false, avatar: 'https://cdn/a.jpg' }));
  });

  it('preferências vão para /users/me/preferences', async () => {
    request.mockResolvedValue(apiProfile);
    const { result } = await renderHook(() => useAccountService(), { wrapper });

    await act(() => result.current.updatePreferences({ notifyPush: false, notifyEmail: true }));

    expect(request).toHaveBeenCalledWith('/users/me/preferences', { method: 'PUT', body: { notifyPush: false, notifyEmail: true } });
  });

  it('excluir a conta desliga o push e encerra a sessão', async () => {
    request.mockResolvedValue(undefined);
    const { result } = await renderHook(() => useAccountService(), { wrapper });

    await act(() => result.current.deleteAccount('senha123'));

    expect(request).toHaveBeenCalledWith('/users/me/delete', { method: 'POST', body: { password: 'senha123' } });
    expect(unregister).toHaveBeenCalled();
    expect(logout).toHaveBeenCalled();
  });

  it('exclusão recusada (pendência) não encerra a sessão', async () => {
    request.mockRejectedValue(new Error('409'));
    const { result } = await renderHook(() => useAccountService(), { wrapper });

    await act(async () => { await expect(result.current.deleteAccount('senha123')).rejects.toThrow(); });

    expect(logout).not.toHaveBeenCalled();
  });

  it('foto vai como multipart para /users/me/avatar', async () => {
    request.mockResolvedValue(apiProfile);

    await accountApi.uploadAvatar('file:///small.jpg');

    const [path, options] = request.mock.calls[0];
    expect(path).toBe('/users/me/avatar');
    expect(options.method).toBe('POST');
    expect(options.body).toBeInstanceOf(FormData);
  });
});

describe('endereços', () => {
  it('formata o endereço que vai no agendamento', () => {
    expect(formatAddress(addressFromApi(apiAddress))).toBe('Rua das Flores, 123 - Apto 4, Centro, São Paulo/SP');
    expect(formatAddress({ street: 'Rua A, 1', city: 'Santos', state: 'SP' })).toBe('Rua A, 1, Santos/SP');
  });

  it('salvar cria ou edita, mandando opcionais vazios como null', async () => {
    request.mockResolvedValue(apiAddress);
    const input = { label: 'Casa', street: 'Rua A, 1', complement: '', district: '', city: 'Santos', state: 'SP', zipCode: '', isDefault: false };

    await addressApi.save(input);
    await addressApi.save(input, 'a1');

    expect(request).toHaveBeenNthCalledWith(1, '/users/me/addresses', {
      method: 'POST', body: { ...input, complement: null, district: null, zipCode: null },
    });
    expect(request.mock.calls[1][0]).toBe('/users/me/addresses/a1');
    expect(request.mock.calls[1][1].method).toBe('PUT');
  });

  it('useAddresses carrega e recarrega depois de apagar', async () => {
    request.mockResolvedValueOnce([apiAddress]).mockResolvedValueOnce(undefined).mockResolvedValueOnce([]);

    const { result } = await renderHook(() => useAddresses());
    await waitFor(() => expect(result.current.addresses).toHaveLength(1));
    await act(() => result.current.remove('a1'));

    expect(request).toHaveBeenCalledWith('/users/me/addresses/a1', { method: 'DELETE' });
    expect(result.current.addresses).toHaveLength(0);
  });
});

describe('pickAvatar', () => {
  const picker = ImagePicker as jest.Mocked<typeof ImagePicker>;

  it('sem permissão lança erro em português', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false } as never);

    await expect(pickAvatar('camera')).rejects.toBeInstanceOf(PhotoPermissionError);
    await expect(pickAvatar('camera')).rejects.toThrow('Permita o acesso à câmera');
  });

  it('desistir devolve null', async () => {
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null } as never);

    await expect(pickAvatar('galeria')).resolves.toBeNull();
  });

  it('recorta e reduz para 512 px antes de enviar', async () => {
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false, assets: [{ uri: 'file:///big.jpg', width: 3000, height: 4000 }],
    } as never);
    const { __context } = jest.requireMock('expo-image-manipulator');

    await expect(pickAvatar('galeria')).resolves.toBe('file:///small.jpg');
    expect(__context.resize).toHaveBeenCalledWith({ height: 512 });
  });
});

describe('links externos e máscaras', () => {
  it('avaliar o app sem loja disponível explica em vez de não fazer nada', async () => {
    (StoreReview.hasAction as jest.Mock).mockResolvedValue(false);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    await rateApp();

    expect(StoreReview.requestReview).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith('Avaliar o app', expect.any(String));
    alert.mockRestore();
  });

  it('documento sem URL configurada avisa que vem em breve', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    await openLegal('');

    expect(alert).toHaveBeenCalledWith('Em breve', expect.any(String));
    alert.mockRestore();
  });

  it('máscaras de telefone e CEP', () => {
    expect(maskPhone('11912345678')).toBe('(11) 91234-5678');
    expect(maskPhone('1134567890')).toBe('(11) 3456-7890');
    expect(maskPhone('119')).toBe('(11) 9');
    expect(maskZip('01310100')).toBe('01310-100');
    expect(maskZip('0131')).toBe('0131');
  });
});

// Garante que o tipo User aceita as preferências (compila junto com os testes).
const _typed: Pick<User, 'notifyPush' | 'notifyEmail'> = { notifyPush: true, notifyEmail: false };
void _typed;

import React, { ReactNode } from 'react';
import { Platform } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { obtainPushToken, PushServiceProvider, usePushService } from '../PushService';
import { useAuthService } from '../AuthService';
import { deviceApi } from '../api/deviceApi';
import { apiRequest } from '../api/apiClient';
import { routeForNotification } from '../../utils/notificationRoute';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { extra: { eas: { projectId: 'proj-1' } } } } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../AuthService', () => ({ useAuthService: jest.fn() }));
jest.mock('../api/deviceApi', () => ({ deviceApi: { register: jest.fn(), unregister: jest.fn() } }));
jest.mock('../api/apiClient', () => ({ apiRequest: jest.fn() }));

const N = Notifications as jest.Mocked<typeof Notifications>;
const auth = useAuthService as jest.Mock;
const devices = deviceApi as jest.Mocked<typeof deviceApi>;
const TOKEN = 'ExponentPushToken[abc]';
const BOOKING = '3f2b8c1e-1111-4222-8333-944455556666';

const wrapper = ({ children }: { children: ReactNode }) => <PushServiceProvider>{children}</PushServiceProvider>;

beforeEach(() => {
  jest.clearAllMocks();
  Platform.OS = 'android';
  (Device as { isDevice: boolean }).isDevice = true;
  N.getPermissionsAsync.mockResolvedValue({ granted: true } as never);
  N.getExpoPushTokenAsync.mockResolvedValue({ data: TOKEN, type: 'expo' });
  N.getLastNotificationResponseAsync.mockResolvedValue(null);
  N.addNotificationResponseReceivedListener.mockReturnValue({ remove: jest.fn() } as never);
  devices.register.mockResolvedValue();
  devices.unregister.mockResolvedValue();
  auth.mockReturnValue({ user: { id: 'u1', type: 'cliente' } });
});

describe('obtainPushToken', () => {
  it('pede permissão e devolve o token do Expo com o projectId', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: false } as never);
    N.requestPermissionsAsync.mockResolvedValue({ granted: true } as never);

    await expect(obtainPushToken()).resolves.toBe(TOKEN);
    expect(N.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'proj-1' });
    expect(N.setNotificationChannelAsync).toHaveBeenCalledWith('default', expect.anything());
  });

  it('permissão negada, emulador ou web não têm token', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: false } as never);
    N.requestPermissionsAsync.mockResolvedValue({ granted: false } as never);
    await expect(obtainPushToken()).resolves.toBeNull();

    (Device as { isDevice: boolean }).isDevice = false;
    await expect(obtainPushToken()).resolves.toBeNull();

    Platform.OS = 'web';
    await expect(obtainPushToken()).resolves.toBeNull();
  });

  it('sem projectId do EAS não tenta gerar token', async () => {
    const config = Constants.expoConfig as { extra?: unknown };
    const original = config.extra;
    config.extra = {};
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    await expect(obtainPushToken()).resolves.toBeNull();

    expect(N.getExpoPushTokenAsync).not.toHaveBeenCalled();
    config.extra = original;
    warn.mockRestore();
  });
});

describe('PushServiceProvider', () => {
  it('registra o aparelho ao entrar e desregistra no logout', async () => {
    const { result } = await renderHook(() => usePushService(), { wrapper });

    await waitFor(() => expect(devices.register).toHaveBeenCalledWith(TOKEN, 'android'));
    await act(() => result.current.unregister());

    expect(devices.unregister).toHaveBeenCalledWith(TOKEN);
  });

  it('sem usuário logado não registra nada', async () => {
    auth.mockReturnValue({ user: null });

    await renderHook(() => usePushService(), { wrapper });

    expect(N.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  it('app aberto por uma notificação vai para a tela dela, uma vez só', async () => {
    const response = {
      notification: { request: { identifier: 'n1', content: { data: { screen: 'pagamento', bookingId: BOOKING } } } },
    };
    N.getLastNotificationResponseAsync.mockResolvedValue(response as never);

    const { rerender } = await renderHook(() => usePushService(), { wrapper });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(`/pagamento/${BOOKING}`));
    await act(async () => { await rerender({}); });

    expect(router.push).toHaveBeenCalledTimes(1);
  });
});

describe('routeForNotification', () => {
  it('cliente: pagamento com id válido; o resto vai para agendamentos', () => {
    expect(routeForNotification({ screen: 'pagamento', bookingId: BOOKING }, 'cliente')).toBe(`/pagamento/${BOOKING}`);
    expect(routeForNotification({ screen: 'pagamento', bookingId: '../../x' }, 'cliente')).toBe('/(tabs)/agendamentos');
    expect(routeForNotification({ screen: 'qualquer' }, 'cliente')).toBe('/(tabs)/agendamentos');
  });

  it('prestador: serviços ou pedidos', () => {
    expect(routeForNotification({ screen: 'servicos' }, 'prestador')).toBe('/(tabs)/servicos');
    expect(routeForNotification({ screen: 'pedidos', bookingId: BOOKING }, 'prestador')).toBe('/(tabs)/pedidos');
    expect(routeForNotification(undefined, 'prestador')).toBe('/(tabs)/pedidos');
  });
});

describe('deviceApi', () => {
  it('registra e remove com o token na query', async () => {
    const { deviceApi: real } = jest.requireActual('../api/deviceApi');
    const request = apiRequest as jest.Mock;

    await real.register(TOKEN, 'ios');
    await real.unregister(TOKEN);

    expect(request).toHaveBeenNthCalledWith(1, '/users/me/devices', { method: 'POST', body: { token: TOKEN, platform: 'ios' } });
    expect(request).toHaveBeenNthCalledWith(2, '/users/me/devices', { method: 'DELETE', query: { token: TOKEN } });
  });
});

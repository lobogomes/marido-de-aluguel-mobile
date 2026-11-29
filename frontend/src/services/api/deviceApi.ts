import { apiRequest } from './apiClient';

export type DevicePlatform = 'ios' | 'android' | 'web';

/** Aparelhos que recebem push do usuário logado (`/users/me/devices`). */
export const deviceApi = {
  async register(token: string, platform: DevicePlatform): Promise<void> {
    await apiRequest<void>('/users/me/devices', { method: 'POST', body: { token, platform } });
  },

  async unregister(token: string): Promise<void> {
    await apiRequest<void>('/users/me/devices', { method: 'DELETE', query: { token } });
  },
};

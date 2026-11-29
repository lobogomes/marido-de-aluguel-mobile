import { Platform } from 'react-native';
import { ApiAddress, ApiUserProfile, SavedAddress, SavedAddressInput, User } from '../../types';
import { apiRequest } from './apiClient';
import { userFromProfile } from './userMapper';

/** Dados da própria conta (`/users/me`). */
export const accountApi = {
  async updateProfile(data: { name: string; phone: string }): Promise<User> {
    return userFromProfile(await apiRequest<ApiUserProfile>('/users/me', { method: 'PUT', body: data }));
  },

  async updatePreferences(prefs: { notifyPush: boolean; notifyEmail: boolean }): Promise<User> {
    return userFromProfile(await apiRequest<ApiUserProfile>('/users/me/preferences', { method: 'PUT', body: prefs }));
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiRequest<void>('/users/me/password', { method: 'POST', body: { currentPassword, newPassword } });
  },

  /** Exclusão definitiva (confirmada com a senha). */
  async deleteAccount(password: string): Promise<void> {
    await apiRequest<void>('/users/me/delete', { method: 'POST', body: { password } });
  },

  /** [uri] é a foto já reduzida no aparelho (JPEG). O servidor ainda valida e regrava. */
  async uploadAvatar(uri: string): Promise<User> {
    const form = new FormData();
    if (Platform.OS === 'web') {
      form.append('file', await (await fetch(uri)).blob(), 'avatar.jpg');
    } else {
      // No React Native, o FormData aceita { uri, name, type } e lê o arquivo do aparelho.
      form.append('file', { uri, name: 'avatar.jpg', type: 'image/jpeg' } as unknown as Blob);
    }
    return userFromProfile(await apiRequest<ApiUserProfile>('/users/me/avatar', { method: 'POST', body: form }));
  },

  async removeAvatar(): Promise<User> {
    return userFromProfile(await apiRequest<ApiUserProfile>('/users/me/avatar', { method: 'DELETE' }));
  },
};

export function addressFromApi(a: ApiAddress): SavedAddress {
  return {
    id: a.id,
    label: a.label,
    street: a.street,
    complement: a.complement ?? undefined,
    district: a.district ?? undefined,
    city: a.city,
    state: a.state,
    zipCode: a.zipCode ?? undefined,
    isDefault: a.isDefault,
  };
}

/** "Rua das Flores, 123 - apto 4, Centro, São Paulo/SP": o texto que vai no agendamento. */
export function formatAddress(a: Pick<SavedAddress, 'street' | 'complement' | 'district' | 'city' | 'state'>): string {
  const first = a.complement ? `${a.street} - ${a.complement}` : a.street;
  return [first, a.district, `${a.city}/${a.state}`].filter(Boolean).join(', ');
}

export const addressApi = {
  async list(): Promise<SavedAddress[]> {
    return (await apiRequest<ApiAddress[]>('/users/me/addresses')).map(addressFromApi);
  },

  async save(input: SavedAddressInput, id?: string): Promise<SavedAddress> {
    const body = { ...input, complement: input.complement || null, district: input.district || null, zipCode: input.zipCode || null };
    const saved = id
      ? await apiRequest<ApiAddress>(`/users/me/addresses/${id}`, { method: 'PUT', body })
      : await apiRequest<ApiAddress>('/users/me/addresses', { method: 'POST', body });
    return addressFromApi(saved);
  },

  async remove(id: string): Promise<void> {
    await apiRequest<void>(`/users/me/addresses/${id}`, { method: 'DELETE' });
  },
};

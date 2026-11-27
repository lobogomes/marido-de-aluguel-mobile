import { ApiRegisterResponse, ApiUserProfile, User, UserType } from '../../types';
import { apiRequest } from './apiClient';
import { userFromProfile, userTypeToApi } from './userMapper';

export type RegisterData = {
  name: string;
  email: string;
  phone: string;
  password: string;
  type: UserType;
  services?: string[];
};

export const authApi = {
  /** Cria a conta. Não devolve token: o login segue o fluxo OAuth2. */
  register(data: RegisterData): Promise<ApiRegisterResponse> {
    return apiRequest<ApiRegisterResponse>('/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        type: userTypeToApi(data.type),
      },
    });
  },

  async getCurrentUser(): Promise<User> {
    return userFromProfile(await apiRequest<ApiUserProfile>('/users/me'));
  },
};

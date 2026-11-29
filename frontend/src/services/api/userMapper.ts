import { ApiRegisterResponse, ApiUserProfile, ApiUserType, User, UserType } from '../../types';

// A API usa inglês maiúsculo; o app, português. A conversão fica só nesta camada.
const USER_TYPE_FROM_API = {
  CLIENT: 'cliente',
  PROVIDER: 'prestador',
} as const satisfies Record<ApiUserType, UserType>;

const USER_TYPE_TO_API = {
  cliente: 'CLIENT',
  prestador: 'PROVIDER',
} as const satisfies Record<UserType, ApiUserType>;

export const userTypeToApi = (type: UserType): ApiUserType => USER_TYPE_TO_API[type];

export function userFromProfile(profile: ApiUserProfile): User {
  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    type: USER_TYPE_FROM_API[profile.type],
    avatar: profile.avatarUrl ?? undefined,
    notifyPush: profile.notifyPush,
    notifyEmail: profile.notifyEmail,
  };
}

export function userFromRegister(response: ApiRegisterResponse): Pick<User, 'id' | 'name' | 'email' | 'type'> {
  return {
    id: response.userId,
    name: response.name,
    email: response.email,
    type: USER_TYPE_FROM_API[response.userType],
  };
}

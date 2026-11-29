import { userFromProfile, userFromRegister, userTypeToApi } from '../userMapper';

describe('userMapper', () => {
  it('converte o tipo do app para o da API', () => {
    expect(userTypeToApi('cliente')).toBe('CLIENT');
    expect(userTypeToApi('prestador')).toBe('PROVIDER');
  });

  it('converte o perfil da API para o User do app', () => {
    const user = userFromProfile({
      id: 'u1',
      name: 'Maria',
      email: 'maria@email.com',
      phone: '11999999999',
      type: 'PROVIDER',
      avatarUrl: null,
      notifyPush: true,
      notifyEmail: false,
      createdAt: '2026-11-26T10:00:00',
    });

    expect(user).toEqual({
      id: 'u1',
      name: 'Maria',
      email: 'maria@email.com',
      phone: '11999999999',
      type: 'prestador',
      avatar: undefined,
      notifyPush: true,
      notifyEmail: false,
    });
  });

  it('converte a resposta de cadastro', () => {
    expect(userFromRegister({ userId: 'u2', name: 'João', email: 'j@email.com', userType: 'CLIENT' })).toEqual({
      id: 'u2',
      name: 'João',
      email: 'j@email.com',
      type: 'cliente',
    });
  });
});

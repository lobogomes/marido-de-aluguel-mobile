import { User } from '../types';
import { ApiError } from './api/apiClient';
import { authApi, RegisterData } from './api/authApi';
import { oauthClient } from './api/oauthClient';
import { tokenStorage } from './api/tokenStorage';

/** Ao abrir o app: se há token salvo e ele ainda vale (ou renova), devolve o usuário. */
export async function restoreSession(): Promise<User | null> {
  if (!(await tokenStorage.get())) return null;

  try {
    return await authApi.getCurrentUser();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) await tokenStorage.clear();
    // Sem conexão: mantém os tokens, mas não sabemos quem é o usuário agora.
    return null;
  }
}

/** Login OAuth2 (authorization_code + PKCE) no navegador do sistema. */
export async function signIn(): Promise<User> {
  await tokenStorage.set(await oauthClient.signIn());

  try {
    return await authApi.getCurrentUser();
  } catch (error) {
    await tokenStorage.clear();
    throw error;
  }
}

/** Cria a conta e já segue para o login (o cadastro não devolve token). */
export async function registerAndSignIn(data: RegisterData): Promise<User> {
  await authApi.register(data);
  return signIn();
}

export async function signOut(): Promise<void> {
  await tokenStorage.clear();
}

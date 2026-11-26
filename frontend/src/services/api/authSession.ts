import { isTokenRejected, oauthClient } from './oauthClient';
import { tokenStorage } from './tokenStorage';

let inFlight: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const stored = await tokenStorage.get();
  if (!stored?.refreshToken) return false;

  try {
    await tokenStorage.set(await oauthClient.refresh(stored.refreshToken));
    return true;
  } catch (error) {
    // Servidor recusou (expirado, revogado, já usado): a sessão acabou.
    // Falha de rede não apaga os tokens: o usuário pode tentar de novo quando voltar a conexão.
    if (isTokenRejected(error)) await tokenStorage.clear();
    return false;
  }
}

/**
 * Renova a sessão com o refresh token. Chamadas simultâneas compartilham a mesma renovação,
 * porque o refresh token é de uso único (rotação) e uma segunda tentativa o invalidaria.
 */
export function refreshSession(): Promise<boolean> {
  inFlight ??= doRefresh().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

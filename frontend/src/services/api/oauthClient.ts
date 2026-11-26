import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { TokenSet } from '../../types';
import { apiConfig } from './apiConfig';

// Na web, fecha a janela de login ao voltar para o app.
WebBrowser.maybeCompleteAuthSession();

/** O usuário fechou a tela de login sem concluir. */
export class AuthCancelledError extends Error {
  constructor() {
    super('Login cancelado');
  }
}

const discovery: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: `${apiConfig.authUrl}/oauth2/authorize`,
  tokenEndpoint: `${apiConfig.authUrl}/oauth2/token`,
};

function toTokenSet(response: AuthSession.TokenResponse, fallbackRefresh: string | null = null): TokenSet {
  return {
    accessToken: response.accessToken,
    // O servidor rotaciona o refresh token: guardar sempre o novo.
    refreshToken: response.refreshToken ?? fallbackRefresh,
  };
}

export const oauthClient = {
  /**
   * Fluxo authorization_code + PKCE: abre o navegador do sistema na tela de login do servidor.
   * A senha nunca passa pelo app.
   */
  async signIn(): Promise<TokenSet> {
    const redirectUri = AuthSession.makeRedirectUri({
      scheme: apiConfig.redirectScheme,
      path: apiConfig.redirectPath,
    });

    const request = new AuthSession.AuthRequest({
      clientId: apiConfig.clientId,
      redirectUri,
      scopes: [...apiConfig.scopes],
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
    });

    const result = await request.promptAsync(discovery);
    if (result.type !== 'success') throw new AuthCancelledError();

    const tokens = await AuthSession.exchangeCodeAsync(
      {
        clientId: apiConfig.clientId,
        code: result.params.code,
        redirectUri,
        extraParams: { code_verifier: request.codeVerifier ?? '' },
      },
      discovery,
    );
    return toTokenSet(tokens);
  },

  /** Troca o refresh token por um novo par de tokens. */
  async refresh(refreshToken: string): Promise<TokenSet> {
    const tokens = await AuthSession.refreshAsync(
      { clientId: apiConfig.clientId, refreshToken },
      discovery,
    );
    return toTokenSet(tokens, refreshToken);
  },
};

export const isTokenRejected = (error: unknown) => error instanceof AuthSession.TokenError;

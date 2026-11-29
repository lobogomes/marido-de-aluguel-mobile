import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { setSessionExpiredHandler } from './api/apiClient';
import { RegisterData } from './api/authApi';
import { registerAndSignIn, restoreSession, signIn, signOut } from './authFlow';

type AuthServiceType = {
  user: User | null;
  isLoading: boolean;
  /** Abre o login OAuth2 no navegador. Lança `AuthCancelledError` se o usuário desistir. */
  login: () => Promise<void>;
  /** Cria a conta e segue para o login OAuth2. Lança `ApiError` com `fieldErrors` se inválido. */
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthServiceType | null>(null);

export function AuthServiceProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // Começa carregando: primeiro tentamos restaurar a sessão salva.
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    restoreSession()
      .then(restored => active && setUser(restored))
      .finally(() => active && setIsLoading(false));

    // Renovação falhou em alguma chamada: encerra a sessão.
    setSessionExpiredHandler(() => setUser(null));
    return () => {
      active = false;
      setSessionExpiredHandler(null);
    };
  }, []);

  const authenticate = useCallback(async (action: () => Promise<User>) => {
    setIsLoading(true);
    try {
      setUser(await action());
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(() => authenticate(signIn), [authenticate]);

  const register = useCallback(
    (data: RegisterData) => authenticate(() => registerAndSignIn(data)),
    [authenticate],
  );

  const logout = useCallback(() => {
    setUser(null);
    void signOut();
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthService() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthService deve ser usado dentro de AuthServiceProvider');
  return ctx;
}

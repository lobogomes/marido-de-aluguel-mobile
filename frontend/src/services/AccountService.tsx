import React, { createContext, ReactNode, useCallback, useContext, useMemo } from 'react';
import { accountApi } from './api/accountApi';
import { useAuthService } from './AuthService';
import { usePushService } from './PushService';

type AccountServiceValue = {
  updateProfile: (data: { name: string; phone: string }) => Promise<void>;
  updatePreferences: (prefs: { notifyPush: boolean; notifyEmail: boolean }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  /** Exclui a conta e encerra a sessão neste aparelho. */
  deleteAccount: (password: string) => Promise<void>;
  /** [uri]: foto já recortada e reduzida (`pickAvatar`). */
  uploadAvatar: (uri: string) => Promise<void>;
  removeAvatar: () => Promise<void>;
};

const AccountContext = createContext<AccountServiceValue | null>(null);

/** Edição da própria conta. Cada alteração atualiza o usuário logado com o perfil devolvido pela API. */
export function AccountServiceProvider({ children }: { children: ReactNode }) {
  const { replaceUser, logout } = useAuthService();
  const { unregister } = usePushService();

  const updateProfile = useCallback(
    async (data: { name: string; phone: string }) => replaceUser(await accountApi.updateProfile(data)),
    [replaceUser],
  );
  const updatePreferences = useCallback(
    async (prefs: { notifyPush: boolean; notifyEmail: boolean }) => replaceUser(await accountApi.updatePreferences(prefs)),
    [replaceUser],
  );
  const changePassword = useCallback(
    (currentPassword: string, newPassword: string) => accountApi.changePassword(currentPassword, newPassword),
    [],
  );
  const deleteAccount = useCallback(
    async (password: string) => {
      await accountApi.deleteAccount(password);
      // O backend já apagou os aparelhos e as sessões; aqui só limpa o que ficou no app.
      await unregister();
      logout();
    },
    [logout, unregister],
  );
  const uploadAvatar = useCallback(async (uri: string) => replaceUser(await accountApi.uploadAvatar(uri)), [replaceUser]);
  const removeAvatar = useCallback(async () => replaceUser(await accountApi.removeAvatar()), [replaceUser]);

  const value = useMemo(
    () => ({ updateProfile, updatePreferences, changePassword, deleteAccount, uploadAvatar, removeAvatar }),
    [updateProfile, updatePreferences, changePassword, deleteAccount, uploadAvatar, removeAvatar],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccountService(): AccountServiceValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccountService deve ser usado dentro de AccountServiceProvider');
  return ctx;
}

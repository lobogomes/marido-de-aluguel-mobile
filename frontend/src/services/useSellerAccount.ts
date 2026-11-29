import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { SellerAccount } from '../types';
import { sellerAccountApi } from './api/sellerAccountApi';
import { errorMessage } from './errorMessage';

export type SellerAccountState = {
  account: SellerAccount | null;
  loading: boolean;
  busy: boolean;
  error: string | null;
  /** Abre a autorização do Mercado Pago; ao voltar para o app, confere o status. */
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  refresh: () => Promise<void>;
};

/**
 * Conta Mercado Pago do prestador. Sem ela o cliente não consegue pagar
 * (o pagamento é criado em nome do prestador e a comissão sai no split).
 */
export function useSellerAccount(): SellerAccountState {
  const [account, setAccount] = useState<SellerAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setAccount(await sellerAccountApi.status());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    // A autorização acontece no navegador; ao voltar ao app o status pode ter mudado.
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const connect = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      await WebBrowser.openBrowserAsync(await sellerAccountApi.connectUrl());
      await refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }, [refresh]);

  const disconnect = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      await sellerAccountApi.disconnect();
      await refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }, [refresh]);

  return { account, loading, busy, error, connect, disconnect, refresh };
}

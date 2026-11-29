import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Provider, ProviderOffer, ProviderOfferInput, ProviderProfileInput } from '../types';
import { providerProfileApi } from './api/providerProfileApi';
import { summarizeOffers } from './api/providerMapper';
import { useAuthService } from './AuthService';
import { errorMessage } from './errorMessage';

/**
 * `idle`: usuário não é prestador · `missing`: prestador ainda sem perfil (precisa completar)
 * · `ready`: perfil carregado.
 */
export type ProviderProfileStatus = 'idle' | 'loading' | 'missing' | 'ready' | 'error';

type ProviderProfileServiceValue = {
  profile: Provider | null;
  status: ProviderProfileStatus;
  error: string | null;
  reload: () => Promise<void>;
  /** Cria o perfil na primeira vez; depois atualiza. */
  saveProfile: (input: ProviderProfileInput) => Promise<Provider>;
  saveOffer: (input: ProviderOfferInput, id?: string) => Promise<ProviderOffer>;
  removeOffer: (id: string) => Promise<void>;
};

const ProviderProfileContext = createContext<ProviderProfileServiceValue | null>(null);

export function ProviderProfileServiceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthService();
  const isProvider = user?.type === 'prestador';

  const [profile, setProfile] = useState<Provider | null>(null);
  const [status, setStatus] = useState<ProviderProfileStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!isProvider) {
      setProfile(null);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    setError(null);
    try {
      const mine = await providerProfileApi.getMine();
      setProfile(mine);
      setStatus(mine ? 'ready' : 'missing');
    } catch (e) {
      setError(errorMessage(e));
      setStatus('error');
    }
  }, [isProvider]);

  // Recarrega ao entrar, sair ou trocar de conta.
  useEffect(() => {
    reload();
  }, [reload, user?.id]);

  const saveProfile = useCallback(
    async (input: ProviderProfileInput) => {
      const saved = profile ? await providerProfileApi.update(input) : await providerProfileApi.create(input);
      setProfile(saved);
      setStatus('ready');
      return saved;
    },
    [profile],
  );

  const saveOffer = useCallback(async (input: ProviderOfferInput, id?: string) => {
    const saved = id ? await providerProfileApi.updateOffer(id, input) : await providerProfileApi.addOffer(input);
    setProfile(prev => prev && withOffers(prev, id
      ? prev.offers.map(o => (o.id === id ? saved : o))
      : [...prev.offers, saved]));
    return saved;
  }, []);

  const removeOffer = useCallback(async (id: string) => {
    await providerProfileApi.removeOffer(id);
    setProfile(prev => prev && withOffers(prev, prev.offers.filter(o => o.id !== id)));
  }, []);

  const value = useMemo(
    () => ({ profile, status, error, reload, saveProfile, saveOffer, removeOffer }),
    [profile, status, error, reload, saveProfile, saveOffer, removeOffer],
  );

  return <ProviderProfileContext.Provider value={value}>{children}</ProviderProfileContext.Provider>;
}

/** Mantém `services`, `serviceCategories` e `priceRange` coerentes com a lista de serviços. */
function withOffers(provider: Provider, offers: ProviderOffer[]): Provider {
  return { ...provider, ...summarizeOffers(offers) };
}

export function useProviderProfileService(): ProviderProfileServiceValue {
  const ctx = useContext(ProviderProfileContext);
  if (!ctx) throw new Error('useProviderProfileService deve ser usado dentro de ProviderProfileServiceProvider');
  return ctx;
}

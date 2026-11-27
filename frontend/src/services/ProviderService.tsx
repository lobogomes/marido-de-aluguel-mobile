import React, { createContext, ReactNode, useCallback, useContext, useMemo, useRef } from 'react';
import { Page, Provider, ProviderSearchParams, Review } from '../types';
import { providerApi } from './api/providerApi';
import { useLocationService } from './LocationService';

type ProviderServiceValue = {
  /** Busca no backend; a localização do usuário entra automaticamente quando disponível. */
  search: (params: Omit<ProviderSearchParams, 'coords'>) => Promise<Page<Provider>>;
  /** Devolve o prestador já carregado em alguma busca, sem ir à API. */
  getCached: (id: string) => Provider | undefined;
  getProvider: (id: string) => Promise<Provider>;
  getReviews: (id: string, page?: number) => Promise<Page<Review>>;
};

const ProviderContext = createContext<ProviderServiceValue | null>(null);

export function ProviderServiceProvider({ children }: { children: ReactNode }) {
  const { coords } = useLocationService();
  const cache = useRef(new Map<string, Provider>());

  const remember = useCallback((provider: Provider) => {
    cache.current.set(provider.id, provider);
    return provider;
  }, []);

  const search = useCallback<ProviderServiceValue['search']>(
    async params => {
      const page = await providerApi.search({ ...params, coords });
      page.items.forEach(remember);
      return page;
    },
    [coords, remember],
  );

  const getCached = useCallback((id: string) => cache.current.get(id), []);

  const getProvider = useCallback(
    async (id: string) => remember(await providerApi.get(id, coords)),
    [coords, remember],
  );

  const getReviews = useCallback((id: string, page = 0) => providerApi.reviews(id, page), []);

  const value = useMemo(
    () => ({ search, getCached, getProvider, getReviews }),
    [search, getCached, getProvider, getReviews],
  );

  return <ProviderContext.Provider value={value}>{children}</ProviderContext.Provider>;
}

export function useProviderService(): ProviderServiceValue {
  const ctx = useContext(ProviderContext);
  if (!ctx) throw new Error('useProviderService deve ser usado dentro de ProviderServiceProvider');
  return ctx;
}

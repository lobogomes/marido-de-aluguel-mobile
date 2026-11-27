import { useCallback, useEffect, useRef, useState } from 'react';
import { Provider } from '../types';
import { errorMessage } from './errorMessage';
import { useLocationService } from './LocationService';
import { useProviderService } from './ProviderService';

export type ProviderSearchFilters = {
  categoryId?: string | null;
  radiusKm?: number;
  size?: number;
};

export type ProviderSearchState = {
  providers: Provider[];
  totalItems: number;
  loading: boolean;
  loadingMore: boolean;
  refreshing: boolean;
  error: string | null;
  hasMore: boolean;
  reload: () => Promise<void>;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
};

/**
 * Lista paginada de prestadores (rolagem infinita + puxar para atualizar).
 * Espera a resposta da permissão de localização para não buscar duas vezes.
 */
export function useProviderSearch({ categoryId, radiusKm, size }: ProviderSearchFilters = {}): ProviderSearchState {
  const { search } = useProviderService();
  const { status: locationStatus } = useLocationService();

  const [providers, setProviders] = useState<Provider[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Descarta respostas de buscas antigas (ex.: trocou de categoria antes da anterior voltar).
  const requestId = useRef(0);

  const fetchFirstPage = useCallback(
    async (mode: 'loading' | 'refreshing') => {
      const id = ++requestId.current;
      mode === 'loading' ? setLoading(true) : setRefreshing(true);
      setError(null);
      try {
        const result = await search({ categoryId, radiusKm, page: 0, size });
        if (id !== requestId.current) return;
        setProviders(result.items);
        setTotalItems(result.totalItems);
        setPage(0);
        setHasMore(result.hasMore);
      } catch (e) {
        if (id === requestId.current) setError(errorMessage(e));
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [search, categoryId, radiusKm, size],
  );

  const reload = useCallback(() => fetchFirstPage('loading'), [fetchFirstPage]);
  const refresh = useCallback(() => fetchFirstPage('refreshing'), [fetchFirstPage]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || loadingMore || refreshing) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const result = await search({ categoryId, radiusKm, page: page + 1, size });
      if (id !== requestId.current) return;
      setProviders(prev => [...prev, ...result.items.filter(p => !prev.some(q => q.id === p.id))]);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (e) {
      if (id === requestId.current) setError(errorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, loading, loadingMore, refreshing, search, categoryId, radiusKm, page, size]);

  useEffect(() => {
    if (locationStatus === 'loading') return;
    reload();
  }, [locationStatus, reload]);

  return { providers, totalItems, loading, loadingMore, refreshing, error, hasMore, reload, refresh, loadMore };
}

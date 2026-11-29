import { useCallback, useEffect, useRef, useState } from 'react';
import { Page } from '../types';
import { errorMessage } from './errorMessage';

export type PaginatedListState<T> = {
  items: T[];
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

type Options = {
  /** `false` adia a primeira carga (ex.: esperando a permissão de localização). */
  enabled?: boolean;
};

/**
 * Lista paginada com rolagem infinita e puxar para atualizar.
 * Recarrega da página 0 sempre que [fetchPage] muda — memorize-a com `useCallback`
 * e coloque nas dependências tudo o que muda o resultado (filtros, versão dos dados).
 */
export function usePaginatedList<T extends { id: string }>(
  fetchPage: (page: number) => Promise<Page<T>>,
  { enabled = true }: Options = {},
): PaginatedListState<T> {
  const [items, setItems] = useState<T[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Descarta respostas de cargas antigas (ex.: trocou o filtro antes da anterior voltar).
  const requestId = useRef(0);

  const fetchFirstPage = useCallback(
    async (mode: 'loading' | 'refreshing') => {
      const id = ++requestId.current;
      mode === 'loading' ? setLoading(true) : setRefreshing(true);
      setError(null);
      try {
        const result = await fetchPage(0);
        if (id !== requestId.current) return;
        setItems(result.items);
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
    [fetchPage],
  );

  const reload = useCallback(() => fetchFirstPage('loading'), [fetchFirstPage]);
  const refresh = useCallback(() => fetchFirstPage('refreshing'), [fetchFirstPage]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || loadingMore || refreshing) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const result = await fetchPage(page + 1);
      if (id !== requestId.current) return;
      // Um item novo no topo empurra os outros: a próxima página pode repetir o último já carregado.
      setItems(prev => [...prev, ...result.items.filter(item => !prev.some(p => p.id === item.id))]);
      setTotalItems(result.totalItems);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (e) {
      if (id === requestId.current) setError(errorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, loading, loadingMore, refreshing, fetchPage, page]);

  useEffect(() => {
    if (!enabled) return;
    reload();
  }, [enabled, reload]);

  return { items, totalItems, loading, loadingMore, refreshing, error, hasMore, reload, refresh, loadMore };
}

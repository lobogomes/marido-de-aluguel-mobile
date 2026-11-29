import { useCallback } from 'react';
import { Provider } from '../types';
import { useLocationService } from './LocationService';
import { useProviderService } from './ProviderService';
import { PaginatedListState, usePaginatedList } from './usePaginatedList';

export type ProviderSearchFilters = {
  categoryId?: string | null;
  radiusKm?: number;
  size?: number;
};

export type ProviderSearchState = Omit<PaginatedListState<Provider>, 'items'> & {
  providers: Provider[];
};

/**
 * Lista paginada de prestadores (rolagem infinita + puxar para atualizar).
 * Espera a resposta da permissão de localização para não buscar duas vezes.
 */
export function useProviderSearch({ categoryId, radiusKm, size }: ProviderSearchFilters = {}): ProviderSearchState {
  const { search } = useProviderService();
  const { status: locationStatus } = useLocationService();

  const fetchPage = useCallback(
    (page: number) => search({ categoryId, radiusKm, page, size }),
    [search, categoryId, radiusKm, size],
  );

  const { items, ...state } = usePaginatedList(fetchPage, { enabled: locationStatus !== 'loading' });
  return { providers: items, ...state };
}

import { ApiPage, Page } from '../../types';

export const DEFAULT_PAGE_SIZE = 20;

/** Converte o `PageResponse` do backend para o formato de página do app. */
export function pageFromApi<A, T>(page: ApiPage<A>, map: (item: A) => T): Page<T> {
  return {
    items: page.content.map(map),
    page: page.page,
    totalItems: page.totalElements,
    hasMore: !page.last,
  };
}

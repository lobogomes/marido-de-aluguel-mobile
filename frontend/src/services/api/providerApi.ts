import { ApiPage, ApiProvider, ApiReview, Page, Provider, ProviderSearchParams, Review } from '../../types';
import { apiRequest } from './apiClient';
import { pageFromApi } from './pageMapper';
import { providerFromApi, reviewFromApi } from './providerMapper';

export const DEFAULT_PAGE_SIZE = 20;

export const providerApi = {
  /** Sem coordenadas, o backend lista todos os disponíveis (sem filtro de raio). */
  async search({ categoryId, coords, radiusKm, page = 0, size = DEFAULT_PAGE_SIZE }: ProviderSearchParams): Promise<Page<Provider>> {
    const data = await apiRequest<ApiPage<ApiProvider>>('/providers', {
      auth: false,
      query: {
        latitude: coords?.lat,
        longitude: coords?.lng,
        radiusKm: coords ? radiusKm : undefined,
        categoryId: categoryId || undefined,
        page,
        size,
      },
    });
    return pageFromApi(data, p => providerFromApi(p, coords));
  },

  async get(id: string, coords?: ProviderSearchParams['coords']): Promise<Provider> {
    return providerFromApi(await apiRequest<ApiProvider>(`/providers/${id}`, { auth: false }), coords);
  },

  async reviews(id: string, page = 0, size = DEFAULT_PAGE_SIZE): Promise<Page<Review>> {
    const data = await apiRequest<ApiPage<ApiReview>>(`/providers/${id}/reviews`, {
      auth: false,
      query: { page, size },
    });
    return pageFromApi(data, reviewFromApi);
  },
};

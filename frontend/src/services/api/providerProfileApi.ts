import { ApiProvider, ApiProviderService, Provider, ProviderOffer, ProviderOfferInput, ProviderProfileInput } from '../../types';
import { ApiError, apiRequest } from './apiClient';
import { offerFromApi, offerToApi, profileToApi, providerFromApi } from './providerMapper';

/** Perfil e serviços do prestador logado (`/providers/me`). */
export const providerProfileApi = {
  /** `null` quando o prestador ainda não criou o perfil (a API responde `404`). */
  async getMine(): Promise<Provider | null> {
    try {
      return providerFromApi(await apiRequest<ApiProvider>('/providers/me'));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },

  async create(input: ProviderProfileInput): Promise<Provider> {
    return providerFromApi(await apiRequest<ApiProvider>('/providers/me', { method: 'POST', body: profileToApi(input) }));
  },

  async update(input: ProviderProfileInput): Promise<Provider> {
    return providerFromApi(await apiRequest<ApiProvider>('/providers/me', { method: 'PUT', body: profileToApi(input) }));
  },

  async addOffer(input: ProviderOfferInput): Promise<ProviderOffer> {
    return offerFromApi(
      await apiRequest<ApiProviderService>('/providers/me/services', { method: 'POST', body: offerToApi(input) }),
    );
  },

  async updateOffer(id: string, input: ProviderOfferInput): Promise<ProviderOffer> {
    return offerFromApi(
      await apiRequest<ApiProviderService>(`/providers/me/services/${id}`, { method: 'PUT', body: offerToApi(input) }),
    );
  },

  async removeOffer(id: string): Promise<void> {
    await apiRequest<void>(`/providers/me/services/${id}`, { method: 'DELETE' });
  },
};

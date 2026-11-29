import { ApiError, apiRequest } from '../apiClient';
import { providerProfileApi } from '../providerProfileApi';
import { summarizeOffers } from '../providerMapper';
import { ApiProvider } from '../../../types';

jest.mock('../apiClient', () => {
  const actual = jest.requireActual('../apiClient');
  return { ApiError: actual.ApiError, apiRequest: jest.fn() };
});
const request = apiRequest as jest.MockedFunction<typeof apiRequest>;

const apiProvider: ApiProvider = {
  id: 'p1', name: 'Carlos', avatarUrl: null, bio: 'Eletricista', responseTime: null, completedJobs: 0,
  verified: false, available: true, acceptingBookings: false, rating: 0, reviewCount: 0, latitude: -23.5, longitude: -46.6,
  services: [{ id: 7, categoryId: 1, categoryName: 'Elétrica', serviceName: 'Tomadas', priceMin: 80, priceMax: null }],
};

beforeEach(() => jest.clearAllMocks());

describe('providerProfileApi.getMine', () => {
  it('converte o perfil com os serviços', async () => {
    request.mockResolvedValue(apiProvider);

    const profile = await providerProfileApi.getMine();

    expect(request).toHaveBeenCalledWith('/providers/me');
    expect(profile?.offers).toEqual([
      { id: '7', categoryId: '1', categoryName: 'Elétrica', name: 'Tomadas', priceMin: 80, priceMax: undefined },
    ]);
    expect(profile?.location).toEqual({ lat: -23.5, lng: -46.6 });
    expect(profile?.responseTime).toBe('');
    expect(profile?.acceptingBookings).toBe(false);
  });

  it('sem perfil (404) devolve null', async () => {
    request.mockRejectedValue(new ApiError(404, 'Provider profile not found'));

    await expect(providerProfileApi.getMine()).resolves.toBeNull();
  });

  it('outros erros sobem', async () => {
    request.mockRejectedValue(new ApiError(0, 'Sem conexão com o servidor.'));

    await expect(providerProfileApi.getMine()).rejects.toThrow('Sem conexão');
  });
});

describe('providerProfileApi escrita', () => {
  it('cria o perfil limpando textos vazios e enviando coordenadas', async () => {
    request.mockResolvedValue(apiProvider);

    await providerProfileApi.create({ bio: '  ', responseTime: 'até 1h', location: { lat: 1, lng: 2 }, available: true });

    expect(request).toHaveBeenCalledWith('/providers/me', {
      method: 'POST',
      body: { bio: null, responseTime: 'até 1h', latitude: 1, longitude: 2, available: true },
    });
  });

  it('atualiza sem localização', async () => {
    request.mockResolvedValue(apiProvider);

    await providerProfileApi.update({ bio: 'x', responseTime: '', location: null, available: false });

    expect(request).toHaveBeenCalledWith('/providers/me', {
      method: 'PUT',
      body: { bio: 'x', responseTime: null, latitude: null, longitude: null, available: false },
    });
  });

  it('serviço vai com categoria numérica e preço ausente como null', async () => {
    request.mockResolvedValue(apiProvider.services[0]);

    await providerProfileApi.addOffer({ categoryId: '1', name: ' Tomadas ', priceMin: 80 });
    await providerProfileApi.updateOffer('7', { categoryId: '2', name: 'Chuveiro' });
    request.mockResolvedValue(undefined);
    await providerProfileApi.removeOffer('7');

    expect(request).toHaveBeenNthCalledWith(1, '/providers/me/services', {
      method: 'POST',
      body: { categoryId: 1, serviceName: 'Tomadas', priceMin: 80, priceMax: null },
    });
    expect(request).toHaveBeenNthCalledWith(2, '/providers/me/services/7', {
      method: 'PUT',
      body: { categoryId: 2, serviceName: 'Chuveiro', priceMin: null, priceMax: null },
    });
    expect(request).toHaveBeenNthCalledWith(3, '/providers/me/services/7', { method: 'DELETE' });
  });
});

describe('summarizeOffers', () => {
  it('deriva nomes, categorias únicas e faixa de preço', () => {
    const summary = summarizeOffers([
      { id: '1', categoryId: '1', categoryName: 'A', name: 'Tomadas', priceMin: 80, priceMax: 150 },
      { id: '2', categoryId: '1', categoryName: 'A', name: 'Chuveiro', priceMin: 120 },
      { id: '3', categoryId: '2', categoryName: 'B', name: 'Pia' },
    ]);

    expect(summary.services).toEqual(['Tomadas', 'Chuveiro', 'Pia']);
    expect(summary.serviceCategories).toEqual(['1', '2']);
    expect(summary.priceRange).toEqual({ min: 80, max: 150 });
  });
});

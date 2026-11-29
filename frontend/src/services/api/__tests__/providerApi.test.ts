import { apiRequest } from '../apiClient';
import { categoryApi } from '../categoryApi';
import { providerApi } from '../providerApi';
import { ApiPage, ApiProvider } from '../../../types';

jest.mock('../apiClient', () => ({ apiRequest: jest.fn() }));
const request = apiRequest as jest.MockedFunction<typeof apiRequest>;

const apiProvider: ApiProvider = {
  id: 'p1',
  name: 'Carlos Silva',
  avatarUrl: null,
  bio: null,
  responseTime: null,
  completedJobs: 10,
  verified: true,
  available: true,
  acceptingBookings: true,
  rating: 4.5,
  reviewCount: 3,
  latitude: -23.55,
  longitude: -46.63,
  services: [
    { id: 1, categoryId: 1, categoryName: 'Elétrica', serviceName: 'Tomadas', priceMin: 80, priceMax: 150 },
    { id: 2, categoryId: 1, categoryName: 'Elétrica', serviceName: 'Chuveiro', priceMin: 120, priceMax: null },
  ],
};

const page = (content: ApiProvider[], last = true): ApiPage<ApiProvider> => ({
  content, page: 0, size: 20, totalElements: content.length, totalPages: 1, last,
});

beforeEach(() => jest.clearAllMocks());

describe('providerApi.search', () => {
  it('envia coordenadas, raio e categoria como rota pública', async () => {
    request.mockResolvedValue(page([apiProvider]));

    await providerApi.search({ categoryId: '3', coords: { lat: -23.5, lng: -46.6 }, radiusKm: 10, page: 1 });

    expect(request).toHaveBeenCalledWith('/providers', {
      auth: false,
      query: { latitude: -23.5, longitude: -46.6, radiusKm: 10, categoryId: '3', page: 1, size: 20 },
    });
  });

  it('sem localização não envia coordenadas nem raio', async () => {
    request.mockResolvedValue(page([]));

    await providerApi.search({ categoryId: null, radiusKm: 10 });

    expect(request.mock.calls[0][1]?.query).toMatchObject({
      latitude: undefined, longitude: undefined, radiusKm: undefined, categoryId: undefined,
    });
  });

  it('converte para o formato do app e calcula a distância', async () => {
    request.mockResolvedValue(page([apiProvider], false));

    const result = await providerApi.search({ coords: { lat: -23.55, lng: -46.64 } });

    expect(result.hasMore).toBe(true);
    const p = result.items[0]!;
    expect(p).toMatchObject({
      id: 'p1',
      avatar: undefined,
      bio: '',
      responseTime: '',
      services: ['Tomadas', 'Chuveiro'],
      serviceCategories: ['1'],
      priceRange: { min: 80, max: 150 },
      acceptingBookings: true,
    });
    expect(p.distance).toBeGreaterThan(0.9);
    expect(p.distance).toBeLessThan(1.1);
  });
});

describe('providerApi.reviews', () => {
  it('converte avaliações e usa só a data', async () => {
    request.mockResolvedValue({
      content: [{ id: 'r1', bookingId: 'b', clientId: 'c', clientName: 'Ana', providerId: 'p1', rating: 5, comment: null, createdAt: '2026-11-20T10:00:00' }],
      page: 0, size: 20, totalElements: 1, totalPages: 1, last: true,
    });

    const result = await providerApi.reviews('p1');

    expect(request).toHaveBeenCalledWith('/providers/p1/reviews', { auth: false, query: { page: 0, size: 20 } });
    expect(result.items[0]).toEqual({ id: 'r1', clientName: 'Ana', rating: 5, comment: '', date: '2026-11-20' });
  });
});

describe('categoryApi', () => {
  it('usa o id numérico da API como texto', async () => {
    request.mockResolvedValue([{ id: 7, name: 'Pintura', icon: 'color-palette', color: '#9B59B6', description: null }]);

    await expect(categoryApi.list()).resolves.toEqual([
      { id: '7', name: 'Pintura', icon: 'color-palette', color: '#9B59B6', description: '' },
    ]);
    expect(request).toHaveBeenCalledWith('/categories', { auth: false });
  });
});

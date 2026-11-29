import { apiRequest } from '../apiClient';
import { bookingApi } from '../bookingApi';
import { ApiBooking, ApiPage, NewBookingData } from '../../../types';

jest.mock('../apiClient', () => ({ apiRequest: jest.fn() }));
const request = apiRequest as jest.MockedFunction<typeof apiRequest>;

const apiBooking: ApiBooking = {
  id: 'b1',
  clientId: 'u1',
  clientName: 'Ana',
  providerId: 'p1',
  providerName: 'Carlos Silva',
  providerAvatarUrl: null,
  categoryId: null,
  categoryName: null,
  service: 'Trocar chuveiro',
  urgency: 'URGENT',
  status: 'IN_PROGRESS',
  scheduledDate: '2026-12-01',
  scheduledTime: '14:30:00',
  address: null,
  latitude: null,
  longitude: null,
  description: null,
  estimatedPrice: 150,
  finalPrice: null,
  paid: false,
  createdAt: '2026-11-29T10:00:00',
};

const page = (content: ApiBooking[]): ApiPage<ApiBooking> => ({
  content, page: 0, size: 20, totalElements: content.length, totalPages: 1, last: true,
});

beforeEach(() => jest.clearAllMocks());

describe('bookingApi.create', () => {
  const data: NewBookingData = {
    providerId: 'p1',
    service: 'Trocar chuveiro',
    urgency: 'emergencia',
    scheduledDate: '2026-12-01',
    scheduledTime: '09:00',
    address: '  ',
    description: 'Chuveiro queimou',
    estimatedPrice: 230,
  };

  it('converte para o formato da API e omite campos vazios', async () => {
    request.mockResolvedValue(apiBooking);

    await bookingApi.create(data);

    expect(request).toHaveBeenCalledWith('/bookings', {
      method: 'POST',
      body: {
        providerId: 'p1',
        service: 'Trocar chuveiro',
        urgency: 'EMERGENCY',
        scheduledDate: '2026-12-01',
        scheduledTime: '09:00',
        address: undefined,
        description: 'Chuveiro queimou',
        estimatedPrice: 230,
      },
    });
  });

  it('não envia preço estimado zerado', async () => {
    request.mockResolvedValue(apiBooking);

    await bookingApi.create({ ...data, estimatedPrice: 0 });

    expect(request.mock.calls[0][1]?.body).toEqual(expect.objectContaining({ estimatedPrice: undefined }));
  });
});

describe('bookingApi.listMine', () => {
  it('junta os status em inglês separados por vírgula', async () => {
    request.mockResolvedValue(page([]));

    await bookingApi.listMine({ statuses: ['pendente', 'confirmado', 'em_andamento'], page: 2 });

    expect(request).toHaveBeenCalledWith('/bookings/client', {
      query: { status: 'PENDING,CONFIRMED,IN_PROGRESS', page: 2, size: 20 },
    });
  });

  it('sem status não manda o filtro', async () => {
    request.mockResolvedValue(page([]));

    await bookingApi.listMine();

    expect(request.mock.calls[0][1]?.query).toEqual({ status: undefined, page: 0, size: 20 });
  });

  it('converte a resposta para o formato do app', async () => {
    request.mockResolvedValue(page([apiBooking]));

    const result = await bookingApi.listMine();

    expect(result.items[0]).toEqual({
      id: 'b1',
      provider: { id: 'p1', name: 'Carlos Silva', avatar: undefined },
      clientId: 'u1',
      service: 'Trocar chuveiro',
      urgency: 'urgente',
      status: 'em_andamento',
      scheduledDate: '2026-12-01',
      scheduledTime: '14:30',
      address: '',
      description: '',
      estimatedPrice: 150,
      finalPrice: undefined,
      createdAt: '2026-11-29T10:00:00',
      paid: false,
    });
    expect(result.hasMore).toBe(false);
  });

  it('data e horário nulos viram vazio (a combinar)', async () => {
    request.mockResolvedValue(page([{ ...apiBooking, scheduledDate: null, scheduledTime: null }]));

    const [booking] = (await bookingApi.listMine()).items;

    expect(booking.scheduledDate).toBe('');
    expect(booking.scheduledTime).toBe('');
  });
});

describe('bookingApi.get / cancel', () => {
  it('busca o detalhe autenticado', async () => {
    request.mockResolvedValue(apiBooking);

    await bookingApi.get('b1');

    expect(request).toHaveBeenCalledWith('/bookings/b1');
  });

  it('cancela via PATCH de status', async () => {
    request.mockResolvedValue({ ...apiBooking, status: 'CANCELLED' });

    const result = await bookingApi.cancel('b1');

    expect(request).toHaveBeenCalledWith('/bookings/b1/status', { method: 'PATCH', body: { status: 'CANCELLED' } });
    expect(result.status).toBe('cancelado');
  });
});

import { ApiBooking, ApiPage, Booking, BookingListParams, BookingScope, BookingStatus, NewBookingData, Page } from '../../types';
import { apiRequest } from './apiClient';
import { bookingFromApi, newBookingToApi } from './bookingMapper';
import { BOOKING_STATUS_TO_API } from './enumMaps';
import { DEFAULT_PAGE_SIZE, pageFromApi } from './pageMapper';

const LIST_PATH: Record<BookingScope, string> = {
  cliente: '/bookings/client',
  prestador: '/bookings/provider',
};

export const bookingApi = {
  async create(data: NewBookingData): Promise<Booking> {
    return bookingFromApi(await apiRequest<ApiBooking>('/bookings', { method: 'POST', body: newBookingToApi(data) }));
  },

  /** Pedidos feitos (cliente) ou recebidos (prestador), mais recentes primeiro. */
  async list(scope: BookingScope, { statuses, page = 0, size = DEFAULT_PAGE_SIZE }: BookingListParams = {}): Promise<Page<Booking>> {
    const data = await apiRequest<ApiPage<ApiBooking>>(LIST_PATH[scope], {
      query: {
        status: statuses?.length ? statuses.map(s => BOOKING_STATUS_TO_API[s]).join(',') : undefined,
        page,
        size,
      },
    });
    return pageFromApi(data, bookingFromApi);
  },

  async get(id: string): Promise<Booking> {
    return bookingFromApi(await apiRequest<ApiBooking>(`/bookings/${id}`));
  },

  /**
   * Transições permitidas pelo backend (senão `409`): ver `BookingStatusPolicy`.
   * [finalPrice] só ao concluir, e é obrigatório nesse caso.
   */
  async changeStatus(id: string, status: BookingStatus, finalPrice?: number): Promise<Booking> {
    return bookingFromApi(
      await apiRequest<ApiBooking>(`/bookings/${id}/status`, {
        method: 'PATCH',
        body: { status: BOOKING_STATUS_TO_API[status], finalPrice },
      }),
    );
  },
};

import { ApiBooking, ApiPage, Booking, BookingListParams, NewBookingData, Page } from '../../types';
import { apiRequest } from './apiClient';
import { bookingFromApi, newBookingToApi } from './bookingMapper';
import { BOOKING_STATUS_TO_API } from './enumMaps';
import { DEFAULT_PAGE_SIZE, pageFromApi } from './pageMapper';

export const bookingApi = {
  async create(data: NewBookingData): Promise<Booking> {
    return bookingFromApi(await apiRequest<ApiBooking>('/bookings', { method: 'POST', body: newBookingToApi(data) }));
  },

  /** Agendamentos do cliente logado, mais recentes primeiro. */
  async listMine({ statuses, page = 0, size = DEFAULT_PAGE_SIZE }: BookingListParams = {}): Promise<Page<Booking>> {
    const data = await apiRequest<ApiPage<ApiBooking>>('/bookings/client', {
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

  /** O backend só aceita cancelar pendentes ou confirmados (senão `409`). */
  async cancel(id: string): Promise<Booking> {
    return bookingFromApi(
      await apiRequest<ApiBooking>(`/bookings/${id}/status`, { method: 'PATCH', body: { status: 'CANCELLED' } }),
    );
  },
};

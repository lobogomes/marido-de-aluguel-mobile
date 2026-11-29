import React, { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { BookingServiceProvider, useBookingService } from '../BookingService';
import { useBookings } from '../useBookings';
import { useBookingStats } from '../useBookingStats';
import { bookingApi } from '../api/bookingApi';
import { Booking, BookingListParams, BookingScope, NewBookingData, Page } from '../../types';

jest.mock('../api/bookingApi', () => ({
  bookingApi: { create: jest.fn(), list: jest.fn(), get: jest.fn(), changeStatus: jest.fn() },
}));
const api = bookingApi as jest.Mocked<typeof bookingApi>;

const wrapper = ({ children }: { children: ReactNode }) => <BookingServiceProvider>{children}</BookingServiceProvider>;

const booking = (id: string, over: Partial<Booking> = {}) => ({ id, status: 'pendente', ...over }) as Booking;
const page = (items: Booking[], totalItems = items.length): Page<Booking> => ({ items, page: 0, totalItems, hasMore: false });
const ids = (items: Booking[]) => items.map(b => b.id);

beforeEach(() => {
  jest.clearAllMocks();
  api.list.mockResolvedValue(page([]));
});

describe('useBookings', () => {
  it('busca os status da aba no servidor, do lado pedido', async () => {
    api.list.mockResolvedValue(page([booking('a')]));

    const { result } = await renderHook(() => useBookings('cliente', ['pendente', 'confirmado']), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(api.list).toHaveBeenCalledWith('cliente', { statuses: ['pendente', 'confirmado'], page: 0, size: undefined });
    expect(ids(result.current.items)).toEqual(['a']);
  });

  it('prestador lista os pedidos recebidos', async () => {
    const { result } = await renderHook(() => useBookings('prestador', ['pendente']), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(api.list).toHaveBeenCalledWith('prestador', expect.objectContaining({ statuses: ['pendente'] }));
  });

  it('não busca de novo só porque recebeu um array novo com os mesmos status', async () => {
    const { result, rerender } = await renderHook(() => useBookings('cliente', ['concluido']), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await rerender({}); });

    expect(api.list).toHaveBeenCalledTimes(1);
  });

  it('recarrega a lista depois de mudar o status', async () => {
    api.list.mockResolvedValueOnce(page([booking('a')])).mockResolvedValueOnce(page([]));
    api.changeStatus.mockResolvedValue(booking('a', { status: 'cancelado' }));

    const { result } = await renderHook(
      () => ({ list: useBookings('cliente', ['pendente']), service: useBookingService() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.list.items).toHaveLength(1));

    await act(() => result.current.service.changeStatus('a', 'cancelado'));

    expect(api.changeStatus).toHaveBeenCalledWith('a', 'cancelado', undefined);
    await waitFor(() => expect(result.current.list.items).toHaveLength(0));
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it('concluir repassa o preço final', async () => {
    api.changeStatus.mockResolvedValue(booking('a', { status: 'concluido', finalPrice: 180 }));

    const { result } = await renderHook(() => useBookingService(), { wrapper });
    await act(() => result.current.changeStatus('a', 'concluido', 180));

    expect(api.changeStatus).toHaveBeenCalledWith('a', 'concluido', 180);
  });

  it('recarrega a lista depois de criar um agendamento', async () => {
    api.create.mockResolvedValue(booking('novo'));
    api.list.mockResolvedValueOnce(page([])).mockResolvedValueOnce(page([booking('novo')]));

    const { result } = await renderHook(
      () => ({ list: useBookings('cliente', ['pendente']), service: useBookingService() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.list.loading).toBe(false));

    await act(() => result.current.service.createBooking({ providerId: 'p1' } as NewBookingData));

    await waitFor(() => expect(ids(result.current.list.items)).toEqual(['novo']));
  });

  it('falha ao mudar o status não recarrega a lista', async () => {
    api.changeStatus.mockRejectedValue(new Error('409'));

    const { result } = await renderHook(
      () => ({ list: useBookings('cliente', ['pendente']), service: useBookingService() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.list.loading).toBe(false));

    await act(async () => {
      await expect(result.current.service.changeStatus('a', 'cancelado')).rejects.toThrow('409');
    });

    expect(api.list).toHaveBeenCalledTimes(1);
  });
});

describe('useBookingStats', () => {
  it('lê os totais da API sem trazer a lista', async () => {
    api.list.mockImplementation(async (_scope: BookingScope, params?: BookingListParams) =>
      page([], params?.statuses ? 3 : 7));

    const { result } = await renderHook(() => useBookingStats('prestador'), { wrapper });

    await waitFor(() => expect(result.current).toEqual({ total: 7, completed: 3 }));
    expect(api.list).toHaveBeenCalledWith('prestador', { size: 1 });
    expect(api.list).toHaveBeenCalledWith('prestador', { statuses: ['concluido'], size: 1 });
  });

  it('fica nulo se a API falhar', async () => {
    api.list.mockRejectedValue(new Error('offline'));

    const { result } = await renderHook(() => useBookingStats('cliente'), { wrapper });

    await waitFor(() => expect(api.list).toHaveBeenCalled());
    expect(result.current).toBeNull();
  });
});

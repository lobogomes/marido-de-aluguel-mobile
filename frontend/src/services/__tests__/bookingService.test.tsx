import React, { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { BookingServiceProvider, useBookingService } from '../BookingService';
import { useMyBookings } from '../useMyBookings';
import { useBookingStats } from '../useBookingStats';
import { bookingApi } from '../api/bookingApi';
import { Booking, NewBookingData, Page } from '../../types';

jest.mock('../api/bookingApi', () => ({
  bookingApi: { create: jest.fn(), listMine: jest.fn(), get: jest.fn(), cancel: jest.fn() },
}));
const api = bookingApi as jest.Mocked<typeof bookingApi>;

const wrapper = ({ children }: { children: ReactNode }) => <BookingServiceProvider>{children}</BookingServiceProvider>;

const booking = (id: string, over: Partial<Booking> = {}) => ({ id, status: 'pendente', ...over }) as Booking;
const page = (items: Booking[], totalItems = items.length): Page<Booking> => ({ items, page: 0, totalItems, hasMore: false });

beforeEach(() => {
  jest.clearAllMocks();
  api.listMine.mockResolvedValue(page([]));
});

describe('useMyBookings', () => {
  it('busca os status da aba no servidor', async () => {
    api.listMine.mockResolvedValue(page([booking('a')]));

    const { result } = await renderHook(() => useMyBookings(['pendente', 'confirmado']), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(api.listMine).toHaveBeenCalledWith({ statuses: ['pendente', 'confirmado'], page: 0, size: undefined });
    expect(result.current.items.map(b => b.id)).toEqual(['a']);
  });

  it('não busca de novo só porque recebeu um array novo com os mesmos status', async () => {
    const { result, rerender } = await renderHook(() => useMyBookings(['concluido']), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await rerender({}); });

    expect(api.listMine).toHaveBeenCalledTimes(1);
  });

  it('recarrega a lista depois de cancelar um agendamento', async () => {
    api.listMine.mockResolvedValueOnce(page([booking('a')])).mockResolvedValueOnce(page([]));
    api.cancel.mockResolvedValue(booking('a', { status: 'cancelado' }));

    const { result } = await renderHook(
      () => ({ list: useMyBookings(['pendente']), service: useBookingService() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.list.items).toHaveLength(1));

    await act(() => result.current.service.cancelBooking('a'));

    expect(api.cancel).toHaveBeenCalledWith('a');
    await waitFor(() => expect(result.current.list.items).toHaveLength(0));
    expect(api.listMine).toHaveBeenCalledTimes(2);
  });

  it('recarrega a lista depois de criar um agendamento', async () => {
    api.create.mockResolvedValue(booking('novo'));
    api.listMine.mockResolvedValueOnce(page([])).mockResolvedValueOnce(page([booking('novo')]));

    const { result } = await renderHook(
      () => ({ list: useMyBookings(['pendente']), service: useBookingService() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.list.loading).toBe(false));

    await act(() => result.current.service.createBooking({ providerId: 'p1' } as NewBookingData));

    await waitFor(() => expect(result.current.list.items.map(b => b.id)).toEqual(['novo']));
  });

  it('falha ao cancelar não recarrega a lista', async () => {
    api.cancel.mockRejectedValue(new Error('409'));

    const { result } = await renderHook(
      () => ({ list: useMyBookings(['pendente']), service: useBookingService() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.list.loading).toBe(false));

    await act(async () => {
      await expect(result.current.service.cancelBooking('a')).rejects.toThrow('409');
    });

    expect(api.listMine).toHaveBeenCalledTimes(1);
  });
});

describe('useBookingStats', () => {
  it('lê os totais da API sem trazer a lista', async () => {
    api.listMine.mockImplementation(async params => page([], params?.statuses ? 3 : 7));

    const { result } = await renderHook(() => useBookingStats(), { wrapper });

    await waitFor(() => expect(result.current).toEqual({ total: 7, completed: 3 }));
    expect(api.listMine).toHaveBeenCalledWith({ size: 1 });
    expect(api.listMine).toHaveBeenCalledWith({ statuses: ['concluido'], size: 1 });
  });

  it('fica nulo se a API falhar', async () => {
    api.listMine.mockRejectedValue(new Error('offline'));

    const { result } = await renderHook(() => useBookingStats(), { wrapper });

    await waitFor(() => expect(api.listMine).toHaveBeenCalled());
    expect(result.current).toBeNull();
  });
});

import React, { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { Booking, BookingListParams, NewBookingData, Page } from '../types';
import { bookingApi } from './api/bookingApi';

type BookingServiceValue = {
  /** Rascunho montado na tela do prestador e completado em `agendamento/novo`. */
  pendingBooking: Partial<NewBookingData> | null;
  setPendingBooking: (data: Partial<NewBookingData> | null) => void;
  createBooking: (data: NewBookingData) => Promise<Booking>;
  listMyBookings: (params?: BookingListParams) => Promise<Page<Booking>>;
  getBooking: (id: string) => Promise<Booking>;
  cancelBooking: (id: string) => Promise<Booking>;
  /** Muda a cada criação ou cancelamento; as listas recarregam quando ela muda. */
  revision: number;
};

const BookingContext = createContext<BookingServiceValue | null>(null);

export function BookingServiceProvider({ children }: { children: ReactNode }) {
  const [pendingBooking, setPendingBooking] = useState<Partial<NewBookingData> | null>(null);
  const [revision, setRevision] = useState(0);

  const changed = useCallback(<T,>(result: T) => {
    setRevision(r => r + 1);
    return result;
  }, []);

  const createBooking = useCallback(async (data: NewBookingData) => changed(await bookingApi.create(data)), [changed]);
  const cancelBooking = useCallback(async (id: string) => changed(await bookingApi.cancel(id)), [changed]);
  const listMyBookings = useCallback((params?: BookingListParams) => bookingApi.listMine(params), []);
  const getBooking = useCallback((id: string) => bookingApi.get(id), []);

  const value = useMemo(
    () => ({ pendingBooking, setPendingBooking, createBooking, listMyBookings, getBooking, cancelBooking, revision }),
    [pendingBooking, createBooking, listMyBookings, getBooking, cancelBooking, revision],
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBookingService(): BookingServiceValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBookingService deve ser usado dentro de BookingServiceProvider');
  return ctx;
}

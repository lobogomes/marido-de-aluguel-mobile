import React, { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { Booking, BookingListParams, BookingScope, BookingStatus, NewBookingData, Page } from '../types';
import { bookingApi } from './api/bookingApi';

type BookingServiceValue = {
  /** Rascunho montado na tela do prestador e completado em `agendamento/novo`. */
  pendingBooking: Partial<NewBookingData> | null;
  setPendingBooking: (data: Partial<NewBookingData> | null) => void;
  createBooking: (data: NewBookingData) => Promise<Booking>;
  /** Pedidos feitos (`cliente`) ou recebidos (`prestador`). */
  listBookings: (scope: BookingScope, params?: BookingListParams) => Promise<Page<Booking>>;
  getBooking: (id: string) => Promise<Booking>;
  /** Cancelar, aceitar, iniciar ou concluir (com `finalPrice`). */
  changeStatus: (id: string, status: BookingStatus, finalPrice?: number) => Promise<Booking>;
  /** Força as listas a recarregar (ex.: pagamento aprovado). */
  refreshBookings: () => void;
  /** Muda a cada criação ou mudança de status; as listas recarregam quando ela muda. */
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
  const changeStatus = useCallback(
    async (id: string, status: BookingStatus, finalPrice?: number) =>
      changed(await bookingApi.changeStatus(id, status, finalPrice)),
    [changed],
  );
  const listBookings = useCallback(
    (scope: BookingScope, params?: BookingListParams) => bookingApi.list(scope, params),
    [],
  );
  const getBooking = useCallback((id: string) => bookingApi.get(id), []);
  const refreshBookings = useCallback(() => setRevision(r => r + 1), []);

  const value = useMemo(
    () => ({
      pendingBooking, setPendingBooking, createBooking, listBookings, getBooking, changeStatus, refreshBookings, revision,
    }),
    [pendingBooking, createBooking, listBookings, getBooking, changeStatus, refreshBookings, revision],
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBookingService(): BookingServiceValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBookingService deve ser usado dentro de BookingServiceProvider');
  return ctx;
}

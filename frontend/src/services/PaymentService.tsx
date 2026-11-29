import React, { createContext, ReactNode, useCallback, useContext, useMemo } from 'react';
import { Payment, PaymentOption } from '../types';
import { paymentApi } from './api/paymentApi';
import { useBookingService } from './BookingService';

type PaymentServiceValue = {
  startPayment: (bookingId: string, option: PaymentOption) => Promise<Payment>;
  /** `null` se o pagamento ainda não foi iniciado. */
  getPayment: (bookingId: string) => Promise<Payment | null>;
  /** Avisa as listas de agendamentos (o selo "Pago" vem do servidor). */
  notifyPaid: () => void;
};

const PaymentContext = createContext<PaymentServiceValue | null>(null);

/** Pagamento do cliente pelo Mercado Pago. Deve ficar dentro do `BookingServiceProvider`. */
export function PaymentServiceProvider({ children }: { children: ReactNode }) {
  const { refreshBookings } = useBookingService();

  const startPayment = useCallback((bookingId: string, option: PaymentOption) => paymentApi.start(bookingId, option), []);
  const getPayment = useCallback((bookingId: string) => paymentApi.getByBooking(bookingId), []);

  const value = useMemo(
    () => ({ startPayment, getPayment, notifyPaid: refreshBookings }),
    [startPayment, getPayment, refreshBookings],
  );

  return <PaymentContext.Provider value={value}>{children}</PaymentContext.Provider>;
}

export function usePaymentService(): PaymentServiceValue {
  const ctx = useContext(PaymentContext);
  if (!ctx) throw new Error('usePaymentService deve ser usado dentro de PaymentServiceProvider');
  return ctx;
}

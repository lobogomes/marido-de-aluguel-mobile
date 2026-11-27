import React, { createContext, useContext, useState, useCallback } from 'react';
import { Booking, NewBookingData, Provider } from '../types';
import { MOCK_PROVIDERS } from '../constants/mock-providers';

type BookingServiceType = {
  bookings: Booking[];
  pendingBooking: Partial<NewBookingData> | null;
  setPendingBooking: (data: Partial<NewBookingData> | null) => void;
  createBooking: (data: NewBookingData, provider: Provider) => Promise<Booking>;
  payBooking: (bookingId: string, method: string) => Promise<void>;
  cancelBooking: (bookingId: string) => void;
};

const BookingContext = createContext<BookingServiceType | null>(null);

const MOCK_BOOKINGS: Booking[] = [
  {
    id: 'b1',
    provider: MOCK_PROVIDERS[0],
    clientId: 'u1',
    service: 'Instalação elétrica',
    urgency: 'normal',
    status: 'confirmado',
    scheduledDate: '2024-10-28',
    scheduledTime: '09:00',
    address: 'Rua das Flores, 123 - Pinheiros',
    description: 'Instalar 3 tomadas na sala e trocar interruptores.',
    estimatedPrice: 180,
    paid: true,
    createdAt: '2024-10-21',
  },
  {
    id: 'b2',
    provider: MOCK_PROVIDERS[1],
    clientId: 'u1',
    service: 'Reparo de vazamento',
    urgency: 'urgente',
    status: 'concluido',
    scheduledDate: '2024-10-19',
    scheduledTime: '14:00',
    address: 'Rua das Flores, 123 - Pinheiros',
    description: 'Torneira da cozinha está vazando.',
    estimatedPrice: 150,
    finalPrice: 160,
    paid: true,
    createdAt: '2024-10-19',
  },
];

export function BookingServiceProvider({ children }: { children: React.ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>(MOCK_BOOKINGS);
  const [pendingBooking, setPendingBooking] = useState<Partial<NewBookingData> | null>(null);

  // TODO(3.3): trocar por POST /bookings. O prestador já vem da API (ProviderService).
  const createBooking = useCallback(async (data: NewBookingData, provider: Provider): Promise<Booking> => {
    await new Promise(r => setTimeout(r, 800));
    const booking: Booking = {
      id: `b${Date.now()}`,
      provider,
      clientId: 'u1',
      ...data,
      status: 'pendente',
      paid: false,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setBookings(prev => [booking, ...prev]);
    return booking;
  }, []);

  const payBooking = useCallback(async (bookingId: string, _method: string) => {
    await new Promise(r => setTimeout(r, 1500));
    setBookings(prev =>
      prev.map(b =>
        b.id === bookingId ? { ...b, paid: true, status: 'confirmado' as const } : b
      )
    );
  }, []);

  const cancelBooking = useCallback((bookingId: string) => {
    setBookings(prev =>
      prev.map(b =>
        b.id === bookingId ? { ...b, status: 'cancelado' as const } : b
      )
    );
  }, []);

  return (
    <BookingContext.Provider value={{ bookings, pendingBooking, setPendingBooking, createBooking, payBooking, cancelBooking }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBookingService() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBookingService must be used inside BookingServiceProvider');
  return ctx;
}

import React, { createContext, ReactNode, useCallback, useContext, useMemo } from 'react';
import { Review } from '../types';
import { reviewApi } from './api/reviewApi';
import { useBookingService } from './BookingService';

type ReviewServiceValue = {
  /** Avalia o serviço e atualiza as listas (o card deixa de mostrar "Avaliar"). */
  submitReview: (bookingId: string, rating: number, comment: string) => Promise<Review>;
};

const ReviewContext = createContext<ReviewServiceValue | null>(null);

/** Avaliações do cliente. Deve ficar dentro do `BookingServiceProvider`. */
export function ReviewServiceProvider({ children }: { children: ReactNode }) {
  const { refreshBookings } = useBookingService();

  const submitReview = useCallback(
    async (bookingId: string, rating: number, comment: string) => {
      const review = await reviewApi.create(bookingId, rating, comment);
      refreshBookings();
      return review;
    },
    [refreshBookings],
  );

  const value = useMemo(() => ({ submitReview }), [submitReview]);
  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}

export function useReviewService(): ReviewServiceValue {
  const ctx = useContext(ReviewContext);
  if (!ctx) throw new Error('useReviewService deve ser usado dentro de ReviewServiceProvider');
  return ctx;
}

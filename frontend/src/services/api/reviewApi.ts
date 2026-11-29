import { ApiReview, Review } from '../../types';
import { apiRequest } from './apiClient';
import { reviewFromApi } from './providerMapper';

export const reviewApi = {
  /** Só depois do serviço concluído e pago; uma por agendamento (senão `409`). */
  async create(bookingId: string, rating: number, comment: string): Promise<Review> {
    return reviewFromApi(
      await apiRequest<ApiReview>('/reviews', {
        method: 'POST',
        body: { bookingId, rating, comment: comment.trim() || undefined },
      }),
    );
  },
};

import { useCallback } from 'react';
import { Booking, BookingStatus } from '../types';
import { useBookingService } from './BookingService';
import { PaginatedListState, usePaginatedList } from './usePaginatedList';

/**
 * Agendamentos do cliente logado filtrados por status, paginados no servidor.
 * Recarrega sozinha depois de criar ou cancelar um agendamento.
 */
export function useMyBookings(statuses?: BookingStatus[], size?: number): PaginatedListState<Booking> {
  const { listMyBookings, revision } = useBookingService();
  // Compara pelo conteúdo para um array novo a cada render não disparar outra busca.
  const statusKey = statuses?.join(',') ?? '';

  const fetchPage = useCallback(
    (page: number) =>
      listMyBookings({ statuses: statusKey ? (statusKey.split(',') as BookingStatus[]) : undefined, page, size }),
    // `revision` não é usada no corpo: entra para recarregar depois de criar/cancelar.
    [listMyBookings, statusKey, size, revision],
  );

  return usePaginatedList(fetchPage);
}

import { useCallback } from 'react';
import { Booking, BookingScope, BookingStatus } from '../types';
import { useBookingService } from './BookingService';
import { PaginatedListState, usePaginatedList } from './usePaginatedList';

/**
 * Agendamentos do usuário logado (feitos ou recebidos, conforme [scope]) filtrados por status,
 * paginados no servidor. Recarrega sozinha depois de criar ou mudar o status de um agendamento.
 */
export function useBookings(scope: BookingScope, statuses?: BookingStatus[], size?: number): PaginatedListState<Booking> {
  const { listBookings, revision } = useBookingService();
  // Compara pelo conteúdo para um array novo a cada render não disparar outra busca.
  const statusKey = statuses?.join(',') ?? '';

  const fetchPage = useCallback(
    (page: number) =>
      listBookings(scope, { statuses: statusKey ? (statusKey.split(',') as BookingStatus[]) : undefined, page, size }),
    // `revision` não é usada no corpo: entra para recarregar depois de criar/mudar status.
    [listBookings, scope, statusKey, size, revision],
  );

  return usePaginatedList(fetchPage);
}

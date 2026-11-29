import { useEffect, useState } from 'react';
import { BookingScope } from '../types';
import { useBookingService } from './BookingService';

export type BookingStats = { total: number; completed: number };

/**
 * Totais para o perfil. Pede páginas de 1 item só para ler `totalItems`,
 * sem trazer a lista. Fica `null` enquanto carrega ou se a API falhar
 * (ex.: prestador que ainda não criou o perfil).
 */
export function useBookingStats(scope: BookingScope): BookingStats | null {
  const { listBookings, revision } = useBookingService();
  const [stats, setStats] = useState<BookingStats | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listBookings(scope, { size: 1 }), listBookings(scope, { statuses: ['concluido'], size: 1 })])
      .then(([all, completed]) => {
        if (active) setStats({ total: all.totalItems, completed: completed.totalItems });
      })
      .catch(() => {
        if (active) setStats(null);
      });
    return () => {
      active = false;
    };
  }, [listBookings, scope, revision]);

  return stats;
}

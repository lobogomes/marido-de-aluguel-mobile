import { useEffect, useState } from 'react';
import { useBookingService } from './BookingService';

export type BookingStats = { total: number; completed: number };

/**
 * Totais para o perfil. Pede páginas de 1 item só para ler `totalItems`,
 * sem trazer a lista. Fica `null` enquanto carrega ou se a API falhar.
 */
export function useBookingStats(): BookingStats | null {
  const { listMyBookings, revision } = useBookingService();
  const [stats, setStats] = useState<BookingStats | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listMyBookings({ size: 1 }), listMyBookings({ statuses: ['concluido'], size: 1 })])
      .then(([all, completed]) => {
        if (active) setStats({ total: all.totalItems, completed: completed.totalItems });
      })
      .catch(() => {
        if (active) setStats(null);
      });
    return () => {
      active = false;
    };
  }, [listMyBookings, revision]);

  return stats;
}

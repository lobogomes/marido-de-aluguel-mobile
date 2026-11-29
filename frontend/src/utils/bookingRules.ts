import { Booking, BookingStatus } from '../types';

// Espelham a BookingStatusPolicy do backend, que é quem decide de verdade.
// Aqui servem só para mostrar ou esconder botões.

const CANCELLABLE: BookingStatus[] = ['pendente', 'confirmado'];

/** O cliente pode cancelar enquanto o serviço não começou. */
export function canCancel(booking: Pick<Booking, 'status'>): boolean {
  return CANCELLABLE.includes(booking.status);
}

/** O cliente paga depois do serviço concluído, uma vez só. */
export function canPay(booking: Pick<Booking, 'status' | 'paid'>): boolean {
  return booking.status === 'concluido' && !booking.paid;
}

/** Valor a exibir: o final, quando o prestador concluiu; senão a estimativa. */
export function bookingPrice(booking: Pick<Booking, 'finalPrice' | 'estimatedPrice'>): number | undefined {
  return booking.finalPrice ?? booking.estimatedPrice;
}

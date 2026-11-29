import { Booking, BookingStatus, ProviderBookingAction } from '../types';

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

const PROVIDER_ACTIONS: Record<BookingStatus, ProviderBookingAction[]> = {
  pendente: ['aceitar', 'recusar'],
  confirmado: ['iniciar', 'recusar'],
  em_andamento: ['concluir'],
  concluido: [],
  cancelado: [],
};

/** O que o prestador pode fazer com um pedido recebido, na ordem dos botões. */
export function providerActions(booking: Pick<Booking, 'status'>): ProviderBookingAction[] {
  return PROVIDER_ACTIONS[booking.status];
}

/** Status que cada ação pede à API. Recusar é cancelar pelo lado do prestador. */
export const ACTION_TARGET_STATUS = {
  aceitar: 'confirmado',
  recusar: 'cancelado',
  iniciar: 'em_andamento',
  concluir: 'concluido',
} as const satisfies Record<ProviderBookingAction, BookingStatus>;

/** Avaliação vem depois do pagamento: concluído, pago e ainda não avaliado. */
export function canReview(booking: Pick<Booking, 'status' | 'paid' | 'reviewed'>): boolean {
  return booking.status === 'concluido' && booking.paid && !booking.reviewed;
}

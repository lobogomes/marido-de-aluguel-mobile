import {
  ApiBookingStatus,
  ApiPaymentMethod,
  ApiUrgencyLevel,
  BookingStatus,
  PaymentMethod,
  UrgencyLevel,
} from '../../types';

// A API usa inglês maiúsculo; o app, português. A conversão fica só na camada api/.
// `satisfies Record<...>` faz o TypeScript reclamar se algum valor ficar de fora.

const invert = <K extends string, V extends string>(map: Record<K, V>) =>
  Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k])) as Record<V, K>;

export const BOOKING_STATUS_FROM_API = {
  PENDING: 'pendente',
  CONFIRMED: 'confirmado',
  IN_PROGRESS: 'em_andamento',
  COMPLETED: 'concluido',
  CANCELLED: 'cancelado',
} as const satisfies Record<ApiBookingStatus, BookingStatus>;

export const BOOKING_STATUS_TO_API = invert(BOOKING_STATUS_FROM_API) satisfies Record<BookingStatus, ApiBookingStatus>;

export const URGENCY_FROM_API = {
  NORMAL: 'normal',
  URGENT: 'urgente',
  EMERGENCY: 'emergencia',
} as const satisfies Record<ApiUrgencyLevel, UrgencyLevel>;

export const URGENCY_TO_API = invert(URGENCY_FROM_API) satisfies Record<UrgencyLevel, ApiUrgencyLevel>;

type AppPaymentMethod = PaymentMethod['type'];

/** O app não oferece boleto; só a ida (app → API) precisa ser completa. */
export const PAYMENT_METHOD_TO_API = {
  pix: 'PIX',
  credito: 'CREDIT_CARD',
  debito: 'DEBIT_CARD',
} as const satisfies Record<AppPaymentMethod, ApiPaymentMethod>;

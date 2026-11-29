import {
  ApiBookingStatus,
  ApiPaymentMethod,
  ApiPaymentStatus,
  ApiUrgencyLevel,
  BookingStatus,
  PaymentOption,
  PaymentStatus,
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

/** Cartão vai como `CREDIT_CARD`: o Checkout Pro deixa o cliente escolher crédito ou débito lá. */
export const PAYMENT_OPTION_TO_API = {
  pix: 'PIX',
  cartao: 'CREDIT_CARD',
} as const satisfies Record<PaymentOption, ApiPaymentMethod>;

export const PAYMENT_OPTION_FROM_API = {
  PIX: 'pix',
  CREDIT_CARD: 'cartao',
  DEBIT_CARD: 'cartao',
  BOLETO: 'cartao',
} as const satisfies Record<ApiPaymentMethod, PaymentOption>;

export const PAYMENT_STATUS_FROM_API = {
  PENDING: 'pendente',
  APPROVED: 'aprovado',
  REJECTED: 'recusado',
  REFUNDED: 'estornado',
} as const satisfies Record<ApiPaymentStatus, PaymentStatus>;

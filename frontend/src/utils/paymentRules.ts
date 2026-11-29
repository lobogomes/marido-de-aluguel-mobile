import { Payment } from '../types';

/** QR Pix ou link do Checkout Pro vencido: precisa gerar outro. */
export function isPaymentExpired(payment: Pick<Payment, 'expiresAt'>, now: Date = new Date()): boolean {
  if (!payment.expiresAt) return false;
  const expires = Date.parse(payment.expiresAt);
  return !Number.isNaN(expires) && expires <= now.getTime();
}

/** Ainda dá para pagar este pagamento sem gerar outro. */
export function isPaymentOpen(payment: Pick<Payment, 'status' | 'expiresAt'>, now: Date = new Date()): boolean {
  return payment.status === 'pendente' && !isPaymentExpired(payment, now);
}

/** "12:30" a partir do ISO com fuso. */
export function formatExpiryTime(expiresAt: string): string {
  const d = new Date(expiresAt);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

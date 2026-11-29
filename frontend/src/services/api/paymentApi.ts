import { ApiPayment, Payment, PaymentOption } from '../../types';
import { ApiError, apiRequest } from './apiClient';
import { PAYMENT_OPTION_FROM_API, PAYMENT_OPTION_TO_API, PAYMENT_STATUS_FROM_API } from './enumMaps';

export function paymentFromApi(p: ApiPayment): Payment {
  return {
    id: p.id,
    bookingId: p.bookingId,
    option: PAYMENT_OPTION_FROM_API[p.method],
    status: PAYMENT_STATUS_FROM_API[p.status],
    amount: p.amount,
    pixCode: p.mpQrCode ?? undefined,
    pixQrBase64: p.mpQrCodeBase64 ?? undefined,
    checkoutUrl: p.checkoutUrl ?? undefined,
    expiresAt: p.expiresAt ?? undefined,
  };
}

export const paymentApi = {
  /**
   * Gera o Pix ou o link do Checkout Pro. O valor é calculado no servidor (preço final do serviço).
   * Repetir com a mesma forma enquanto vale devolve o mesmo pagamento.
   */
  async start(bookingId: string, option: PaymentOption): Promise<Payment> {
    return paymentFromApi(
      await apiRequest<ApiPayment>('/payments', {
        method: 'POST',
        body: { bookingId, method: PAYMENT_OPTION_TO_API[option] },
      }),
    );
  },

  /** `null` quando o cliente ainda não iniciou o pagamento (a API responde `404`). */
  async getByBooking(bookingId: string): Promise<Payment | null> {
    try {
      return paymentFromApi(await apiRequest<ApiPayment>(`/payments/booking/${bookingId}`));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },
};

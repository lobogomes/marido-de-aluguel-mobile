import { ApiError, apiRequest } from '../apiClient';
import { paymentApi } from '../paymentApi';
import { sellerAccountApi } from '../sellerAccountApi';
import { ApiPayment } from '../../../types';

jest.mock('../apiClient', () => {
  const actual = jest.requireActual('../apiClient');
  return { ApiError: actual.ApiError, apiRequest: jest.fn() };
});
const request = apiRequest as jest.MockedFunction<typeof apiRequest>;

const apiPayment: ApiPayment = {
  id: 'pay-1',
  bookingId: 'b1',
  method: 'PIX',
  status: 'PENDING',
  amount: 150,
  platformFee: 7.5,
  mpPaymentId: '555',
  mpQrCode: '00020126',
  mpQrCodeBase64: 'iVBOR',
  checkoutUrl: null,
  expiresAt: '2026-12-01T12:30-03:00',
  createdAt: '2026-12-01T12:00:00',
};

beforeEach(() => jest.clearAllMocks());

describe('paymentApi', () => {
  it('pix vai como PIX e o valor não é enviado pelo app', async () => {
    request.mockResolvedValue(apiPayment);

    const payment = await paymentApi.start('b1', 'pix');

    expect(request).toHaveBeenCalledWith('/payments', { method: 'POST', body: { bookingId: 'b1', method: 'PIX' } });
    expect(payment).toEqual({
      id: 'pay-1',
      bookingId: 'b1',
      option: 'pix',
      status: 'pendente',
      amount: 150,
      pixCode: '00020126',
      pixQrBase64: 'iVBOR',
      checkoutUrl: undefined,
      expiresAt: '2026-12-01T12:30-03:00',
    });
  });

  it('cartão vai como CREDIT_CARD (Checkout Pro)', async () => {
    request.mockResolvedValue({ ...apiPayment, method: 'CREDIT_CARD', checkoutUrl: 'https://mp/checkout' });

    const payment = await paymentApi.start('b1', 'cartao');

    expect(request.mock.calls[0][1]?.body).toEqual({ bookingId: 'b1', method: 'CREDIT_CARD' });
    expect(payment.option).toBe('cartao');
    expect(payment.checkoutUrl).toBe('https://mp/checkout');
  });

  it('sem pagamento iniciado (404) devolve null', async () => {
    request.mockRejectedValue(new ApiError(404, 'Payment not found'));

    await expect(paymentApi.getByBooking('b1')).resolves.toBeNull();
  });

  it('converte o status aprovado', async () => {
    request.mockResolvedValue({ ...apiPayment, status: 'APPROVED' });

    expect((await paymentApi.getByBooking('b1'))?.status).toBe('aprovado');
    expect(request).toHaveBeenCalledWith('/payments/booking/b1');
  });
});

describe('sellerAccountApi', () => {
  it('lê o status, pede a url de conexão e desconecta', async () => {
    request
      .mockResolvedValueOnce({ configured: true, connected: true, mpUserId: '42', liveMode: false, connectedAt: 'x' })
      .mockResolvedValueOnce({ url: 'https://auth.mp/authorization?x' })
      .mockResolvedValueOnce(undefined);

    expect(await sellerAccountApi.status()).toEqual({ configured: true, connected: true, liveMode: false });
    expect(await sellerAccountApi.connectUrl()).toBe('https://auth.mp/authorization?x');
    await sellerAccountApi.disconnect();

    expect(request).toHaveBeenNthCalledWith(1, '/providers/me/mercadopago');
    expect(request).toHaveBeenNthCalledWith(2, '/providers/me/mercadopago/connect', { method: 'POST' });
    expect(request).toHaveBeenNthCalledWith(3, '/providers/me/mercadopago', { method: 'DELETE' });
  });
});

describe('reviewApi', () => {
  it('envia nota e comentário sem espaços; comentário vazio não vai', async () => {
    const { reviewApi } = jest.requireActual('../reviewApi');
    const apiReview = {
      id: 'r1', bookingId: 'b1', clientId: 'u1', clientName: 'Ana', providerId: 'p1',
      rating: 5, comment: 'Ótimo', createdAt: '2026-12-01T10:00:00',
    };
    request.mockResolvedValue(apiReview);

    await reviewApi.create('b1', 5, '  Ótimo  ');
    await reviewApi.create('b1', 3, '   ');

    expect(request).toHaveBeenNthCalledWith(1, '/reviews', { method: 'POST', body: { bookingId: 'b1', rating: 5, comment: 'Ótimo' } });
    expect(request).toHaveBeenNthCalledWith(2, '/reviews', { method: 'POST', body: { bookingId: 'b1', rating: 3, comment: undefined } });
  });
});

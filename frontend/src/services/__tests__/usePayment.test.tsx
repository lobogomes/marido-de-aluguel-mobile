import React, { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { PAYMENT_POLL_MS, usePayment } from '../usePayment';
import { PaymentServiceProvider } from '../PaymentService';
import { useBookingService } from '../BookingService';
import { paymentApi } from '../api/paymentApi';
import { ApiError } from '../api/apiClient';
import { Payment } from '../../types';

jest.mock('../BookingService', () => ({ useBookingService: jest.fn() }));
jest.mock('../api/paymentApi', () => ({ paymentApi: { start: jest.fn(), getByBooking: jest.fn() } }));
const api = paymentApi as jest.Mocked<typeof paymentApi>;
const refreshBookings = jest.fn();
(useBookingService as jest.Mock).mockReturnValue({ refreshBookings });

const wrapper = ({ children }: { children: ReactNode }) => <PaymentServiceProvider>{children}</PaymentServiceProvider>;

const payment = (over: Partial<Payment> = {}): Payment =>
  ({ id: 'pay-1', bookingId: 'b1', option: 'pix', status: 'pendente', amount: 150, ...over });

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

describe('usePayment', () => {
  it('sem pagamento iniciado não consulta de novo', async () => {
    api.getByBooking.mockResolvedValue(null);

    const { result } = await renderHook(() => usePayment('b1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { jest.advanceTimersByTime(PAYMENT_POLL_MS * 3); });

    expect(result.current.payment).toBeNull();
    expect(api.getByBooking).toHaveBeenCalledTimes(1);
  });

  it('pendente consulta até aprovar, para e avisa as listas uma vez', async () => {
    api.getByBooking
      .mockResolvedValueOnce(payment())
      .mockResolvedValueOnce(payment())
      .mockResolvedValue(payment({ status: 'aprovado' }));

    const { result } = await renderHook(() => usePayment('b1'), { wrapper });
    await waitFor(() => expect(result.current.payment?.status).toBe('pendente'));

    await act(async () => { jest.advanceTimersByTime(PAYMENT_POLL_MS); });
    await act(async () => { jest.advanceTimersByTime(PAYMENT_POLL_MS); });
    await waitFor(() => expect(result.current.payment?.status).toBe('aprovado'));

    const calls = api.getByBooking.mock.calls.length;
    await act(async () => { jest.advanceTimersByTime(PAYMENT_POLL_MS * 3); });
    expect(api.getByBooking).toHaveBeenCalledTimes(calls);
    expect(refreshBookings).toHaveBeenCalledTimes(1);
  });

  it('iniciar devolve o pagamento e começa a acompanhar', async () => {
    api.getByBooking.mockResolvedValue(null);
    api.start.mockResolvedValue(payment({ option: 'cartao', checkoutUrl: 'https://mp' }));

    const { result } = await renderHook(() => usePayment('b1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    let started: Payment | null = null;
    await act(async () => { started = await result.current.start('cartao'); });

    expect(api.start).toHaveBeenCalledWith('b1', 'cartao');
    expect(started).toEqual(expect.objectContaining({ checkoutUrl: 'https://mp' }));
    expect(result.current.payment?.option).toBe('cartao');
  });

  it('erro ao iniciar mostra a mensagem e devolve null', async () => {
    api.getByBooking.mockResolvedValue(null);
    api.start.mockRejectedValue(new ApiError(409, 'Este profissional ainda não pode receber pagamentos.'));

    const { result } = await renderHook(() => usePayment('b1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    let started: Payment | null = payment();
    await act(async () => { started = await result.current.start('pix'); });

    expect(started).toBeNull();
    expect(result.current.error).toBe('Este profissional ainda não pode receber pagamentos.');
  });
});

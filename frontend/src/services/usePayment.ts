import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { Payment, PaymentOption } from '../types';
import { errorMessage } from './errorMessage';
import { usePaymentService } from './PaymentService';

/** Intervalo da consulta enquanto o pagamento está pendente. */
export const PAYMENT_POLL_MS = 5000;

export type PaymentState = {
  payment: Payment | null;
  loading: boolean;
  starting: boolean;
  error: string | null;
  /** Gera o Pix ou o link do cartão; `null` se falhou (o motivo fica em `error`). */
  start: (option: PaymentOption) => Promise<Payment | null>;
  refresh: () => Promise<void>;
};

/**
 * Pagamento de um agendamento. Enquanto estiver pendente, consulta o servidor a cada
 * [PAYMENT_POLL_MS] e quando o app volta do navegador (Checkout Pro); para ao aprovar.
 * A aprovação só vem do webhook assinado do Mercado Pago, nunca do app.
 */
export function usePayment(bookingId: string): PaymentState {
  const { startPayment, getPayment, notifyPaid } = usePaymentService();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const notified = useRef(false);

  const apply = useCallback(
    (next: Payment | null) => {
      setPayment(next);
      if (next?.status === 'aprovado' && !notified.current) {
        notified.current = true;
        notifyPaid();
      }
    },
    [notifyPaid],
  );

  const refresh = useCallback(async () => {
    try {
      apply(await getPayment(bookingId));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [bookingId, getPayment, apply]);

  const start = useCallback(
    async (option: PaymentOption): Promise<Payment | null> => {
      setStarting(true);
      setError(null);
      try {
        const started = await startPayment(bookingId, option);
        apply(started);
        return started;
      } catch (e) {
        setError(errorMessage(e));
        return null;
      } finally {
        setStarting(false);
      }
    },
    [bookingId, startPayment, apply],
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  const pending = payment?.status === 'pendente';

  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(refresh, PAYMENT_POLL_MS);
    // Volta do navegador do Checkout Pro: confere na hora em vez de esperar o próximo ciclo.
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [pending, refresh]);

  return { payment, loading, starting, error, start, refresh };
}

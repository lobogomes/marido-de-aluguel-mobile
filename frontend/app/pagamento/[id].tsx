import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Image, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import { Colors } from '../../src/constants/colors';
import { useBookingService } from '../../src/services/BookingService';
import { usePayment } from '../../src/services/usePayment';
import { errorMessage } from '../../src/services/errorMessage';
import { ErrorState } from '../../src/components/ErrorState';
import { LoadingState } from '../../src/components/LoadingState';
import { ReviewModal } from '../../src/components/ReviewModal';
import { Booking, Payment, PaymentOption } from '../../src/types';
import { bookingPrice, canPay } from '../../src/utils/bookingRules';
import { formatCurrency, formatSchedule } from '../../src/utils/format';
import { formatExpiryTime, isPaymentOpen } from '../../src/utils/paymentRules';

const OPTIONS: { id: PaymentOption; label: string; description: string; icon: 'qr-code' | 'card' }[] = [
  { id: 'pix', label: 'Pix', description: 'Aprovação na hora, pelo app do seu banco', icon: 'qr-code' },
  { id: 'cartao', label: 'Cartão', description: 'Crédito ou débito no site seguro do Mercado Pago', icon: 'card' },
];

/** Pagamento depois do serviço concluído: Pix no app ou cartão pelo Checkout Pro. */
export default function PagamentoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getBooking } = useBookingService();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { payment, loading, starting, error, start } = usePayment(id);
  const [option, setOption] = useState<PaymentOption>('pix');

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setBooking(await getBooking(id));
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }, [id, getBooking]);

  useEffect(() => {
    load();
  }, [load]);

  if (!booking || loading) {
    return loadError ? <ErrorState message={loadError} onRetry={load} fullScreen /> : <LoadingState fullScreen />;
  }

  if (payment?.status === 'aprovado' || booking.paid) {
    return <PaidMessage booking={booking} />;
  }

  if (!canPay(booking)) {
    return (
      <Message
        icon="time-outline"
        color={Colors.textSecondary}
        title="Ainda não é hora de pagar"
        text="O pagamento é liberado depois que o profissional concluir o serviço."
      />
    );
  }

  async function payWith(chosen: PaymentOption) {
    setOption(chosen);
    const started = await start(chosen);
    if (started?.option === 'cartao' && started.checkoutUrl) {
      await WebBrowser.openBrowserAsync(started.checkoutUrl);
    }
  }

  const open = payment && isPaymentOpen(payment) ? payment : null;
  const total = formatCurrency(bookingPrice(booking));

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn} accessibilityLabel="Fechar">
          <Ionicons name="close" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pagamento</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{booking.service}</Text>
          <Text style={styles.meta}>{booking.provider.name}</Text>
          <Text style={styles.meta}>{formatSchedule(booking.scheduledDate, booking.scheduledTime)}</Text>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{total}</Text>
          </View>
        </View>

        {open?.option === 'pix' ? (
          <PixPanel payment={open} onSwitch={() => payWith('cartao')} />
        ) : open?.option === 'cartao' && open.checkoutUrl ? (
          <CheckoutPanel url={open.checkoutUrl} />
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Como você quer pagar?</Text>
            {payment?.status === 'recusado' ? (
              <Text style={styles.warning}>O último pagamento não foi aprovado. Tente de novo ou escolha outra forma.</Text>
            ) : payment?.status === 'pendente' ? (
              <Text style={styles.warning}>O código anterior venceu. Gere um novo para pagar.</Text>
            ) : null}
            {OPTIONS.map(o => {
              const selected = o.id === option;
              return (
                <TouchableOpacity
                  key={o.id}
                  style={[styles.option, selected && styles.optionActive]}
                  onPress={() => setOption(o.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Ionicons name={o.icon} size={22} color={Colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionLabel}>{o.label}</Text>
                    <Text style={styles.meta}>{o.description}</Text>
                  </View>
                  <Ionicons
                    name={selected ? 'checkmark-circle' : 'radio-button-off'}
                    size={22}
                    color={selected ? Colors.primary : Colors.border}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      {!open && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.payBtn, starting && { opacity: 0.6 }]}
            onPress={() => payWith(option)}
            disabled={starting}
            accessibilityRole="button"
          >
            {starting ? <ActivityIndicator color={Colors.white} /> : (
              <Text style={styles.payText}>{option === 'pix' ? `Gerar Pix de ${total}` : `Pagar ${total} com cartão`}</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

function PixPanel({ payment, onSwitch }: { payment: Payment; onSwitch: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!payment.pixCode) return;
    await Clipboard.setStringAsync(payment.pixCode);
    setCopied(true);
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Pague com Pix</Text>
      <Text style={styles.meta}>Abra o app do seu banco e escaneie o QR ou use o Pix copia e cola.</Text>
      {payment.pixQrBase64 ? (
        <Image
          source={{ uri: `data:image/png;base64,${payment.pixQrBase64}` }}
          style={styles.qr}
          accessibilityLabel="QR Code do Pix"
        />
      ) : null}
      {payment.pixCode ? (
        <TouchableOpacity style={styles.copyBtn} onPress={copy} accessibilityRole="button">
          <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={18} color={Colors.primary} />
          <Text style={styles.copyText}>{copied ? 'Código copiado!' : 'Copiar código Pix'}</Text>
        </TouchableOpacity>
      ) : null}
      <View style={styles.waiting}>
        <ActivityIndicator color={Colors.primary} />
        <Text style={styles.meta}>
          Aguardando a confirmação do pagamento{payment.expiresAt ? ` · vale até ${formatExpiryTime(payment.expiresAt)}` : ''}
        </Text>
      </View>
      <TouchableOpacity onPress={onSwitch} style={styles.linkBtn}>
        <Text style={styles.link}>Prefiro pagar com cartão</Text>
      </TouchableOpacity>
    </View>
  );
}

function CheckoutPanel({ url }: { url: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Pagamento com cartão</Text>
      <Text style={styles.meta}>
        Conclua o pagamento na página do Mercado Pago. Quando voltar, a confirmação aparece aqui.
      </Text>
      <View style={styles.waiting}>
        <ActivityIndicator color={Colors.primary} />
        <Text style={styles.meta}>Aguardando a confirmação do Mercado Pago</Text>
      </View>
      <TouchableOpacity style={styles.copyBtn} onPress={() => WebBrowser.openBrowserAsync(url)} accessibilityRole="button">
        <Ionicons name="open-outline" size={18} color={Colors.primary} />
        <Text style={styles.copyText}>Abrir o Mercado Pago</Text>
      </TouchableOpacity>
    </View>
  );
}

/** Pagamento aprovado: o próximo passo é avaliar o serviço. */
function PaidMessage({ booking }: { booking: Booking }) {
  const [reviewing, setReviewing] = useState(false);
  const goToBookings = () => router.replace('/(tabs)/agendamentos');

  return (
    <>
      <Message
        icon="checkmark-circle"
        color={Colors.success}
        title="Pagamento confirmado!"
        text={`Obrigado! ${booking.provider.name} já recebeu a confirmação.`}
        primary={booking.reviewed ? undefined : { label: 'Avaliar o serviço', onPress: () => setReviewing(true) }}
      />
      <ReviewModal
        bookingId={reviewing ? booking.id : null}
        providerName={booking.provider.name}
        onClose={() => setReviewing(false)}
        onDone={goToBookings}
      />
    </>
  );
}

function Message({ icon, color, title, text, primary }: {
  icon: 'checkmark-circle' | 'time-outline';
  color: string;
  title: string;
  text: string;
  /** Ação principal opcional; "Ver agendamentos" fica sempre disponível. */
  primary?: { label: string; onPress: () => void };
}) {
  return (
    <SafeAreaView style={[styles.safe, styles.center]}>
      <Ionicons name={icon} size={72} color={color} />
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={[styles.meta, { textAlign: 'center' }]}>{text}</Text>
      {primary ? (
        <TouchableOpacity style={styles.payBtn} onPress={primary.onPress} accessibilityRole="button">
          <Text style={styles.payText}>{primary.label}</Text>
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        style={primary ? styles.linkBtn : styles.payBtn}
        onPress={() => router.replace('/(tabs)/agendamentos')}
        accessibilityRole="button"
      >
        <Text style={primary ? styles.link : styles.payText}>Ver agendamentos</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  center: { justifyContent: 'center', alignItems: 'center', gap: 14, padding: 32 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  closeBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  content: { padding: 16, gap: 12, paddingBottom: 120 },
  card: { backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary },
  meta: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19, flexShrink: 1 },
  warning: { fontSize: 13, color: Colors.warning, fontWeight: '600' },
  error: { fontSize: 13, color: Colors.danger, textAlign: 'center' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
    marginTop: 4,
  },
  totalLabel: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  totalValue: { fontSize: 22, fontWeight: '800', color: Colors.primary },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  optionActive: { borderColor: Colors.primary, backgroundColor: '#FFF5F2' },
  optionLabel: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  qr: { width: 220, height: 220, alignSelf: 'center' },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
  },
  copyText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  linkBtn: { alignSelf: 'center', paddingVertical: 6 },
  link: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  messageTitle: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  footer: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.white,
    padding: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  payBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 16, paddingHorizontal: 24, alignItems: 'center' },
  payText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
});

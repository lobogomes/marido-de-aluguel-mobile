import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useBookingService } from '../../src/services/BookingService';
import { useBookings } from '../../src/services/useBookings';
import { errorMessage } from '../../src/services/errorMessage';
import { BookingCard, BookingCardAction } from '../../src/components/BookingCard';
import { ReviewModal } from '../../src/components/ReviewModal';
import { BookingList } from '../../src/components/BookingList';
import { EmptyState } from '../../src/components/EmptyState';
import { StatusTabs } from '../../src/components/StatusTabs';
import { Booking, BookingStatus } from '../../src/types';
import { canCancel, canPay, canReview } from '../../src/utils/bookingRules';
import { confirmAction } from '../../src/utils/confirm';

const TABS: { label: string; statuses: BookingStatus[] }[] = [
  { label: 'Ativos', statuses: ['pendente', 'confirmado', 'em_andamento'] },
  { label: 'Concluídos', statuses: ['concluido'] },
  { label: 'Cancelados', statuses: ['cancelado'] },
];

export default function AgendamentosScreen() {
  const [activeTab, setActiveTab] = useState(0);
  const { changeStatus } = useBookingService();
  const list = useBookings('cliente', TABS[activeTab].statuses);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<Booking | null>(null);

  async function handleCancel(booking: Booking) {
    const confirmed = await confirmAction({
      title: 'Cancelar agendamento',
      message: `Cancelar "${booking.service}" com ${booking.provider.name}?`,
      confirmLabel: 'Cancelar agendamento',
      destructive: true,
    });
    if (!confirmed) return;

    setCancellingId(booking.id);
    try {
      await changeStatus(booking.id, 'cancelado'); // a lista recarrega sozinha
    } catch (e) {
      Alert.alert('Não foi possível cancelar', errorMessage(e));
    } finally {
      setCancellingId(null);
    }
  }

  function actionsFor(booking: Booking): BookingCardAction[] {
    if (canCancel(booking)) {
      return [{
        label: cancellingId === booking.id ? 'Cancelando…' : 'Cancelar',
        tone: 'danger',
        disabled: cancellingId === booking.id,
        onPress: () => handleCancel(booking),
      }];
    }
    if (canPay(booking)) return [{ label: 'Pagar', onPress: () => router.push(`/pagamento/${booking.id}`) }];
    if (canReview(booking)) return [{ label: 'Avaliar', onPress: () => setReviewing(booking) }];
    return [];
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Meus Agendamentos</Text>
        <TouchableOpacity style={styles.newBtn} onPress={() => router.push('/(tabs)/buscar')}>
          <Ionicons name="add" size={22} color={Colors.white} />
        </TouchableOpacity>
      </View>

      <StatusTabs
        labels={TABS.map(t => t.label)}
        active={activeTab}
        onChange={setActiveTab}
        activeCount={list.loading ? undefined : list.totalItems}
      />

      <BookingList
        list={list}
        renderItem={item => (
          <BookingCard
            booking={item}
            onPress={canPay(item) ? () => router.push(`/pagamento/${item.id}`) : undefined}
            actions={actionsFor(item)}
          />
        )}
        empty={
          activeTab === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title="Nenhum agendamento"
              description="Você não tem agendamentos ativos. Que tal buscar um profissional?"
              action={{ label: 'Buscar profissional', onPress: () => router.push('/(tabs)/buscar') }}
            />
          ) : (
            <EmptyState icon="calendar-outline" title="Nenhum agendamento" description="Nenhum registro aqui ainda." />
          )
        }
      />

      <ReviewModal
        bookingId={reviewing?.id ?? null}
        providerName={reviewing?.provider.name}
        onClose={() => setReviewing(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Colors.white,
  },
  title: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  newBtn: {
    width: 40,
    height: 40,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

import React, { useState } from 'react';
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { Colors } from '../../src/constants/colors';
import { useBookingService } from '../../src/services/BookingService';
import { useBookings } from '../../src/services/useBookings';
import { useSellerAccount } from '../../src/services/useSellerAccount';
import { useProviderProfileService } from '../../src/services/ProviderProfileService';
import { errorMessage } from '../../src/services/errorMessage';
import { BookingCard, BookingCardAction } from '../../src/components/BookingCard';
import { BookingList } from '../../src/components/BookingList';
import { EmptyState } from '../../src/components/EmptyState';
import { ErrorState } from '../../src/components/ErrorState';
import { FinalPriceModal } from '../../src/components/FinalPriceModal';
import { LoadingState } from '../../src/components/LoadingState';
import { StatusTabs } from '../../src/components/StatusTabs';
import { Booking, BookingStatus, ProviderBookingAction } from '../../src/types';
import { ACTION_TARGET_STATUS, providerActions } from '../../src/utils/bookingRules';
import { confirmAction } from '../../src/utils/confirm';

const TABS: { label: string; statuses: BookingStatus[]; empty: string }[] = [
  { label: 'Novos', statuses: ['pendente'], empty: 'Nenhum pedido novo. Assim que um cliente agendar, ele aparece aqui.' },
  { label: 'Agenda', statuses: ['confirmado', 'em_andamento'], empty: 'Nenhum serviço confirmado ou em andamento.' },
  { label: 'Finalizados', statuses: ['concluido', 'cancelado'], empty: 'Nenhum serviço finalizado ainda.' },
];

const ACTION_LABELS: Record<ProviderBookingAction, string> = {
  aceitar: 'Aceitar',
  recusar: 'Recusar',
  iniciar: 'Iniciar',
  concluir: 'Concluir',
};

/** Pedidos recebidos pelo prestador. Sem perfil criado, pede para completar o cadastro. */
export default function PedidosScreen() {
  const { status, error, reload } = useProviderProfileService();
  // Aba só de prestador; um cliente que chegue aqui por link volta ao início.
  if (status === 'idle') return <Redirect href="/(tabs)" />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Pedidos recebidos</Text>
      </View>
      {status === 'ready' ? (
        <ReceivedOrders />
      ) : status === 'missing' ? (
        <EmptyState
          icon="construct-outline"
          title="Complete seu perfil"
          description="Conte o que você faz, onde atende e cadastre seus serviços para aparecer na busca dos clientes."
          action={{ label: 'Completar perfil', onPress: () => router.push('/prestador/editar') }}
        />
      ) : status === 'error' ? (
        <ErrorState message={error ?? 'Erro ao carregar o perfil.'} onRetry={reload} fullScreen />
      ) : (
        <LoadingState fullScreen />
      )}
    </SafeAreaView>
  );
}

function ReceivedOrders() {
  const [activeTab, setActiveTab] = useState(0);
  const { changeStatus } = useBookingService();
  const list = useBookings('prestador', TABS[activeTab].statuses);
  // Sem conta conectada o cliente não consegue pagar; avisa antes de o prestador concluir serviços.
  const seller = useSellerAccount();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [completing, setCompleting] = useState<Booking | null>(null);

  async function apply(booking: Booking, action: ProviderBookingAction, finalPrice?: number) {
    setBusyId(booking.id);
    try {
      await changeStatus(booking.id, ACTION_TARGET_STATUS[action], finalPrice); // a lista recarrega sozinha
      setCompleting(null);
    } catch (e) {
      Alert.alert('Não foi possível atualizar o pedido', errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  async function handleAction(booking: Booking, action: ProviderBookingAction) {
    if (action === 'concluir') {
      setCompleting(booking);
      return;
    }
    if (action === 'recusar') {
      const confirmed = await confirmAction({
        title: 'Recusar pedido',
        message: `Recusar "${booking.service}" de ${booking.clientName}? O cliente será avisado.`,
        confirmLabel: 'Recusar',
        destructive: true,
      });
      if (!confirmed) return;
    }
    await apply(booking, action);
  }

  function actionsFor(booking: Booking): BookingCardAction[] {
    return providerActions(booking).map(action => ({
      label: ACTION_LABELS[action],
      tone: action === 'recusar' ? 'danger' : 'primary',
      disabled: busyId === booking.id,
      onPress: () => handleAction(booking, action),
    }));
  }

  return (
    <>
      {seller.account && !seller.account.connected && (
        <TouchableOpacity style={styles.banner} onPress={() => router.push('/(tabs)/servicos')} accessibilityRole="button">
          <Ionicons name="alert-circle" size={18} color={Colors.warning} />
          <Text style={styles.bannerText}>Você não aparece na busca dos clientes. Conecte sua conta do Mercado Pago para receber pedidos.</Text>
          <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
        </TouchableOpacity>
      )}
      <StatusTabs
        labels={TABS.map(t => t.label)}
        active={activeTab}
        onChange={setActiveTab}
        activeCount={list.loading ? undefined : list.totalItems}
      />
      <BookingList
        list={list}
        renderItem={item => <BookingCard booking={item} perspective="prestador" actions={actionsFor(item)} />}
        empty={<EmptyState icon="file-tray-outline" title="Nada por aqui" description={TABS[activeTab].empty} />}
      />
      <FinalPriceModal
        visible={completing != null}
        initialPrice={completing?.estimatedPrice}
        submitting={completing != null && busyId === completing.id}
        onCancel={() => setCompleting(null)}
        onConfirm={price => completing && apply(completing, 'concluir', price)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingVertical: 16, backgroundColor: Colors.white },
  title: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF7E6',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  bannerText: { flex: 1, fontSize: 13, color: Colors.textPrimary, fontWeight: '600' },
});

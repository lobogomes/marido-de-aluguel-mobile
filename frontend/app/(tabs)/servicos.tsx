import React, { useEffect, useRef, useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useProviderProfileService } from '../../src/services/ProviderProfileService';
import { errorMessage } from '../../src/services/errorMessage';
import { EmptyState } from '../../src/components/EmptyState';
import { ErrorState } from '../../src/components/ErrorState';
import { LoadingState } from '../../src/components/LoadingState';
import { ProviderOffer } from '../../src/types';
import { confirmAction } from '../../src/utils/confirm';
import { formatCurrency } from '../../src/utils/format';
import { SellerAccountCard } from '../../src/components/SellerAccountCard';
import { useSellerAccount } from '../../src/services/useSellerAccount';

function priceLabel(offer: ProviderOffer): string {
  if (offer.priceMin == null) return 'Sob consulta';
  if (offer.priceMax == null || offer.priceMax === offer.priceMin) return formatCurrency(offer.priceMin);
  return `${formatCurrency(offer.priceMin)} – ${formatCurrency(offer.priceMax)}`;
}

/** Perfil público e serviços do prestador logado. */
export default function ServicosScreen() {
  const { profile, status, error, reload, removeOffer } = useProviderProfileService();
  const [removingId, setRemovingId] = useState<string | null>(null);

  if (status === 'idle') return <Redirect href="/(tabs)" />; // aba só de prestador
  if (status === 'error') return <ErrorState message={error ?? 'Erro ao carregar o perfil.'} onRetry={reload} fullScreen />;
  if (status !== 'ready' && status !== 'missing') return <LoadingState fullScreen />;

  if (!profile) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState
          icon="construct-outline"
          title="Complete seu perfil"
          description="Antes de cadastrar serviços, conte um pouco sobre você e onde atende."
          action={{ label: 'Completar perfil', onPress: () => router.push('/prestador/editar') }}
        />
      </SafeAreaView>
    );
  }

  async function handleRemove(offer: ProviderOffer) {
    const confirmed = await confirmAction({
      title: 'Remover serviço',
      message: `Remover "${offer.name}"? Ele deixa de aparecer para os clientes.`,
      confirmLabel: 'Remover',
      destructive: true,
    });
    if (!confirmed) return;
    setRemovingId(offer.id);
    try {
      await removeOffer(offer.id);
    } catch (e) {
      Alert.alert('Não foi possível remover', errorMessage(e));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Meus serviços</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Perfil</Text>
            <TouchableOpacity onPress={() => router.push('/prestador/editar')} accessibilityRole="button">
              <Text style={styles.link}>Editar</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.bio}>{profile.bio || 'Sem descrição. Conte aos clientes o que você faz.'}</Text>
          <View style={styles.row}>
            <Ionicons
              name={profile.acceptingBookings ? 'checkmark-circle' : profile.available ? 'alert-circle' : 'pause-circle'}
              size={16}
              color={profile.acceptingBookings ? Colors.success : profile.available ? Colors.warning : Colors.textLight}
            />
            <Text style={styles.meta}>
              {profile.acceptingBookings
                ? 'Aparecendo na busca e recebendo pedidos'
                : profile.available
                  ? 'Fora da busca até conectar o Mercado Pago (abaixo)'
                  : 'Pausado: não aparece na busca'}
            </Text>
          </View>
          <View style={styles.row}>
            <Ionicons name="location-outline" size={16} color={profile.location ? Colors.success : Colors.warning} />
            <Text style={styles.meta}>
              {profile.location ? 'Localização definida' : 'Sem localização: você não aparece na busca por proximidade'}
            </Text>
          </View>
        </View>

        <ReceivingSection />

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Serviços ({profile.offers.length})</Text>
          </View>
          {profile.offers.length === 0 ? (
            <Text style={styles.meta}>Cadastre pelo menos um serviço para os clientes poderem agendar com você.</Text>
          ) : (
            profile.offers.map(offer => (
              <View key={offer.id} style={styles.offer}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() => router.push({ pathname: '/prestador/servico', params: { id: offer.id } })}
                  accessibilityRole="button"
                >
                  <Text style={styles.offerName}>{offer.name}</Text>
                  <Text style={styles.meta}>{offer.categoryName} · {priceLabel(offer)}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleRemove(offer)}
                  disabled={removingId === offer.id}
                  accessibilityLabel={`Remover ${offer.name}`}
                  style={styles.iconBtn}
                >
                  <Ionicons name="trash-outline" size={20} color={removingId === offer.id ? Colors.textLight : Colors.danger} />
                </TouchableOpacity>
              </View>
            ))
          )}
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push('/prestador/servico')}
            accessibilityRole="button"
          >
            <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
            <Text style={styles.link}>Adicionar serviço</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Conta Mercado Pago do prestador; só monta com o perfil criado (a API responde 404 sem ele). */
function ReceivingSection() {
  const seller = useSellerAccount();
  const { reload } = useProviderProfileService();
  const connected = seller.account?.connected;
  const previous = useRef(connected);

  // Conectar ou desconectar muda `acceptingBookings` do perfil (aparecer ou não na busca).
  useEffect(() => {
    if (previous.current !== undefined && connected !== undefined && previous.current !== connected) reload();
    previous.current = connected;
  }, [connected, reload]);

  async function handleDisconnect() {
    const confirmed = await confirmAction({
      title: 'Desconectar Mercado Pago',
      message: 'Sem a conta conectada, os clientes não conseguem pagar os serviços que você concluir.',
      confirmLabel: 'Desconectar',
      destructive: true,
    });
    if (confirmed) await seller.disconnect();
  }

  return <SellerAccountCard {...seller} onDisconnect={handleDisconnect} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingVertical: 16, backgroundColor: Colors.white },
  title: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  content: { padding: 16, gap: 12 },
  card: { backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary },
  link: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  bio: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { fontSize: 13, color: Colors.textSecondary, flexShrink: 1 },
  offer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  offerName: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  iconBtn: { padding: 8 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8 },
});

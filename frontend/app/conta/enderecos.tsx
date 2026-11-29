import React, { useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useAddresses } from '../../src/services/useAddresses';
import { formatAddress } from '../../src/services/api/accountApi';
import { errorMessage } from '../../src/services/errorMessage';
import { EmptyState } from '../../src/components/EmptyState';
import { ErrorState } from '../../src/components/ErrorState';
import { LoadingState } from '../../src/components/LoadingState';
import { ModalHeader } from '../../src/components/ModalHeader';
import { SavedAddress } from '../../src/types';
import { confirmAction } from '../../src/utils/confirm';

/** Endereços salvos; o padrão já vem escolhido no novo agendamento. */
export default function EnderecosScreen() {
  const { addresses, loading, error, reload, remove } = useAddresses();
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Volta do formulário: a lista (e o padrão) pode ter mudado.
  useFocusEffect(React.useCallback(() => { reload(); }, [reload]));

  async function handleRemove(address: SavedAddress) {
    const confirmed = await confirmAction({
      title: 'Apagar endereço',
      message: `Apagar "${address.label}"?`,
      confirmLabel: 'Apagar',
      destructive: true,
    });
    if (!confirmed) return;
    setRemovingId(address.id);
    try {
      await remove(address.id);
    } catch (e) {
      Alert.alert('Não foi possível apagar', errorMessage(e));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ModalHeader title="Endereços salvos" />
      {loading ? (
        <LoadingState fullScreen />
      ) : error && addresses.length === 0 ? (
        <ErrorState message={error} onRetry={reload} fullScreen />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {addresses.length === 0 ? (
            <EmptyState
              icon="location-outline"
              title="Nenhum endereço salvo"
              description="Salve sua casa ou trabalho para agendar mais rápido."
            />
          ) : (
            addresses.map(a => (
              <View key={a.id} style={styles.card}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() => router.push({ pathname: '/conta/endereco', params: { id: a.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ${a.label}`}
                >
                  <View style={styles.titleRow}>
                    <Text style={styles.label}>{a.label}</Text>
                    {a.isDefault ? <Text style={styles.badge}>Padrão</Text> : null}
                  </View>
                  <Text style={styles.address}>{formatAddress(a)}</Text>
                  {a.zipCode ? <Text style={styles.zip}>CEP {a.zipCode}</Text> : null}
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleRemove(a)}
                  disabled={removingId === a.id}
                  style={styles.iconBtn}
                  accessibilityLabel={`Apagar ${a.label}`}
                >
                  <Ionicons name="trash-outline" size={20} color={removingId === a.id ? Colors.textLight : Colors.danger} />
                </TouchableOpacity>
              </View>
            ))
          )}
          <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/conta/endereco')} accessibilityRole="button">
            <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
            <Text style={styles.addText}>Adicionar endereço</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 16, padding: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    backgroundColor: '#FFF0EB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: 'hidden',
  },
  address: { fontSize: 13, color: Colors.textSecondary, marginTop: 4, lineHeight: 18 },
  zip: { fontSize: 12, color: Colors.textLight, marginTop: 2 },
  iconBtn: { padding: 8 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14 },
  addText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
});

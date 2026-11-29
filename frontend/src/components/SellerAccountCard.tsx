import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { SellerAccountState } from '../services/useSellerAccount';

type Props = Pick<SellerAccountState, 'account' | 'loading' | 'busy' | 'error' | 'connect'> & {
  onDisconnect: () => void;
};

/** Situação da conta Mercado Pago do prestador e botão para conectar. */
export function SellerAccountCard({ account, loading, busy, error, connect, onDisconnect }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Recebimentos</Text>

      {loading ? (
        <ActivityIndicator color={Colors.primary} />
      ) : account?.connected ? (
        <>
          <View style={styles.row}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
            <Text style={styles.text}>
              Conta do Mercado Pago conectada{account.liveMode === false ? ' (modo de teste)' : ''}.
            </Text>
          </View>
          <Text style={styles.meta}>
            Os pagamentos dos clientes caem direto na sua conta; a taxa da plataforma é descontada na hora.
          </Text>
          <TouchableOpacity onPress={onDisconnect} disabled={busy} style={styles.textBtn}>
            <Text style={styles.disconnect}>Desconectar</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <View style={styles.row}>
            <Ionicons name="alert-circle" size={18} color={Colors.warning} />
            <Text style={styles.text}>Você ainda não aparece na busca dos clientes.</Text>
          </View>
          <Text style={styles.meta}>
            Conecte sua conta do Mercado Pago para receber pedidos: os pagamentos caem direto nela.
          </Text>
          {account?.configured === false ? (
            <Text style={styles.meta}>Os pagamentos ainda estão sendo configurados pela plataforma.</Text>
          ) : (
            <TouchableOpacity
              style={[styles.button, busy && { opacity: 0.6 }]}
              onPress={connect}
              disabled={busy}
              accessibilityRole="button"
            >
              {busy ? <ActivityIndicator color={Colors.white} /> : (
                <Text style={styles.buttonText}>Conectar Mercado Pago</Text>
              )}
            </TouchableOpacity>
          )}
        </>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 10 },
  title: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontSize: 14, color: Colors.textPrimary, flexShrink: 1, fontWeight: '600' },
  meta: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  button: { backgroundColor: Colors.info, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 4 },
  buttonText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  textBtn: { alignSelf: 'flex-start', paddingVertical: 4 },
  disconnect: { fontSize: 13, fontWeight: '600', color: Colors.danger },
  error: { fontSize: 12, color: Colors.danger },
});

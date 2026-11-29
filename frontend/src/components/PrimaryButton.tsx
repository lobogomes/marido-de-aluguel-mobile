import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, ViewStyle } from 'react-native';
import { Colors } from '../constants/colors';

type Props = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  tone?: 'primary' | 'danger';
  style?: ViewStyle;
};

/** Botão principal (salvar, confirmar). Mostra o carregando e bloqueia toque duplo. */
export function PrimaryButton({ label, onPress, loading = false, disabled = false, tone = 'primary', style }: Props) {
  const off = loading || disabled;
  return (
    <TouchableOpacity
      style={[styles.button, tone === 'danger' && styles.danger, off && styles.off, style]}
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: loading }}
    >
      {loading ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.text}>{label}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  danger: { backgroundColor: Colors.danger },
  off: { opacity: 0.6 },
  text: { color: Colors.white, fontSize: 16, fontWeight: '700' },
});

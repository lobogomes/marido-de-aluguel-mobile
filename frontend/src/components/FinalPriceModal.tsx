import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/colors';
import { parsePriceInput, priceToInput } from '../utils/format';

type Props = {
  visible: boolean;
  /** Valor sugerido (a estimativa do pedido). */
  initialPrice?: number;
  submitting?: boolean;
  onCancel: () => void;
  onConfirm: (finalPrice: number) => void;
};

/** Pede o valor final ao concluir um serviço (a API exige `finalPrice` > 0). */
export function FinalPriceModal({ visible, initialPrice, submitting = false, onCancel, onConfirm }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setText(priceToInput(initialPrice));
      setError(null);
    }
  }, [visible, initialPrice]);

  function handleConfirm() {
    const price = parsePriceInput(text);
    if (price == null || price <= 0) {
      setError('Informe um valor maior que zero, ex.: 180,00');
      return;
    }
    onConfirm(price);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.box}>
          <Text style={styles.title}>Concluir serviço</Text>
          <Text style={styles.subtitle}>Quanto o cliente vai pagar? Ele paga pelo app depois da conclusão.</Text>
          <View style={[styles.inputRow, error && styles.inputRowError]}>
            <Text style={styles.prefix}>R$</Text>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              keyboardType="decimal-pad"
              placeholder="0,00"
              autoFocus
              accessibilityLabel="Valor final"
            />
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.buttons}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} disabled={submitting}>
              <Text style={styles.cancelText}>Voltar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, submitting && { opacity: 0.6 }]}
              onPress={handleConfirm}
              disabled={submitting}
              accessibilityRole="button"
            >
              <Text style={styles.confirmText}>{submitting ? 'Salvando…' : 'Concluir'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', padding: 24 },
  box: { backgroundColor: Colors.white, borderRadius: 20, padding: 22, gap: 12, maxWidth: 420, width: '100%', alignSelf: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: Colors.background,
  },
  inputRowError: { borderColor: Colors.danger },
  prefix: { fontSize: 18, fontWeight: '700', color: Colors.textSecondary },
  input: { flex: 1, fontSize: 20, fontWeight: '700', color: Colors.textPrimary, paddingVertical: 12 },
  error: { fontSize: 12, color: Colors.danger },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  cancelBtn: { paddingHorizontal: 18, paddingVertical: 12 },
  cancelText: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary },
  confirmBtn: { backgroundColor: Colors.primary, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12 },
  confirmText: { fontSize: 15, fontWeight: '700', color: Colors.white },
});

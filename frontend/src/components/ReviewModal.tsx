import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { useReviewService } from '../services/ReviewService';
import { errorMessage } from '../services/errorMessage';

const COMMENT_MAX = 1000;
const RATING_LABELS = ['', 'Ruim', 'Regular', 'Bom', 'Muito bom', 'Excelente'];

type Props = {
  /** Agendamento avaliado; `null` fecha o modal. */
  bookingId: string | null;
  providerName?: string;
  onClose: () => void;
  onDone?: () => void;
};

/** Nota de 1 a 5 e comentário opcional, depois do serviço pago. */
export function ReviewModal({ bookingId, providerName, onClose, onDone }: Props) {
  const { submitReview } = useReviewService();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (bookingId) {
      setRating(0);
      setComment('');
      setError(null);
    }
  }, [bookingId]);

  async function handleSend() {
    if (!bookingId) return;
    if (rating < 1) {
      setError('Escolha uma nota de 1 a 5.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      await submitReview(bookingId, rating, comment);
      onClose();
      onDone?.();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal visible={bookingId != null} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.box}>
          <Text style={styles.title}>Como foi o serviço?</Text>
          {providerName ? <Text style={styles.subtitle}>Sua avaliação ajuda outros clientes a escolher {providerName}.</Text> : null}

          <View style={styles.stars} accessibilityRole="adjustable" accessibilityLabel={`Nota ${rating} de 5`}>
            {[1, 2, 3, 4, 5].map(n => (
              <TouchableOpacity key={n} onPress={() => setRating(n)} accessibilityLabel={`${n} estrela${n > 1 ? 's' : ''}`}>
                <Ionicons name={n <= rating ? 'star' : 'star-outline'} size={38} color="#F39C12" />
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.ratingLabel}>{RATING_LABELS[rating] || ' '}</Text>

          <TextInput
            style={styles.input}
            value={comment}
            onChangeText={setComment}
            placeholder="Conte como foi (opcional)"
            multiline
            maxLength={COMMENT_MAX}
            textAlignVertical="top"
            accessibilityLabel="Comentário"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.buttons}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={sending}>
              <Text style={styles.cancelText}>Agora não</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sendBtn, sending && { opacity: 0.6 }]}
              onPress={handleSend}
              disabled={sending}
              accessibilityRole="button"
            >
              <Text style={styles.sendText}>{sending ? 'Enviando…' : 'Enviar avaliação'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', padding: 24 },
  box: { backgroundColor: Colors.white, borderRadius: 20, padding: 22, gap: 10, maxWidth: 420, width: '100%', alignSelf: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 6 },
  ratingLabel: { textAlign: 'center', fontSize: 14, fontWeight: '700', color: Colors.textSecondary },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: Colors.textPrimary,
    minHeight: 90,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  error: { fontSize: 12, color: Colors.danger },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 12 },
  cancelText: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary },
  sendBtn: { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  sendText: { fontSize: 15, fontWeight: '700', color: Colors.white },
});

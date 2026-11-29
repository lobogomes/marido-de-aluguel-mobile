import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

type Props = {
  title: string;
  /** Padrão: voltar para a tela anterior. */
  onClose?: () => void;
};

/** Cabeçalho das telas abertas como modal: fechar à esquerda, título no centro. */
export function ModalHeader({ title, onClose = () => router.back() }: Props) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Fechar" accessibilityRole="button">
        <Ionicons name="close" size={24} color={Colors.textPrimary} />
      </TouchableOpacity>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      <View style={styles.closeBtn} />
    </View>
  );
}

const styles = StyleSheet.create({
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
  title: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
});

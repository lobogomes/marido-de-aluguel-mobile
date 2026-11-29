import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { formatAddress } from '../services/api/accountApi';
import { SavedAddress } from '../types';

type Props = {
  addresses: SavedAddress[];
  /** Texto atual do endereço: a pílula que bate com ele fica marcada. */
  selected: string;
  onSelect: (text: string) => void;
};

/** Atalhos para os endereços salvos no formulário de agendamento (e um para salvar um novo). */
export function SavedAddressChips({ addresses, selected, onSelect }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {addresses.map(a => {
        const text = formatAddress(a);
        const active = text === selected;
        return (
          <TouchableOpacity
            key={a.id}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onSelect(text)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${a.label}: ${text}`}
          >
            <Ionicons name={a.label === 'Trabalho' ? 'briefcase-outline' : 'home-outline'} size={14} color={active ? Colors.white : Colors.primary} />
            <Text style={[styles.text, active && styles.textActive]}>{a.label}</Text>
          </TouchableOpacity>
        );
      })}
      <TouchableOpacity style={styles.chip} onPress={() => router.push('/conta/endereco')} accessibilityRole="button">
        <Ionicons name="add" size={14} color={Colors.primary} />
        <Text style={styles.text}>{addresses.length ? 'Novo' : 'Salvar endereço'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingBottom: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  text: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  textActive: { color: Colors.white },
});

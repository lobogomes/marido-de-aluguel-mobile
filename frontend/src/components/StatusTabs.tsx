import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/colors';

type Props = {
  labels: string[];
  active: number;
  onChange: (index: number) => void;
  /** Total de itens da aba ativa; as outras não mostram contador (evita uma busca por aba). */
  activeCount?: number;
};

/** Abas em formato de "pílula" usadas nas listas de agendamentos e pedidos. */
export function StatusTabs({ labels, active, onChange, activeCount }: Props) {
  return (
    <View style={styles.row}>
      {labels.map((label, i) => {
        const isActive = i === active;
        return (
          <TouchableOpacity
            key={label}
            style={[styles.tab, isActive && styles.tabActive]}
            onPress={() => onChange(i)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text style={[styles.text, isActive && styles.textActive]}>{label}</Text>
            {isActive && activeCount != null && activeCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{activeCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.background,
    gap: 6,
  },
  tabActive: { backgroundColor: Colors.primary },
  text: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  textActive: { color: Colors.white },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
    minWidth: 20,
    alignItems: 'center',
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: Colors.white },
});

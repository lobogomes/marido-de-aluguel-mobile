import React, { ComponentProps } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

type Props = {
  title: string;
  description?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  /** Botão opcional abaixo do texto (ex.: "Buscar profissional"). */
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ title, description, icon = 'search-outline', action }: Props) {
  return (
    <View style={styles.box}>
      <Ionicons name={icon} size={64} color={Colors.border} />
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {action ? (
        <TouchableOpacity style={styles.button} onPress={action.onPress} accessibilityRole="button">
          <Text style={styles.buttonText}>{action.label}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', paddingTop: 60, paddingBottom: 24, gap: 12 },
  title: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, textAlign: 'center' },
  description: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', paddingHorizontal: 40, lineHeight: 20 },
  button: {
    marginTop: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
  },
  buttonText: { fontSize: 15, fontWeight: '700', color: Colors.white },
});

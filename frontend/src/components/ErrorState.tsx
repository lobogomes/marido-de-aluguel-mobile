import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

type Props = {
  message: string;
  onRetry?: () => void;
  fullScreen?: boolean;
};

export function ErrorState({ message, onRetry, fullScreen = false }: Props) {
  return (
    <View style={[styles.box, fullScreen && styles.full]}>
      <Ionicons name="cloud-offline-outline" size={48} color={Colors.textLight} />
      <Text style={styles.text}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity style={styles.button} onPress={onRetry} accessibilityRole="button">
          <Ionicons name="refresh" size={16} color={Colors.white} />
          <Text style={styles.buttonText}>Tentar de novo</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 32, gap: 12 },
  full: { flex: 1, backgroundColor: Colors.background },
  text: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
  },
  buttonText: { color: Colors.white, fontWeight: '700', fontSize: 14 },
});

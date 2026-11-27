import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/colors';

type Props = {
  message?: string;
  /** `true` ocupa a tela toda; `false` é um bloco dentro de uma lista ou seção. */
  fullScreen?: boolean;
};

export function LoadingState({ message, fullScreen = false }: Props) {
  return (
    <View style={[styles.box, fullScreen && styles.full]} accessibilityRole="progressbar">
      <ActivityIndicator size="large" color={Colors.primary} />
      {message ? <Text style={styles.text}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, gap: 12 },
  full: { flex: 1, backgroundColor: Colors.background },
  text: { fontSize: 14, color: Colors.textSecondary },
});

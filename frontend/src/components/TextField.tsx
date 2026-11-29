import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { Colors } from '../constants/colors';

type Props = TextInputProps & {
  label: string;
  /** Mensagem do campo (ex.: `fieldErrors` da API); deixa a borda vermelha. */
  error?: string;
  hint?: string;
};

/** Campo de formulário com rótulo e erro, no padrão visual do app. */
export function TextField({ label, error, hint, style, editable = true, ...input }: Props) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...input}
        editable={editable}
        accessibilityLabel={label}
        placeholderTextColor={Colors.textLight}
        style={[styles.input, !editable && styles.disabled, error ? styles.inputError : null, style]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  disabled: { color: Colors.textSecondary },
  inputError: { borderColor: Colors.danger },
  error: { fontSize: 12, color: Colors.danger },
  hint: { fontSize: 12, color: Colors.textSecondary },
});

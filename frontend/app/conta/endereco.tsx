import React, { useEffect, useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors } from '../../src/constants/colors';
import { useAddresses } from '../../src/services/useAddresses';
import { errorMessage, fieldErrorsOf } from '../../src/services/errorMessage';
import { LoadingState } from '../../src/components/LoadingState';
import { ModalHeader } from '../../src/components/ModalHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { TextField } from '../../src/components/TextField';
import { SavedAddressInput } from '../../src/types';
import { maskZip } from '../../src/utils/format';

const LABELS = ['Casa', 'Trabalho'];

const EMPTY: SavedAddressInput = {
  label: 'Casa', street: '', complement: '', district: '', city: '', state: '', zipCode: '', isDefault: false,
};

/** Novo endereço (sem `id`) ou edição (`?id=`). */
export default function EnderecoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { addresses, loading, save } = useAddresses();
  const [form, setForm] = useState<SavedAddressInput>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(!id);

  useEffect(() => {
    if (!id || loading) return;
    const existing = addresses.find(a => a.id === id);
    if (existing) {
      const { id: _id, ...rest } = existing;
      setForm({ ...EMPTY, ...rest });
    }
    setLoaded(true);
  }, [id, loading, addresses]);

  const set = <K extends keyof SavedAddressInput>(key: K) => (value: SavedAddressInput[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  async function handleSave() {
    setSaving(true);
    setErrors({});
    try {
      await save({ ...form, state: form.state.toUpperCase() }, id);
      router.back();
    } catch (e) {
      const fields = fieldErrorsOf(e);
      setErrors(fields);
      if (Object.keys(fields).length === 0) Alert.alert('Não foi possível salvar', errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return <LoadingState fullScreen />;

  return (
    <SafeAreaView style={styles.safe}>
      <ModalHeader title={id ? 'Editar endereço' : 'Novo endereço'} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Nome</Text>
          <View style={styles.chips}>
            {LABELS.map(l => (
              <TouchableOpacity
                key={l}
                style={[styles.chip, form.label === l && styles.chipActive]}
                onPress={() => set('label')(l)}
                accessibilityRole="radio"
                accessibilityState={{ selected: form.label === l }}
              >
                <Text style={[styles.chipText, form.label === l && styles.chipTextActive]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextField label="Ou dê outro nome" value={form.label} onChangeText={set('label')} maxLength={50} error={errors.label} />
          <TextField label="Rua e número" value={form.street} onChangeText={set('street')} placeholder="Rua das Flores, 123" autoComplete="street-address" error={errors.street} />
          <TextField label="Complemento (opcional)" value={form.complement} onChangeText={set('complement')} placeholder="Apto 42, bloco B" error={errors.complement} />
          <TextField label="Bairro (opcional)" value={form.district} onChangeText={set('district')} error={errors.district} />
          <View style={styles.row}>
            <View style={{ flex: 3 }}>
              <TextField label="Cidade" value={form.city} onChangeText={set('city')} error={errors.city} />
            </View>
            <View style={{ flex: 1 }}>
              <TextField
                label="UF"
                value={form.state}
                onChangeText={t => set('state')(t.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase())}
                autoCapitalize="characters"
                placeholder="SP"
                error={errors.state}
              />
            </View>
          </View>
          <TextField
            label="CEP (opcional)"
            value={form.zipCode}
            onChangeText={t => set('zipCode')(maskZip(t))}
            keyboardType="number-pad"
            placeholder="01310-100"
            error={errors.zipCode}
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Usar como padrão nos agendamentos</Text>
            <Switch
              value={form.isDefault}
              onValueChange={set('isDefault')}
              trackColor={{ true: Colors.primary, false: Colors.border }}
              accessibilityLabel="Usar como padrão"
            />
          </View>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="Salvar endereço" onPress={handleSave} loading={saving} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, paddingBottom: 120 },
  card: { backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 14 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  chipTextActive: { color: Colors.white },
  row: { flexDirection: 'row', gap: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchLabel: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  footer: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.white,
    padding: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
});

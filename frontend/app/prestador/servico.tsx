import React, { useState } from 'react';
import {
  ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useCategoryService } from '../../src/services/CategoryService';
import { useProviderProfileService } from '../../src/services/ProviderProfileService';
import { errorMessage } from '../../src/services/errorMessage';
import { ErrorState } from '../../src/components/ErrorState';
import { LoadingState } from '../../src/components/LoadingState';
import { priceToInput } from '../../src/utils/format';
import { OfferFormErrors, validateOfferForm } from '../../src/utils/offerForm';

/** Cadastra (sem `id`) ou edita (`?id=`) um serviço do prestador logado. */
export default function ServicoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { profile, saveOffer } = useProviderProfileService();
  const { categories, loading: loadingCategories, error: categoriesError, reload: reloadCategories } = useCategoryService();
  const existing = id ? profile?.offers.find(o => o.id === id) : undefined;

  const [categoryId, setCategoryId] = useState(existing?.categoryId ?? '');
  const [name, setName] = useState(existing?.name ?? '');
  const [priceMin, setPriceMin] = useState(priceToInput(existing?.priceMin));
  const [priceMax, setPriceMax] = useState(priceToInput(existing?.priceMax));
  const [errors, setErrors] = useState<OfferFormErrors>({});
  const [saving, setSaving] = useState(false);

  if (categoriesError) return <ErrorState message={categoriesError} onRetry={reloadCategories} fullScreen />;
  if (loadingCategories) return <LoadingState fullScreen />;

  async function handleSave() {
    const result = validateOfferForm({ categoryId, name, priceMin, priceMax });
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0) return;

    setSaving(true);
    try {
      await saveOffer({ categoryId, name, priceMin: result.priceMin, priceMax: result.priceMax }, existing?.id);
      router.back();
    } catch (e) {
      Alert.alert('Não foi possível salvar', errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn} accessibilityLabel="Fechar">
          <Ionicons name="close" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{existing ? 'Editar serviço' : 'Novo serviço'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.label}>Categoria</Text>
          <View style={styles.chips}>
            {categories.map(c => {
              const selected = c.id === categoryId;
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.chip, selected && styles.chipActive]}
                  onPress={() => setCategoryId(c.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextActive]}>{c.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {errors.categoryId ? <Text style={styles.error}>{errors.categoryId}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Nome do serviço</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            value={name}
            onChangeText={setName}
            placeholder="Ex.: Troca de chuveiro"
            maxLength={255}
            accessibilityLabel="Nome do serviço"
          />
          {errors.name ? <Text style={styles.error}>{errors.name}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Preço (opcional)</Text>
          <Text style={styles.meta}>Deixe em branco para "sob consulta". O valor final você informa ao concluir.</Text>
          <View style={styles.priceRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.meta}>A partir de</Text>
              <TextInput
                style={[styles.input, errors.priceMin && styles.inputError]}
                value={priceMin}
                onChangeText={setPriceMin}
                placeholder="80,00"
                keyboardType="decimal-pad"
                accessibilityLabel="Preço mínimo"
              />
              {errors.priceMin ? <Text style={styles.error}>{errors.priceMin}</Text> : null}
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.meta}>Até</Text>
              <TextInput
                style={[styles.input, errors.priceMax && styles.inputError]}
                value={priceMax}
                onChangeText={setPriceMax}
                placeholder="150,00"
                keyboardType="decimal-pad"
                accessibilityLabel="Preço máximo"
              />
              {errors.priceMax ? <Text style={styles.error}>{errors.priceMax}</Text> : null}
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
          accessibilityRole="button"
        >
          {saving ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.saveText}>Salvar serviço</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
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
  headerTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  content: { padding: 16, gap: 12, paddingBottom: 120 },
  card: { backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 10 },
  label: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
  meta: { fontSize: 13, color: Colors.textSecondary },
  error: { fontSize: 12, color: Colors.danger },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  chipTextActive: { color: Colors.white },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inputError: { borderColor: Colors.danger },
  priceRow: { flexDirection: 'row', gap: 12 },
  footer: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.white,
    padding: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  saveText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
});

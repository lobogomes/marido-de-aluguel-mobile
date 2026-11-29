import React, { useState } from 'react';
import {
  ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useLocationService } from '../../src/services/LocationService';
import { useProviderProfileService } from '../../src/services/ProviderProfileService';
import { errorMessage } from '../../src/services/errorMessage';
import { Coordinates } from '../../src/types';

const BIO_MAX = 1000;
const RESPONSE_TIME_MAX = 50;

/** Cria (primeiro acesso do prestador) ou edita o perfil público. */
export default function EditarPerfilPrestadorScreen() {
  const { profile, saveProfile } = useProviderProfileService();
  const { coords, city, status: locationStatus, refresh: refreshLocation } = useLocationService();
  const creating = !profile;

  const [bio, setBio] = useState(profile?.bio ?? '');
  const [responseTime, setResponseTime] = useState(profile?.responseTime ?? '');
  const [available, setAvailable] = useState(profile?.available ?? true);
  // No primeiro acesso já sugere a posição atual: sem localização o prestador não aparece na busca por proximidade.
  const [location, setLocation] = useState<Coordinates | null>(profile ? profile.location ?? null : coords);
  const [saving, setSaving] = useState(false);

  async function applyCurrentLocation() {
    const current = coords ?? (await refreshLocation());
    if (current) setLocation(current);
    else Alert.alert('Localização indisponível', 'Permita o acesso à localização nas configurações do aparelho.');
  }

  async function handleSave() {
    setSaving(true);
    try {
      await saveProfile({ bio, responseTime, available, location });
    } catch (e) {
      Alert.alert('Não foi possível salvar', errorMessage(e));
      return;
    } finally {
      setSaving(false);
    }
    // Primeiro acesso: o próximo passo é cadastrar os serviços.
    if (creating) router.replace('/(tabs)/servicos');
    else router.back();
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn} accessibilityLabel="Fechar">
          <Ionicons name="close" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{creating ? 'Completar perfil' : 'Editar perfil'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.label}>Sobre você</Text>
          <TextInput
            style={styles.textArea}
            value={bio}
            onChangeText={setBio}
            placeholder="Ex.: Eletricista há 10 anos, atendo residências e pequenos comércios."
            multiline
            maxLength={BIO_MAX}
            textAlignVertical="top"
            accessibilityLabel="Sobre você"
          />
          <Text style={styles.hint}>{bio.length}/{BIO_MAX}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Tempo médio de resposta</Text>
          <TextInput
            style={styles.input}
            value={responseTime}
            onChangeText={setResponseTime}
            placeholder="Ex.: até 1 hora"
            maxLength={RESPONSE_TIME_MAX}
            accessibilityLabel="Tempo médio de resposta"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Onde você atende</Text>
          <View style={styles.row}>
            <Ionicons name="location-outline" size={18} color={location ? Colors.success : Colors.warning} />
            <Text style={styles.meta}>
              {location
                ? `Localização definida${city && location === coords ? ` (${city})` : ''}`
                : 'Sem localização: você não aparece na busca por proximidade.'}
            </Text>
          </View>
          <View style={styles.row}>
            <TouchableOpacity style={styles.outlineBtn} onPress={applyCurrentLocation} disabled={locationStatus === 'loading'}>
              <Ionicons name="navigate-outline" size={16} color={Colors.primary} />
              <Text style={styles.outlineText}>Usar minha localização atual</Text>
            </TouchableOpacity>
            {location ? (
              <TouchableOpacity onPress={() => setLocation(null)} style={styles.textBtn}>
                <Text style={styles.removeText}>Remover</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={[styles.card, styles.switchRow]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Recebendo pedidos</Text>
            <Text style={styles.meta}>Desligado, você some da busca até ligar de novo.</Text>
          </View>
          <Switch
            value={available}
            onValueChange={setAvailable}
            trackColor={{ true: Colors.primary, false: Colors.border }}
            accessibilityLabel="Recebendo pedidos"
          />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
          accessibilityRole="button"
        >
          {saving ? <ActivityIndicator color={Colors.white} /> : (
            <Text style={styles.saveText}>{creating ? 'Continuar' : 'Salvar'}</Text>
          )}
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
  hint: { fontSize: 11, color: Colors.textLight, alignSelf: 'flex-end' },
  meta: { fontSize: 13, color: Colors.textSecondary, flexShrink: 1 },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  textArea: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: Colors.textPrimary,
    lineHeight: 20,
    minHeight: 110,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  outlineText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  textBtn: { paddingHorizontal: 8, paddingVertical: 8 },
  removeText: { fontSize: 13, fontWeight: '600', color: Colors.danger },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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

import React, { useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Colors } from '../../src/constants/colors';
import { useAuthService } from '../../src/services/AuthService';
import { useAccountService } from '../../src/services/AccountService';
import { errorMessage } from '../../src/services/errorMessage';
import { ModalHeader } from '../../src/components/ModalHeader';

type Prefs = { notifyPush: boolean; notifyEmail: boolean };

const OPTIONS: { key: keyof Prefs; title: string; description: string }[] = [
  {
    key: 'notifyPush',
    title: 'Notificações no celular',
    description: 'Novos pedidos, confirmações, serviço concluído e pagamentos.',
  },
  {
    key: 'notifyEmail',
    title: 'E-mails',
    description: 'Resumo dos avisos importantes: pedidos, cancelamentos e pagamentos.',
  },
];

/** Liga e desliga os avisos. Salva na hora; se falhar, volta o interruptor. */
export default function NotificacoesScreen() {
  const { user } = useAuthService();
  const { updatePreferences } = useAccountService();
  const [prefs, setPrefs] = useState<Prefs>({
    notifyPush: user?.notifyPush ?? true,
    notifyEmail: user?.notifyEmail ?? true,
  });
  const [saving, setSaving] = useState(false);

  async function toggle(key: keyof Prefs, value: boolean) {
    const previous = prefs;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setSaving(true);
    try {
      await updatePreferences(next);
    } catch (e) {
      setPrefs(previous);
      Alert.alert('Não foi possível salvar', errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ModalHeader title="Notificações" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          {OPTIONS.map((o, i) => (
            <View key={o.key} style={[styles.row, i > 0 && styles.divider]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{o.title}</Text>
                <Text style={styles.description}>{o.description}</Text>
              </View>
              <Switch
                value={prefs[o.key]}
                onValueChange={v => toggle(o.key, v)}
                disabled={saving}
                trackColor={{ true: Colors.primary, false: Colors.border }}
                accessibilityLabel={o.title}
              />
            </View>
          ))}
        </View>
        <Text style={styles.note}>
          Para receber no celular, permita também as notificações do app nas configurações do aparelho.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12 },
  card: { backgroundColor: Colors.white, borderRadius: 16, paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  title: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  description: { fontSize: 13, color: Colors.textSecondary, marginTop: 2, lineHeight: 18 },
  note: { fontSize: 12, color: Colors.textSecondary, paddingHorizontal: 4, lineHeight: 18 },
});

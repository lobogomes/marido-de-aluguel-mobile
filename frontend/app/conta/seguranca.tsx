import React, { useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Colors } from '../../src/constants/colors';
import { useAccountService } from '../../src/services/AccountService';
import { errorMessage, fieldErrorsOf } from '../../src/services/errorMessage';
import { ModalHeader } from '../../src/components/ModalHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { TextField } from '../../src/components/TextField';
import { confirmAction } from '../../src/utils/confirm';

/** Trocar a senha e excluir a conta (exigência da LGPD e das lojas). */
export default function SegurancaScreen() {
  const { changePassword, deleteAccount } = useAccountService();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [changing, setChanging] = useState(false);

  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState(false);

  async function handleChangePassword() {
    if (next !== confirm) {
      setErrors({ confirm: 'As senhas não conferem.' });
      return;
    }
    setChanging(true);
    setErrors({});
    try {
      await changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      Alert.alert('Senha alterada', 'Use a nova senha no próximo login.');
    } catch (e) {
      const fields = fieldErrorsOf(e);
      setErrors(Object.keys(fields).length ? fields : { currentPassword: errorMessage(e) });
    } finally {
      setChanging(false);
    }
  }

  async function handleDelete() {
    if (!deletePassword) {
      setDeleteError('Confirme com a sua senha.');
      return;
    }
    const confirmed = await confirmAction({
      title: 'Excluir conta',
      message: 'Seus dados pessoais serão apagados e você não poderá mais entrar com esta conta. Isso não pode ser desfeito.',
      confirmLabel: 'Excluir conta',
      destructive: true,
    });
    if (!confirmed) return;
    setDeleting(true);
    setDeleteError(undefined);
    try {
      await deleteAccount(deletePassword);
      router.replace('/(auth)/login');
      Alert.alert('Conta excluída', 'Seus dados pessoais foram apagados.');
    } catch (e) {
      setDeleteError(errorMessage(e));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ModalHeader title="Senha e conta" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>Trocar senha</Text>
          <TextField label="Senha atual" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" error={errors.currentPassword} />
          <TextField label="Nova senha" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" hint="Mínimo de 6 caracteres." error={errors.newPassword} />
          <TextField label="Repita a nova senha" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" error={errors.confirm} />
          <PrimaryButton label="Trocar senha" onPress={handleChangePassword} loading={changing} disabled={!current || !next} />
        </View>

        <View style={[styles.card, styles.dangerCard]}>
          <Text style={[styles.title, { color: Colors.danger }]}>Excluir conta</Text>
          <Text style={styles.text}>
            Apagamos seu nome, telefone, e-mail, foto e endereços. O histórico de serviços e pagamentos é mantido
            sem os seus dados, porque também pertence à outra parte. Não é possível excluir com agendamentos em
            aberto ou serviços sem pagar.
          </Text>
          <TextField
            label="Sua senha"
            value={deletePassword}
            onChangeText={setDeletePassword}
            secureTextEntry
            autoComplete="current-password"
            error={deleteError}
          />
          <PrimaryButton label="Excluir minha conta" tone="danger" onPress={handleDelete} loading={deleting} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 14 },
  dangerCard: { borderWidth: 1, borderColor: '#F5C6C6' },
  title: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary },
  text: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
});

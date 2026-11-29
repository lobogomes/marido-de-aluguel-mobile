import React, { useState } from 'react';
import { ActivityIndicator, Alert, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useAuthService } from '../../src/services/AuthService';
import { useAccountService } from '../../src/services/AccountService';
import { errorMessage, fieldErrorsOf } from '../../src/services/errorMessage';
import { Avatar } from '../../src/components/Avatar';
import { ModalHeader } from '../../src/components/ModalHeader';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { TextField } from '../../src/components/TextField';
import { AvatarSource, PhotoPermissionError, pickAvatar } from '../../src/utils/avatarPicker';
import { maskPhone } from '../../src/utils/format';

/** Foto, nome e telefone. O e-mail é o login e não muda aqui. */
export default function EditarContaScreen() {
  const { user } = useAuthService();
  const { updateProfile, uploadAvatar, removeAvatar } = useAccountService();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(maskPhone(user?.phone ?? ''));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  if (!user) return null;

  async function handleSave() {
    setSaving(true);
    setErrors({});
    try {
      await updateProfile({ name, phone });
      router.back();
    } catch (e) {
      const fields = fieldErrorsOf(e);
      setErrors(fields);
      if (Object.keys(fields).length === 0) Alert.alert('Não foi possível salvar', errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function changePhoto(source: AvatarSource) {
    try {
      const uri = await pickAvatar(source);
      if (!uri) return;
      setUploading(true);
      await uploadAvatar(uri);
    } catch (e) {
      Alert.alert('Não foi possível trocar a foto', e instanceof PhotoPermissionError ? e.message : errorMessage(e));
    } finally {
      setUploading(false);
    }
  }

  async function deletePhoto() {
    setUploading(true);
    try {
      await removeAvatar();
    } catch (e) {
      Alert.alert('Não foi possível remover a foto', errorMessage(e));
    } finally {
      setUploading(false);
    }
  }

  function openPhotoOptions() {
    // Na web não há câmera pelo picker: vai direto para a escolha de arquivo.
    if (Platform.OS === 'web') {
      changePhoto('galeria');
      return;
    }
    Alert.alert('Foto de perfil', undefined, [
      { text: 'Tirar foto', onPress: () => changePhoto('camera') },
      { text: 'Escolher da galeria', onPress: () => changePhoto('galeria') },
      ...(user?.avatar ? [{ text: 'Remover foto', style: 'destructive' as const, onPress: deletePhoto }] : []),
      { text: 'Cancelar', style: 'cancel' as const },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ModalHeader title="Editar perfil" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.avatarBox} onPress={openPhotoOptions} disabled={uploading} accessibilityLabel="Trocar foto de perfil">
          <Avatar name={user.name} uri={user.avatar} size={104} />
          <View style={styles.cameraBadge}>
            {uploading ? <ActivityIndicator color={Colors.white} size="small" /> : <Ionicons name="camera" size={18} color={Colors.white} />}
          </View>
        </TouchableOpacity>
        <Text style={styles.photoHint}>Toque na foto para trocar</Text>

        <View style={styles.card}>
          <TextField label="Nome" value={name} onChangeText={setName} autoComplete="name" maxLength={255} error={errors.name} />
          <TextField
            label="Telefone"
            value={phone}
            onChangeText={t => setPhone(maskPhone(t))}
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="(11) 91234-5678"
            error={errors.phone}
          />
          <TextField label="E-mail" value={user.email} editable={false} hint="O e-mail é o seu login e não pode ser alterado." />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="Salvar" onPress={handleSave} loading={saving} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12, paddingBottom: 120 },
  avatarBox: { alignSelf: 'center', marginTop: 8 },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  photoHint: { textAlign: 'center', fontSize: 12, color: Colors.textSecondary },
  card: { backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 16 },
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

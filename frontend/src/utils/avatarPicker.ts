import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Lado da foto enviada: o servidor também reduz para 512 px, então não adianta mandar maior. */
export const AVATAR_SIZE = 512;

export type AvatarSource = 'camera' | 'galeria';

/** Permissão negada: a mensagem (em português) pode ir direto para a tela. */
export class PhotoPermissionError extends Error {}

/**
 * Abre a câmera ou a galeria, recorta em quadrado e reduz para [AVATAR_SIZE] px em JPEG
 * (envio mais rápido e sem os metadados da foto original). `null` se o usuário desistir.
 * Lança [PhotoPermissionError] se a permissão for negada.
 */
export async function pickAvatar(source: AvatarSource): Promise<string | null> {
  const permission = source === 'camera'
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new PhotoPermissionError(source === 'camera'
      ? 'Permita o acesso à câmera nas configurações do aparelho.'
      : 'Permita o acesso às fotos nas configurações do aparelho.');
  }

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 };
  const result = source === 'camera'
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;

  const context = ImageManipulator.manipulate(asset.uri);
  context.resize(asset.width >= asset.height ? { width: AVATAR_SIZE } : { height: AVATAR_SIZE });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return saved.uri;
}

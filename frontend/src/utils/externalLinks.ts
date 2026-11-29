import { Alert } from 'react-native';
import * as StoreReview from 'expo-store-review';
import * as WebBrowser from 'expo-web-browser';

/** Abre política de privacidade / termos; sem URL configurada (`EXPO_PUBLIC_*`), avisa que vem em breve. */
export async function openLegal(url: string): Promise<void> {
  if (!url) {
    Alert.alert('Em breve', 'Este documento estará disponível em breve.');
    return;
  }
  await WebBrowser.openBrowserAsync(url);
}

/**
 * Pede a avaliação na loja (janela nativa do iOS/Android). Só funciona com o app publicado;
 * antes disso (ou se a loja não deixar), explica em vez de não fazer nada.
 */
export async function rateApp(): Promise<void> {
  try {
    if (await StoreReview.hasAction()) {
      await StoreReview.requestReview();
      return;
    }
  } catch {
    // Cai no aviso abaixo.
  }
  Alert.alert('Avaliar o app', 'A avaliação na loja ficará disponível quando o app for publicado. Obrigado pelo carinho!');
}

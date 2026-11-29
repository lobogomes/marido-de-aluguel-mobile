import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { deviceApi } from './api/deviceApi';
import { useAuthService } from './AuthService';
import { routeForNotification } from '../utils/notificationRoute';

type PushServiceValue = {
  /** Chamar antes do logout: o aparelho para de receber push desta conta. */
  unregister: () => Promise<void>;
};

const PushContext = createContext<PushServiceValue | null>(null);

// Com o app aberto, a notificação também aparece (banner + som).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** `projectId` do EAS: o Expo precisa dele para gerar o token. Sem ele (projeto ainda sem EAS), não há push. */
function easProjectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/**
 * Pede permissão e devolve o token do Expo Push Service, ou `null` quando não dá
 * (web, emulador, permissão negada, projeto sem EAS). Nunca lança: push é opcional.
 */
export async function obtainPushToken(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  const projectId = easProjectId();
  if (!projectId) {
    console.warn('[push] Sem projectId do EAS em app.json (extra.eas.projectId): notificações desligadas.');
    return null;
  }
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Avisos',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return null;
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch (e) {
    console.warn('[push] Não foi possível obter o token:', e);
    return null;
  }
}

export function PushServiceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthService();
  const token = useRef<string | null>(null);
  const userType = user?.type;
  const userId = user?.id;
  // Evita abrir de novo a mesma notificação quando o efeito roda outra vez.
  const handled = useRef<string | null>(null);

  // Entrou (ou trocou de conta): registra o aparelho para esta conta.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    obtainPushToken().then(async t => {
      if (!active || !t) return;
      try {
        await deviceApi.register(t, Platform.OS === 'ios' ? 'ios' : 'android');
        token.current = t;
      } catch (e) {
        console.warn('[push] Falha ao registrar o aparelho:', e);
      }
    });
    return () => {
      active = false;
    };
  }, [userId]);

  // Toque na notificação: abre a tela indicada (também quando o app estava fechado).
  useEffect(() => {
    if (!userType || Platform.OS === 'web') return;
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      if (handled.current === id) return;
      handled.current = id;
      const route = routeForNotification(response.notification.request.content.data, userType);
      if (route) router.push(route as never);
    };
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => undefined);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [userType]);

  const unregister = useCallback(async () => {
    const t = token.current;
    token.current = null;
    if (!t) return;
    try {
      await deviceApi.unregister(t);
    } catch {
      // Sem rede no logout: o backend troca o dono do token no próximo login neste aparelho.
    }
  }, []);

  const value = useMemo(() => ({ unregister }), [unregister]);
  return <PushContext.Provider value={value}>{children}</PushContext.Provider>;
}

export function usePushService(): PushServiceValue {
  const ctx = useContext(PushContext);
  if (!ctx) throw new Error('usePushService deve ser usado dentro de PushServiceProvider');
  return ctx;
}

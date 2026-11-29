import { UserType } from '../types';

/**
 * Para onde ir ao tocar numa notificação. O backend manda `screen` (e `bookingId`);
 * só estes valores são aceitos, nada vindo da notificação vira rota direto.
 */
export function routeForNotification(
  data: Record<string, unknown> | undefined,
  userType: UserType | undefined,
): string | null {
  const screen = typeof data?.screen === 'string' ? data.screen : null;
  const bookingId = typeof data?.bookingId === 'string' && /^[0-9a-f-]{36}$/i.test(data.bookingId) ? data.bookingId : null;

  if (userType === 'prestador') {
    if (screen === 'servicos') return '/(tabs)/servicos';
    return '/(tabs)/pedidos';
  }
  if (screen === 'pagamento' && bookingId) return `/pagamento/${bookingId}`;
  return '/(tabs)/agendamentos';
}

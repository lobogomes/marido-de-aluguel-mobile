import { ApiSellerAccountStatus, SellerAccount } from '../../types';
import { apiRequest } from './apiClient';

/** Conta Mercado Pago do prestador logado (`/providers/me/mercadopago`). */
export const sellerAccountApi = {
  async status(): Promise<SellerAccount> {
    const s = await apiRequest<ApiSellerAccountStatus>('/providers/me/mercadopago');
    return { configured: s.configured, connected: s.connected, liveMode: s.liveMode ?? undefined };
  },

  /** URL da autorização no Mercado Pago, para abrir no navegador. */
  async connectUrl(): Promise<string> {
    return (await apiRequest<{ url: string }>('/providers/me/mercadopago/connect', { method: 'POST' })).url;
  },

  async disconnect(): Promise<void> {
    await apiRequest<void>('/providers/me/mercadopago', { method: 'DELETE' });
  },
};

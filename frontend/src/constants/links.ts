/**
 * Links e contatos públicos. URLs vêm do `.env` (`EXPO_PUBLIC_*`) para trocar sem novo build de código;
 * vazias, o app mostra "em breve" (as páginas legais são a tarefa T6.3).
 */
export const LINKS = {
  privacyPolicy: process.env.EXPO_PUBLIC_PRIVACY_URL ?? '',
  termsOfUse: process.env.EXPO_PUBLIC_TERMS_URL ?? '',
  supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? 'suporte@maridodealuguel.com.br',
  /** Só dígitos com DDI, ex.: 5511912345678. Vazio esconde o botão de WhatsApp. */
  supportWhatsapp: process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP ?? '',
};

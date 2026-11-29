import { UserType } from '../types';

/** Primeira tela depois do login: o prestador cai nos pedidos; o cliente, no início. */
export function homeHref(type: UserType | undefined): '/(tabs)' | '/(tabs)/pedidos' {
  return type === 'prestador' ? '/(tabs)/pedidos' : '/(tabs)';
}

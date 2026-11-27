import { ApiError } from './api/apiClient';

/** Mensagem para exibir na tela a partir de qualquer erro de chamada à API. */
export function errorMessage(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Erro inesperado. Tente novamente.';
}

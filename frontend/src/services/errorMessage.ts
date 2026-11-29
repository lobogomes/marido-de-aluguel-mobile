import { ApiError } from './api/apiClient';

/** Mensagem para exibir na tela a partir de qualquer erro de chamada à API. */
export function errorMessage(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Erro inesperado. Tente novamente.';
}

/** Erros por campo da validação da API (`fieldErrors`), para mostrar embaixo de cada campo. */
export function fieldErrorsOf(e: unknown): Record<string, string> {
  return e instanceof ApiError && e.fieldErrors ? e.fieldErrors : {};
}

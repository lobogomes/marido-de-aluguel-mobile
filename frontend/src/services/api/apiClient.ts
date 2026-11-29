import { apiConfig } from './apiConfig';
import { refreshSession } from './authSession';
import { tokenStorage } from './tokenStorage';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors: Record<string, string> | null = null,
  ) {
    super(message);
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  auth?: boolean; // false para rotas públicas
};

let onSessionExpired: (() => void) | null = null;

/** O AuthService registra aqui o que fazer quando a renovação da sessão falha (logout). */
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

function buildQuery(query: RequestOptions['query']): string {
  const parts = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

async function execute(path: string, options: RequestOptions): Promise<Response> {
  const { method = 'GET', body, query, auth = true } = options;

  // FormData (upload de foto) vai como está: o fetch monta o multipart e o boundary.
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (auth) {
    const tokens = await tokenStorage.get();
    if (tokens) headers.Authorization = `Bearer ${tokens.accessToken}`;
  }

  try {
    return await fetch(`${apiConfig.apiUrl}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor.');
  }
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // Formato do GlobalExceptionHandler: { status, error, message, fieldErrors }
    throw new ApiError(response.status, data?.message ?? fallbackMessage(response.status), data?.fieldErrors ?? null);
  }
  return data as T;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await execute(path, options);

  // Access token expirado: renova uma vez e repete. Se falhar, encerra a sessão.
  if (response.status === 401 && options.auth !== false) {
    if (await refreshSession()) {
      return parse<T>(await execute(path, options));
    }
    onSessionExpired?.();
  }

  return parse<T>(response);
}

/**
 * Texto em português quando a resposta não traz `message` (ex.: 401 do filtro de segurança,
 * 502 de um proxy). As mensagens do backend já vêm em português.
 */
export function fallbackMessage(status: number): string {
  if (status === 401) return 'Sua sessão expirou. Entre novamente.';
  if (status === 403) return 'Você não tem permissão para fazer isso.';
  if (status === 404) return 'Não encontrado.';
  if (status === 409) return 'Não foi possível concluir: os dados mudaram. Atualize e tente de novo.';
  if (status === 429) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
  if (status >= 500) return 'O servidor está com problemas. Tente novamente em instantes.';
  return 'Não foi possível concluir a operação. Tente novamente.';
}

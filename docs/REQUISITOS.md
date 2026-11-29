# Requisitos de Integração — Frontend ↔ API

Atualizado em 29/11/2026. Este documento lista o que precisa ser integrado ou implementado, por fluxo.

---

## 1. Exemplo: como integrar a API no frontend

Padrão genérico em 4 peças. Siga a mesma estrutura para cada recurso (auth, providers, bookings…).

```
src/
  services/
    api/
      tokenStorage.ts     → guarda/lê o JWT
      apiClient.ts        → fetch base: URL, token, erros
      categoryApi.ts      → chamadas de um recurso (1 arquivo por recurso)
    CategoryService.tsx   → Context + Provider + useCategoryService()
  types/index.ts          → tipos da API e do app
```

### 1.1 Guardar o token — `src/services/api/tokenStorage.ts`

Requer `npx expo install expo-secure-store`. O SecureStore não funciona na web, então lá usamos `localStorage`.

```ts
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'auth.accessToken';

export const tokenStorage = {
  async get(): Promise<string | null> {
    if (Platform.OS === 'web') return localStorage.getItem(KEY);
    return SecureStore.getItemAsync(KEY);
  },
  async set(token: string): Promise<void> {
    if (Platform.OS === 'web') return localStorage.setItem(KEY, token);
    await SecureStore.setItemAsync(KEY, token);
  },
  async clear(): Promise<void> {
    if (Platform.OS === 'web') return localStorage.removeItem(KEY);
    await SecureStore.deleteItemAsync(KEY);
  },
};
```

### 1.2 Cliente HTTP — `src/services/api/apiClient.ts`

Um único ponto que monta a URL, coloca o token e transforma erro HTTP em `ApiError`.

```ts
import { tokenStorage } from './tokenStorage';

// Defina EXPO_PUBLIC_API_URL no frontend/.env
// Emulador Android: use http://10.0.2.2:8080/api (localhost aponta para o próprio emulador)
// Celular físico: use o IP da sua máquina na rede, ex. http://192.168.0.10:8080/api
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080/api';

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

function buildQuery(query: RequestOptions['query']): string {
  const parts = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = await tokenStorage.get();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor.');
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // Formato do GlobalExceptionHandler: { status, error, message, fieldErrors }
    throw new ApiError(response.status, data?.message ?? `Erro ${response.status}`, data?.fieldErrors ?? null);
  }

  return data as T;
}
```

### 1.3 Chamadas de um recurso — `src/services/api/categoryApi.ts`

Só descreve endpoints. Sem estado, sem React.

```ts
import { apiRequest } from './apiClient';
import { ApiCategory, ServiceCategory } from '../../types';

// Converte o formato da API para o formato usado nas telas
// Atenção: hoje o app usa ids em texto ("eletrica"); a API usa números (1).
// Ao integrar, quem filtra por categoria passa a usar o id numérico como string.
const toCategory = (c: ApiCategory): ServiceCategory => ({
  id: String(c.id),
  name: c.name,
  icon: c.icon,
  color: c.color,
  description: c.description ?? '',
});

export const categoryApi = {
  async list(): Promise<ServiceCategory[]> {
    const data = await apiRequest<ApiCategory[]>('/categories', { auth: false });
    return data.map(toCategory);
  },
};
```

Em `src/types/index.ts` (tipos sempre centralizados):

```ts
// Formato exato que o backend devolve
export type ApiCategory = {
  id: number;
  name: string;
  icon: string;
  color: string;
  description: string | null;
};
```

### 1.4 Service com Context — `src/services/CategoryService.tsx`

Guarda o estado (dados, carregando, erro) e expõe pelo hook `useXxxService()`.

```tsx
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { categoryApi } from './api/categoryApi';
import { ApiError } from './api/apiClient';
import { ServiceCategory } from '../types';

type CategoryServiceValue = {
  categories: ServiceCategory[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

const CategoryContext = createContext<CategoryServiceValue | null>(null);

export function CategoryServiceProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCategories(await categoryApi.list());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Erro inesperado.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return (
    <CategoryContext.Provider value={{ categories, loading, error, reload }}>
      {children}
    </CategoryContext.Provider>
  );
}

export function useCategoryService(): CategoryServiceValue {
  const ctx = useContext(CategoryContext);
  if (!ctx) throw new Error('useCategoryService deve ser usado dentro de CategoryServiceProvider');
  return ctx;
}
```

Registre o Provider em `app/_layout.tsx` junto dos outros, e na tela:

```tsx
const { categories, loading, error, reload } = useCategoryService();

if (loading) return <ActivityIndicator />;
if (error) return <ErrorState message={error} onRetry={reload} />;
// renderiza categories...
```

### 1.5 Teste — `src/services/api/__tests__/apiClient.test.ts`

Mocke o `fetch` global; não chame a API real nos testes unitários.

```ts
import { apiRequest, ApiError } from '../apiClient';

jest.mock('../tokenStorage', () => ({
  tokenStorage: { get: jest.fn().mockResolvedValue('abc'), set: jest.fn(), clear: jest.fn() },
}));

const mockFetch = (status: number, body: unknown) => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as jest.Mock;
};

it('envia o token e devolve o JSON', async () => {
  mockFetch(200, [{ id: 1 }]);
  await expect(apiRequest('/categories')).resolves.toEqual([{ id: 1 }]);
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining('/categories'),
    expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer abc' }) }),
  );
});

it('lança ApiError com a mensagem do backend', async () => {
  mockFetch(400, { status: 400, message: 'E-mail já cadastrado', fieldErrors: null });
  await expect(apiRequest('/auth/register', { method: 'POST', body: {} })).rejects.toEqual(
    new ApiError(400, 'E-mail já cadastrado'),
  );
});
```

---

## 2. Convenções da API

| Item | Valor |
|---|---|
| Base URL dev | `http://localhost:8080/api` (ver nota de Android em 1.2) |
| Base URL prod | `https://api.maridodealuguel.com.br/api` |
| Swagger | `http://localhost:8080/swagger-ui/index.html` |
| Auth | Header `Authorization: Bearer <accessToken>` |
| Rotas públicas | `/auth/register`, `/oauth2/**`, `/categories`, `GET /providers/**`, `/payments/webhook` |
| Erro | `{ status, error, message, fieldErrors }` |
| Paginação | Query `page` (0-based), `size`. Resposta `{ content, page, size, totalElements, totalPages, last }` |
| Datas | `scheduledDate` = `"2026-12-01"`, `scheduledTime` = `"14:30:00"` |

### Valores que mudam entre app e API

O app usa nomes em português; a API, em inglês maiúsculo. Converta **só na camada `api/`**, nunca nas telas.

| Conceito | App (`src/types`) | API |
|---|---|---|
| Tipo de usuário | `cliente`, `prestador` | `CLIENT`, `PROVIDER` |
| Status do agendamento | `pendente`, `confirmado`, `em_andamento`, `concluido`, `cancelado` | `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED` |
| Urgência | — | `NORMAL`, `URGENT`, `EMERGENCY` |
| Método de pagamento | `pix`, `credito`, `debito` | `PIX`, `CREDIT_CARD`, `DEBIT_CARD`, `BOLETO` |
| Status do pagamento | — | `PENDING`, `APPROVED`, `REJECTED`, `REFUNDED` |

```ts
// Exemplo: um mapa tipado garante que nenhum valor fique de fora
const BOOKING_STATUS_FROM_API = {
  PENDING: 'pendente',
  CONFIRMED: 'confirmado',
  IN_PROGRESS: 'em_andamento',
  COMPLETED: 'concluido',
  CANCELLED: 'cancelado',
} as const satisfies Record<ApiBookingStatus, BookingStatus>;
```

---

## 3. Requisitos por fluxo

Legenda: **API** = endpoint já existe · **BACK** = precisa implementar no backend · **FRONT** = precisa implementar no app.

### 3.0 Base (pré-requisito de todos)

- [x] FRONT — `tokenStorage`, `apiClient`, `ApiError` (seção 1)
- [x] FRONT — `EXPO_PUBLIC_API_URL` em `frontend/.env` + `.env.example`
- [x] FRONT — mapas de conversão de enums (seção 2) — `src/services/api/enumMaps.ts`
- [x] FRONT — componentes reutilizáveis de carregando / erro / lista vazia em `src/components/` (`LoadingState`, `ErrorState`, `EmptyState`, `Avatar`)

### 3.1 Autenticação e autorização — `AuthService` (OAuth2.0)

**Decisão (2026-11-26):** OAuth2.0 com **Spring Authorization Server embutido no backend** (MVP). Sem serviço novo; usuários continuam na tabela `User` (BCrypt). Por usar o padrão, migrar depois para Keycloak/IdP gerenciado só troca a URL do emissor. Não faz parte do MVP: MFA, painel de usuários, login social, auditoria detalhada.

| Ação | Endpoint |
|---|---|
| Login | fluxo `authorization_code` + PKCE: `GET /oauth2/authorize` → `POST /oauth2/token` → `{ access_token, refresh_token, expires_in }` |
| Cadastro | `POST /auth/register` `{ name, email, phone, password, type }` (cria a conta; o login segue o fluxo OAuth2) |
| Renovar sessão | `POST /oauth2/token` com `grant_type=refresh_token` |
| Usuário logado | `GET /users/me` |
| Chaves públicas | `GET /oauth2/jwks` (usado pelo Resource Server) |

Requisitos de segurança:
- [x] BACK — client público do app (sem secret), PKCE obrigatório, redirect URI do app registrada; grant `password` proibido (`POST /auth/login` removido)
- [x] BACK — access token curto (15 min); refresh token com rotação (o token antigo é recusado)
- [ ] BACK — detecção de reuso com revogação de toda a sessão (o Spring Authorization Server não traz pronto; hoje só recusa o token já usado)
- [x] BACK — Resource Server valida assinatura, `iss`, `aud` e expiração; `JwtAuthFilter`/`JwtUtil` removidos
- [x] BACK — claim `role` (`CLIENT`/`PROVIDER`) e scopes (ex.: `booking:write`); `@PreAuthorize` nos endpoints; acesso negado → `403`
- [x] BACK — chaves de assinatura RSA fora do repositório (`AUTH_RSA_PRIVATE_KEY`/`AUTH_RSA_PUBLIC_KEY`; só dev/test geram chave efêmera)
- [ ] INFRA — HTTPS em produção e `SPRING_PROFILES_ACTIVE=prod` + `AUTH_ISSUER` com a URL pública
- [x] FRONT — `expo-auth-session` com PKCE, abrindo o navegador do sistema (nunca formulário que envia a senha direto a um endpoint de token)
- [x] FRONT — tokens em `expo-secure-store`, nunca em `AsyncStorage`

Requisitos do app:

- [x] FRONT — trocar `MOCK_USERS` pelo fluxo OAuth2 acima; salvar os dois tokens
- [x] FRONT — ao abrir o app, ler o token salvo e chamar `/users/me`; válido → tabs, inválido → login
- [x] FRONT — logout apaga os tokens
- [x] FRONT — em resposta `401`, renovar com o refresh token uma vez; falhou → logout
- [x] FRONT — exibir `fieldErrors` nos campos do formulário de cadastro
- [x] FRONT — remover o texto "Tente: amanda@email.com" do login

**Aceite:** cadastro novo entra direto no app; fechar e reabrir mantém logado; senha errada mostra o erro na tela de login do servidor.

_Implementado em `feat/oauth2` com testes unitários. O aceite ponta a ponta (app + backend + Postgres) ainda precisa ser feito à mão: veja "Como testar o login" no README._

### 3.2 Busca de prestadores — Home, Buscar, `prestador/[id]`

| Ação | Endpoint |
|---|---|
| Categorias | `GET /categories` |
| Buscar | `GET /providers?latitude=&longitude=&radiusKm=&categoryId=&page=&size=` |
| Detalhe | `GET /providers/{id}` |
| Avaliações | `GET /providers/{id}/reviews` |

- [x] FRONT — substituir `MOCK_PROVIDERS` em Home, Buscar, detalhe e novo agendamento (`ProviderService` + `useProviderSearch`)
- [x] FRONT — substituir a lista fixa de `src/constants/categories.ts` por `GET /categories` (`CategoryService`)
- [x] FRONT — pedir permissão de localização (`expo-location`, já instalado) e enviar `latitude`/`longitude`; sem permissão, buscar sem coordenadas (`LocationService`)
- [x] FRONT — paginação infinita na lista de Buscar (+ puxar para atualizar)
- [x] FRONT — avaliações reais na tela do prestador
- [x] BACK — `GET /providers/**` é público, como diz o CLAUDE.md
- [ ] BACK — busca por texto (hoje o filtro de texto e a ordenação valem só para os itens já carregados) e ordenação por distância no servidor

**Aceite:** com localização liberada, Home mostra prestadores próximos ordenados; filtro por categoria funciona.

### 3.3 Agendamentos (cliente) — `BookingService`

| Ação | Endpoint |
|---|---|
| Criar | `POST /bookings` `{ providerId, categoryId?, service, urgency, scheduledDate?, scheduledTime?, address?, latitude?, longitude?, description? }` |
| Listar meus | `GET /bookings/client?status=&page=&size=` |
| Detalhe | `GET /bookings/{id}` |
| Cancelar | `PATCH /bookings/{id}/status` `{ status: "CANCELLED" }` |

- [x] FRONT — trocar `MOCK_BOOKINGS` pelas chamadas acima (`bookingApi` + `useMyBookings`; `mock-providers.ts` removido)
- [x] FRONT — abas Ativos / Concluídos / Cancelados usando o filtro `status`
- [x] BACK — `status` aceita vários valores (`?status=PENDING,CONFIRMED,IN_PROGRESS`) em `/bookings/client` e `/bookings/provider`
- [x] BACK — `BookingResponse` traz `paid` (pagamento aprovado) e `providerAvatarUrl`
- [x] FRONT — botão "Cancelar" em agendamentos pendentes ou confirmados
- [x] FRONT — puxar para atualizar (pull-to-refresh) e rolagem infinita

**Aceite:** agendamento criado aparece em "Ativos" e persiste depois de reabrir o app.

_Implementado em `feat/client-bookings` com testes unitários. Depois de criar, o app volta para "Ativos" (o pagamento só vem depois do serviço concluído). **Vai mudar com a 3.11:** depois de criar, o app abre o pagamento. O aceite ponta a ponta ainda precisa ser feito à mão._

### 3.4 Lado do prestador

- [x] BACK — `POST /providers/me` para criar o perfil (bio, tempo de resposta, localização, disponibilidade); `GET /providers/me` (`404` sem perfil). O cadastro continua sem criar o registro: o app pede para completar o perfil
- [x] BACK — `PUT /providers/me` e CRUD de serviços e preços (`POST`/`PUT`/`DELETE /providers/me/services`); serviço de outro prestador responde `404`; `/providers/me/**` exige token mesmo no `GET`
- [x] FRONT — após cadastro como prestador, tela de completar perfil e cadastrar serviços (`ProviderProfileService`, `prestador/editar`, `prestador/servico`)
- [x] FRONT — navegação própria do prestador (tabs Pedidos / Serviços / Perfil; cliente mantém Início / Buscar / Agendamentos / Perfil)
- [x] FRONT — lista de pedidos recebidos: `GET /bookings/provider` (abas Novos / Agenda / Finalizados)
- [x] FRONT — ações: aceitar (`CONFIRMED`), iniciar (`IN_PROGRESS`), concluir (`COMPLETED` + `finalPrice`, informado num modal), recusar (`CANCELLED`, com confirmação)

**Aceite:** um prestador cadastrado aparece na busca do cliente e consegue levar um pedido até "concluído".

_Implementado em `feat/provider-side` com testes unitários. O aceite ponta a ponta ainda precisa ser feito à mão (dois aparelhos ou duas contas: cliente agenda, prestador aceita, inicia e conclui)._

### 3.5 Pagamento — `pagamento/[id]`

> **Substituído em 2026-11-29 pela 3.11:** o cliente passa a pagar no agendamento. O texto abaixo descreve o que está implementado hoje.

Decisão de produto: o cliente **paga depois** do serviço concluído. Split obrigatório (decisão de 2026-11-29): o dinheiro cai na conta Mercado Pago do prestador e a comissão da plataforma é retida na hora.

| Ação | Endpoint |
|---|---|
| Iniciar pagamento | `POST /payments` `{ bookingId, method }` — `PIX` gera QR; `CREDIT_CARD`/`DEBIT_CARD` devolvem o link do Checkout Pro. O valor é o `finalPrice`, calculado no servidor |
| Consultar | `GET /payments/booking/{bookingId}` |
| Conta do prestador | `GET /providers/me/mercadopago` · `POST /providers/me/mercadopago/connect` (URL do OAuth) · `DELETE /providers/me/mercadopago` |
| Volta do OAuth / do Checkout Pro | `GET /api/public/mercadopago/oauth/callback` · `GET /api/public/mercadopago/return` (páginas simples; quem decide é o webhook) |

Como funciona o split:
1. O prestador conecta a conta dele (OAuth do marketplace). Os tokens ficam cifrados (AES-GCM) na tabela `seller_accounts` e são renovados sozinhos quando faltam menos de 7 dias para vencer.
2. O pagamento é criado **com o token do prestador**, com a comissão em `application_fee` (Pix) ou `marketplace_fee` (Checkout Pro). O MP separa os valores.
3. O webhook acha o pagamento (pelo id do MP ou pelo `?ref=` na `notification_url`), consulta o MP com o token do prestador e só aprova se `external_reference` e valor baterem.

- [x] BACK — integrar Mercado Pago: Pix com QR + copia e cola; cartão via Checkout Pro (sem boleto)
- [x] BACK — split marketplace: OAuth do prestador + comissão da plataforma (`MP_MARKETPLACE_FEE_PERCENT`, padrão 5%)
- [x] BACK — só permitir pagamento de agendamento `COMPLETED`; aprovação não deve mudar o status para `CONFIRMED`
- [x] BACK — sem conta conectada o pagamento responde `409`; refazer o pagamento cancela o Pix pendente anterior; aprovação por outra cobrança fecha o Pix aberto
- [x] FRONT — remover cartões fictícios; exibir QR Pix / abrir Checkout Pro (`PaymentService`, `usePayment`)
- [x] FRONT — consultar o status do pagamento até aprovar (polling a cada 5 s e ao voltar do navegador) e mostrar confirmação
- [x] FRONT — botão "Pagar" só aparece em agendamentos concluídos e não pagos (`canPay`)
- [x] FRONT — prestador conecta a conta em Serviços → Recebimentos; aviso em Pedidos enquanto não conectar
- [ ] BACK — estorno (refund) e tratamento de chargeback
- [x] PRODUTO — quem não conectou a conta não aparece na busca e não recebe agendamento (`409`); o detalhe mostra "Indisponível no momento" (`acceptingBookings`). O prestador é avisado em Pedidos e Serviços

**Aceite:** pagamento Pix em sandbox do Mercado Pago muda o status para aprovado no app.

#### Configurar quando as credenciais chegarem

1. No [painel de integrações](https://www.mercadopago.com.br/developers/panel/app), criar a aplicação do **marketplace** (Checkout Pro + Pagamentos) e copiar as credenciais de teste.
2. Em *Configurações de OAuth*, cadastrar a Redirect URL `https://<backend>/api/public/mercadopago/oauth/callback`.
3. Em *Webhooks*, cadastrar `https://<backend>/api/payments/webhook` (evento *Pagamentos*) e copiar a assinatura secreta.
4. Variáveis do backend:

| Variável | O que é |
|---|---|
| `MP_CLIENT_ID` / `MP_CLIENT_SECRET` | APP_ID e Client Secret da aplicação (OAuth dos prestadores) |
| `MP_ACCESS_TOKEN` | Access token do marketplace |
| `MP_WEBHOOK_SECRET` | Assinatura secreta do webhook |
| `MP_PUBLIC_BASE_URL` | URL pública do backend, sem `/api` (em dev, um túnel HTTPS como ngrok/cloudflared) |
| `MP_NOTIFICATION_URL` | `https://<backend>/api/payments/webhook` |
| `MP_TOKEN_ENCRYPTION_KEY` | `openssl rand -base64 32` (obrigatória fora de dev/test; trocar invalida as contas conectadas) |
| `MP_SANDBOX` | `true` com credenciais de teste, `false` em produção |
| `MP_MARKETPLACE_FEE_PERCENT` | Comissão da plataforma (padrão 5) |

5. Teste ponta a ponta com **contas de teste** do MP (uma de vendedor para o prestador, uma de comprador para o cliente).

_Implementado em `feat/payments-split` com testes unitários (backend: gateway com servidor HTTP simulado; app: polling e telas). Nada foi testado contra o Mercado Pago real: faltam as credenciais._

### 3.6 Avaliações

Fluxo: serviço concluído → cliente paga → cliente avalia (uma vez por agendamento).

- [x] FRONT — modal de avaliação (nota 1–5 + comentário opcional) após pagamento: `POST /reviews` `{ bookingId, rating, comment? }` (`ReviewService`, `ReviewModal`); aparece logo na tela "Pagamento confirmado"
- [x] FRONT — card de agendamento concluído e pago sem avaliação mostra "Avaliar" (`canReview`); concluído e não pago mostra "Pagar"
- [x] BACK — só avalia depois do pagamento aprovado (`409` antes); comentário até 1000 caracteres; mensagens de validação em português
- [x] BACK — `BookingResponse.reviewed` (uma consulta por página, junto com `paid`)

### 3.7 Notificações

**Decisão (2026-11-29):** push pelo **Expo Push Service**. O backend manda para o Expo, que entrega via FCM (Android) e APNs (iOS). Mandar direto ao FCM não chegaria ao iOS (o token do iOS é de APNs), e assim o backend não guarda segredo do Firebase. O FCM continua sendo o transporte no Android: a chave dele vai para o EAS. Troca fácil: `PushGateway` é uma interface.

| Quando | Quem recebe | Push | E-mail |
|---|---|---|---|
| Novo pedido | prestador | ✔ | ✔ |
| Pedido confirmado / iniciado | cliente | ✔ | — |
| Serviço concluído (hora de pagar) | cliente | ✔ (abre o pagamento) | ✔ |
| Recusado pelo prestador / cancelado pelo cliente | a outra parte | ✔ | ✔ |
| Pagamento aprovado | cliente e prestador (com o valor líquido) | ✔ | ✔ |
| Nova avaliação | prestador | ✔ | — |
| Perfil criado sem Mercado Pago | prestador | ✔ | ✔ |

- [x] BACK — `NotificationService` (push + e-mail) acionado por eventos de domínio (`BookingCreatedEvent`, `BookingStatusChangedEvent`, `PaymentApprovedEvent`, `ReviewCreatedEvent`, `ProviderProfileCreatedEvent`) **depois do commit** e em segundo plano; falha de envio só vai para o log
- [x] BACK — `POST /users/me/devices` `{ token, platform }` e `DELETE /users/me/devices?token=`; token que o Expo diz não existir mais é apagado
- [x] BACK — e-mail com template Thymeleaf (`templates/email/notification.html`), textos em `NotificationMessages`
- [x] FRONT — `expo-notifications`: pede permissão, obtém o token e envia ao backend ao entrar; logout desregistra (`PushService`)
- [x] FRONT — tocar na notificação abre a tela certa (pagamento, agendamentos, pedidos ou serviços), também com o app fechado
- [ ] FRONT — preferências de notificação (3.8)
- [ ] BACK — conferir os *receipts* do Expo (hoje só os *tickets* do envio)

#### Configurar push e e-mail

1. **EAS:** `npx eas init` no `frontend` (grava `extra.eas.projectId` no `app.json`; sem ele o app não pede token).
2. **Android (FCM):** criar o projeto no Firebase, baixar o `google-services.json` para `frontend/` (com `"android": { "googleServicesFile": "./google-services.json" }` no `app.json`) e subir a chave da conta de serviço do FCM V1 no EAS (`eas credentials`).
3. **iOS (APNs):** `eas credentials` gera ou usa a chave APNs da conta Apple Developer.
4. **Testar em build de desenvolvimento** (`eas build --profile development`): o Expo Go não recebe push remoto no Android.
5. **E-mail:** SMTP de um serviço transacional (Brevo, Resend, SES…):

| Variável | O que é |
|---|---|
| `MAIL_ENABLED` | `true` para enviar (padrão `false`: só registra no log) |
| `MAIL_HOST` / `MAIL_PORT` | Servidor SMTP |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | Credenciais SMTP |
| `MAIL_FROM` | Remetente, ex.: `Marido de Aluguel <nao-responda@seudominio.com.br>` (domínio com SPF/DKIM) |
| `EXPO_ACCESS_TOKEN` | Só se ligar o "Enhanced security for push" no projeto Expo |
| `PUSH_ENABLED` | `false` desliga o push (padrão `true`) |

_Implementado em `feat/notifications` com testes unitários. Nada foi enviado de verdade: faltam o projeto EAS/Firebase e o SMTP._

### 3.8 Perfil e conta

| Item | Como ficou |
|---|---|
| Editar perfil | `conta/editar`: foto, nome e telefone (máscara). E-mail é o login e não muda. `PUT /users/me` valida nome e telefone e **não aceita mais `avatarUrl`** (a foto só muda pelo upload) |
| Notificações | `conta/notificacoes`: push e e-mail liga/desliga (`PUT /users/me/preferences`); o `NotificationService` respeita |
| Formas de pagamento | **Removido**: o Mercado Pago guarda os cartões no Checkout Pro |
| Endereços salvos | `conta/enderecos` e `conta/endereco`: até 10, um padrão (`/users/me/addresses`). O padrão já vem preenchido no novo agendamento, com atalhos para os outros |
| Senha e conta | `conta/seguranca`: trocar senha (exige a atual) e **excluir conta** (exige a senha) |
| Central de ajuda | `conta/ajuda`: perguntas frequentes + e-mail/WhatsApp do suporte (`EXPO_PUBLIC_SUPPORT_*`) |
| Avaliar o app | `expo-store-review`; antes de publicar, avisa que ainda não está disponível |
| Privacidade / Termos | Abrem `EXPO_PUBLIC_PRIVACY_URL` / `EXPO_PUBLIC_TERMS_URL`; sem URL, "em breve" (o texto é a T6.3) |

**Excluir conta (LGPD e exigência da App Store/Google Play):** anonimiza nome, e-mail, telefone, foto e endereços e mantém o histórico de agendamentos e pagamentos, que também é da outra parte. É bloqueada com agendamento em aberto ou serviço concluído sem pagar (`AccountDeletionCheck`). Na mesma transação: apaga os aparelhos do push, a conta do Mercado Pago do prestador e todas as sessões OAuth; o perfil de prestador sai da busca (`AccountDeletedEvent`).

- [ ] BACK — trocar a senha ainda não derruba as outras sessões abertas (o refresh token dura até 7 dias)

### 3.9 Upload de foto

- [x] BACK/FRONT — `POST /users/me/avatar` (multipart, até 5 MB) e `DELETE /users/me/avatar`. O app recorta em quadrado e reduz para 512 px (`expo-image-picker` + `expo-image-manipulator`)
- [x] BACK — o servidor só aceita JPEG/PNG de verdade (pelo conteúdo), confere as dimensões antes de abrir (contra "bomba" de descompressão) e **regrava em JPEG de 512 px**: remove EXIF, inclusive a localização em que a foto foi tirada
- [x] BACK — `AvatarStorage`: em disco no dev (`/api/public/avatars/...`) e **Firebase Storage** em produção (token de download por foto; o bucket não precisa ser público)
- A mesma foto aparece para o cliente e no perfil de prestador (o prestador usa a foto do usuário)

Configurar o Firebase Storage em produção: `STORAGE_PROVIDER=firebase`, `FIREBASE_STORAGE_BUCKET` (ex.: `projeto.appspot.com`) e `FIREBASE_CREDENTIALS_JSON` (conteúdo do JSON da conta de serviço, com permissão de Storage). `APP_PUBLIC_BASE_URL` só vale para o modo em disco.

_Implementado em `feat/profile` com testes unitários. O Firebase Storage não foi testado de verdade (faltam as credenciais)._

### 3.10 Mensagens de erro em português

- [x] BACK — toda `message` de erro e de validação em português (o app mostra direto ao usuário)
- [x] BACK — `GlobalExceptionHandler`: JSON inválido, parâmetro inválido, rota inexistente → 400/404 com texto em português; erro inesperado → 500 genérico (detalhe só no log, nunca na resposta)
- [x] BACK — tela de login do OAuth em português (`LoginPageController`), no lugar da página padrão do Spring
- [x] FRONT — sem `message` do servidor (ex.: 401 do filtro, 502 de proxy), `fallbackMessage(status)` em português

Regra: mensagem nova no backend já nasce em português.

### 3.11 Modelo de cobrança — pagamento no agendamento, taxas e assinatura

**Decisão de produto (2026-11-29):** substitui o "paga depois" da 3.5. O cliente paga **no momento do agendamento**, a plataforma cobra uma taxa do cliente e uma comissão do prestador, e o prestador só aparece na busca com **assinatura mensal ativa**. O split do Mercado Pago continua obrigatório.

O painel dos administradores (assinaturas, notas fiscais, reclamações) tem documento próprio: [`PLATAFORMA-ADMIN.md`](PLATAFORMA-ADMIN.md).

#### 3.11.1 Valores e onde ficam

Os valores são definidos **só pela dona do produto** e ficam em **variáveis de ambiente do backend** (segredos do servidor). Não aparecem no app, não vêm do app e não são editáveis pelo painel admin.

| Variável | Valor inicial | O que é |
|---|---|---|
| `PLATFORM_COMMISSION_PERCENT` | `20` | Comissão da plataforma sobre o preço do serviço, paga pelo prestador. Substitui `MP_MARKETPLACE_FEE_PERCENT` (hoje padrão 5) |
| `CLIENT_SERVICE_FEE` | `0.99` | Taxa de serviço em R$, somada ao valor que o cliente paga |
| `SUBSCRIPTION_PRICE_BASIC` | `5.99` | Plano Básico: prestador ativo nas buscas |
| `SUBSCRIPTION_PRICE_HIGHLIGHT` | `19.99` | Plano com impulsionamento do perfil (nome comercial a definir) |
| `SUBSCRIPTION_PRICE_PREMIUM` | `29.99` | Plano com impulsionamento máximo e prioridade nas buscas (nome comercial a definir) |
| `BOOKING_CANCELLATION_MIN_HOURS` | `1` | Antecedência mínima para o cliente cancelar com reembolso |

- [ ] BACK — ler os valores numa classe `@ConfigurationProperties` (`BillingProperties`) com validação; em `prod` **não há valor padrão**: faltou a variável, o backend não sobe
- [ ] BACK — dinheiro em `BigDecimal` com 2 casas, arredondamento `HALF_EVEN`; nunca `Double`
- [ ] BACK — cada agendamento grava um **retrato** dos valores da hora da compra (`servicePrice`, `clientFee`, `commissionPercent`, `commissionAmount`, `totalAmount`). Trocar uma variável vale só para os agendamentos novos
- [ ] BACK — `GET /billing/fees` (público) devolve a taxa do cliente e os preços dos planos, para o app mostrar sem repetir os valores no código
- [ ] PRODUTO — reajuste da assinatura **não muda sozinho** as assinaturas existentes no Mercado Pago: é preciso avisar o prestador com antecedência (prazo a definir com o jurídico) e atualizar cada assinatura

#### 3.11.2 Preço do serviço

- [ ] BACK — preço **obrigatório** (> 0) em todo serviço do prestador (`POST`/`PUT /providers/me/services`); some o "a combinar"
- [ ] BACK — o preço de um serviço **não pode ser alterado** enquanto houver agendamento em aberto dele (`AWAITING_PAYMENT`, `PENDING`, `CONFIRMED`, `IN_PROGRESS`) → `409` com mensagem em português explicando o motivo
- [ ] BACK — excluir serviço com agendamento em aberto também → `409`
- [ ] BACK — o agendamento passa a exigir o serviço do catálogo do prestador (`providerServiceId`); o valor vem do catálogo, nunca do app
- [ ] BACK — `finalPrice` informado na conclusão (3.4) deixa de existir: o valor é o do agendamento
- [ ] FRONT — `prestador/servico`: preço obrigatório; com agendamento em aberto, campo bloqueado e aviso do motivo
- [ ] FRONT — modal de "concluir" (3.4) não pede mais o valor

#### 3.11.3 Pagamento no agendamento

Novo fluxo de status:

| De | Para | Quando |
|---|---|---|
| — | `AWAITING_PAYMENT` | cliente cria o agendamento |
| `AWAITING_PAYMENT` | `PENDING` | webhook aprova o pagamento (o prestador só vê o pedido a partir daqui) |
| `AWAITING_PAYMENT` | `EXPIRED` | pagamento não aprovado no prazo (prazo do Pix, a definir; sugestão 30 min) |
| `PENDING` | `CONFIRMED` | prestador aceita |
| `PENDING` / `CONFIRMED` | `CANCELLED` | cliente (regras da 3.11.4) ou prestador → reembolso |
| `CONFIRMED` → `IN_PROGRESS` → `COMPLETED` | | igual à 3.4 |

Valores de cada pagamento:

```
cliente paga      = preço do serviço + CLIENT_SERVICE_FEE            ex.: 100,00 + 0,99 = 100,99
plataforma retém  = preço × PLATFORM_COMMISSION_PERCENT + taxa      ex.:  20,00 + 0,99 =  20,99
prestador recebe  = preço − comissão − tarifa do Mercado Pago       ex.:  80,00 − tarifa MP
```

- [ ] BACK — criar o agendamento já inicia o pagamento (Pix ou Checkout Pro) com `application_fee`/`marketplace_fee` = comissão + taxa do cliente
- [ ] BACK — horário fica reservado durante `AWAITING_PAYMENT`; ao expirar, libera e cancela o Pix no MP
- [ ] BACK — `POST /payments` deixa de exigir `COMPLETED` (3.5); passa a exigir `AWAITING_PAYMENT`
- [ ] BACK — avaliação (3.6) passa a depender de `COMPLETED`, não do pagamento (que agora vem antes)
- [ ] FRONT — novo agendamento termina na tela de pagamento; a tela mostra **separados** o preço do serviço, a taxa de serviço e o total, antes de pagar (exigência de informação clara de preço, CDC e Decreto 7.962/2013)
- [ ] FRONT — botão "Pagar" sai dos concluídos (`canPay`) e vai para `AWAITING_PAYMENT`
- [ ] FRONT — prestador vê o valor líquido estimado em cada pedido

#### 3.11.4 Cancelamento e reembolso

| Situação | Reembolso ao cliente |
|---|---|
| Cliente cancela com **1 h ou mais** de antecedência | Total (serviço + taxa: devolver a taxa reduz o risco de questionamento pelo CDC; confirmar com o jurídico) |
| Cliente cancela com **menos de 1 h** | **A definir** (3.11.6) — até lá o app **não permite** o cancelamento nessa janela e orienta a falar com o suporte |
| Prestador recusa ou cancela, em qualquer momento | Total, incluindo a taxa |
| Prestador não comparece | Total — fluxo de contestação a definir (3.11.6) |
| Agendamento expira sem pagamento | Nada a devolver |

- [ ] BACK — `PaymentGateway.refund(paymentId, amount?)`: estorno total ou parcial pelo MP, com chave de idempotência; status `REFUNDED`/`PARTIALLY_REFUNDED`
- [ ] BACK — no split o MP devolve **proporcionalmente** da conta do prestador e da plataforma. Se o prestador não tiver saldo, o MP **não faz o estorno total**: a plataforma devolve a parte dela e o restante vira pendência a cobrar do prestador (tabela `refund_debts`, visível no painel admin)
- [ ] BACK — antecedência calculada no servidor, no fuso `America/Sao_Paulo`, a partir de `scheduledDate` + `scheduledTime`
- [ ] BACK — cancelamento e estorno na mesma operação; falha no estorno não perde o cancelamento: fica `REFUND_PENDING` e um job tenta de novo
- [ ] BACK — tratar chargeback (webhook do MP): marca o pagamento, avisa o admin
- [ ] FRONT — ao cancelar, mostrar quanto volta e em quanto tempo (Pix: na hora; cartão: depende da fatura)
- [ ] PRODUTO — publicar a **Política de Cancelamento e Reembolso** (texto para o app e os Termos de Uso); revisão jurídica obrigatória antes de lançar, por causa do direito de arrependimento (art. 49 do CDC)

#### 3.11.5 Assinatura do prestador

| Plano | Preço/mês | O que dá |
|---|---|---|
| Básico | R$ 5,99 | Aparece nas buscas e recebe agendamentos |
| Destaque | R$ 19,99 | Tudo do Básico + impulsionamento do perfil |
| Premium | R$ 29,99 | Tudo do Destaque + prioridade no topo dos resultados |

Regras:
- Sem assinatura ativa **e** sem conta MP conectada (3.5), o prestador não aparece na busca e não recebe agendamento. Os agendamentos já pagos continuam valendo.
- Cobrança mensal e recorrente pelo **Mercado Pago Assinaturas** (`/preapproval_plan` + `/preapproval`). O dinheiro vai para a conta da **plataforma**, não há split.
- **Cancelar a qualquer momento, sem multa**, pelo próprio app, no mesmo lugar onde assinou. O plano fica ativo até o fim do mês já pago e não renova.
- Antes de assinar, mostrar valor, periodicidade, renovação automática e como cancelar. Avisar por e-mail antes de cada renovação (prazo a definir).
- Após 3 cobranças recusadas, o MP cancela a assinatura sozinho; o prestador sai da busca e é avisado.

- [ ] BACK — `SubscriptionService`: planos do MP criados a partir das variáveis da 3.11.1; `POST /providers/me/subscription` `{ plan }` (devolve o link de checkout da assinatura), `GET /providers/me/subscription`, `PUT /providers/me/subscription` (trocar de plano), `DELETE /providers/me/subscription` (cancelar)
- [ ] BACK — webhook de assinatura (`subscription_preapproval`, `subscription_authorized_payment`) com a mesma validação de assinatura do 4; status `ACTIVE`, `PAST_DUE`, `CANCELLED_PENDING_END` (ativa até o fim do período), `CANCELLED`
- [ ] BACK — busca (`GET /providers`) filtra assinatura ativa e ordena por plano (Premium > Destaque > Básico) **dentro do raio**; regra exata de peso entre plano, distância e nota a definir (3.11.6)
- [ ] BACK — histórico de cobranças da assinatura (`GET /providers/me/subscription/invoices`)
- [ ] FRONT — tela **Minha assinatura** (Serviços ou Perfil do prestador): plano atual, próxima cobrança, histórico, trocar de plano, cancelar (com confirmação, sem etapas de retenção que dificultem)
- [ ] FRONT — prestador sem assinatura vê aviso em Pedidos e Serviços (como hoje com a conta MP)
- [ ] FRONT — selo visual para perfis Destaque/Premium na busca (rotulado como "Patrocinado" ou equivalente, para não enganar o cliente)
- [ ] RISCO — **lojas de aplicativo:** Apple e Google podem exigir compra dentro do app (IAP, com taxa de 15–30%) para assinatura que libera recurso digital no app. O GetNinjas, por exemplo, vende créditos para profissionais via compra no app. Verificar antes de publicar: regras atuais da App Store/Google Play no Brasil e a alternativa de assinar pela web

#### 3.11.6 A definir

- [ ] Cliente cancela com **menos de 1 h** do horário: reembolso parcial? Taxa fixa ao prestador pelo deslocamento? Nenhum reembolso? (avaliar o limite do art. 49 do CDC quando a compra foi feita há menos de 7 dias)
- [ ] Prestador não comparece ou cancela em cima da hora: penalidade? Suspensão após N ocorrências?
- [ ] Serviço maior que o previsto (material, horas extras): como cobrar a diferença dentro do app sem quebrar o "preço fixo"?
- [ ] Quem paga a tarifa do Mercado Pago (por padrão sai da parte do prestador)
- [ ] Dinheiro do split cai na conta do prestador na hora do pagamento, antes do serviço: verificar com o MP se dá para liberar só depois da conclusão (sem a plataforma virar custodiante)
- [ ] Peso do plano na ordenação da busca versus distância e nota
- [ ] Período de teste grátis para prestadores novos?
- [ ] Troca de plano: imediata com cobrança proporcional, ou no próximo ciclo?
- [ ] Pix na assinatura (Pix Automático) além do cartão: o MP suporta?
- [ ] Prazos: expiração do pagamento pendente, aviso de renovação, aviso de reajuste

**Aceite:** cliente agenda e paga (Pix sandbox) → prestador vê o pedido; cliente cancela com mais de 1 h → estorno aparece no MP; prestador sem assinatura some da busca; cancelar a assinatura mantém o perfil ativo até o fim do mês pago.

**Fontes (pesquisa de 2026-11-29):**
- Mercado Pago: [API de Assinaturas](https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/overview) · [cobranças recusadas e cancelamento automático](https://www.mercadopago.com.br/developers/pt/docs/subscriptions/integration-configuration/subscription-no-associated-plan/authorized-payments) · [split marketplace (estorno proporcional e saldo do vendedor)](https://www.mercadopago.com.br/developers/en/docs/split-payments/split-1-1/integration-configuration/integrate-marketplace) · [reembolso de order](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-api/split-payments-1n/refund-order/post) · [avisar renovação automática](https://www.mercadopago.com.br/blog/notificar-clientes-renovacao-automatica)
- Consumidor: [Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm) · [Idec — renovação automática](https://www.idec.org.br/em-acao/em-foco/renovacao-automatica-de-assinaturas-e-considerada-pratica-abusiva) · CDC (Lei 8.078/1990), arts. 6º, 31, 42, 49 e 51
- Mercado: [GetNinjas vende créditos por compra no app (App Store)](https://apps.apple.com/BR/app/id969564418) · [Triider: comissão e preço fixo](https://www.jornaldocomercio.com/2017/11/ge/noticias/599181-tinder-dos-servicos-une-profissionais-e-consumidores.html)
- Demais fontes (tributário, NFS-e, LGPD, ferramentas): [`PLATAFORMA-ADMIN.md`](PLATAFORMA-ADMIN.md#fontes)

### 3.12 Conformidade legal

Levantamento de 2026-11-29: exigências legais que **não existiam** em nenhuma tarefa nem no código. Não é parecer jurídico. Itens **JURÍDICO** precisam de advogado(a) antes do lançamento.

Já atendido: exclusão de conta com anonimização (3.8), EXIF removido das fotos (3.9), tokens do MP cifrados e webhook assinado (3.5/4), login só pelo navegador com PKCE (3.1), mensagens em português (3.10).

#### 3.12.1 Antes de publicar nas lojas (obrigatório)

**Registros de acesso — Marco Civil (Lei 12.965/2014) art. 15; Decreto 8.771/2016 art. 13**
- [ ] BACK — registrar cada acesso à API: IP de origem, **porta lógica de origem**, data e hora em UTC com fuso, usuário (se autenticado). Guardar **6 meses**, em sigilo, separado do `audit_log`
- [ ] BACK/INFRA — atrás de proxy, ler o IP e a porta reais (`X-Forwarded-For`, `X-Forwarded-Port`; `server.forward-headers-strategy`), aceitando só do proxy confiável
- [ ] INFRA — relógio sincronizado (NTP) em todos os servidores

**Logs de auditoria — LGPD art. 6º X, 37 e 46; Decreto 8.771 art. 13**

Cada registro: quem (id, papel), ação, alvo (tipo e id), quando, IP/aparelho, resultado, antes/depois dos campos alterados.

| Categoria | Eventos |
|---|---|
| Autenticação | login ok/falha, refresh, logout, troca de senha, sessão revogada |
| Conta e dados pessoais | cadastro, aceite de termos, edição de perfil/endereço/foto, exportação, exclusão de conta |
| Negócio | criação e mudança de status do agendamento, mudança de preço de serviço |
| Financeiro | pagamento criado/aprovado, estorno, chargeback, assinatura criada/trocada/cancelada |
| Prestador | conectar/desconectar Mercado Pago, perfil criado/suspenso |
| Painel admin | toda ação, inclusive visualizar dado pessoal completo (`PLATAFORMA-ADMIN.md` RF-ADM-090) |

- [ ] BACK — `AuditService` alimentado pelos eventos de domínio que já existem (`BookingStatusChangedEvent`, `PaymentApprovedEvent`, `AccountDeletedEvent`…) e pelos eventos de autenticação do Spring Security
- [ ] BACK — tabela `audit_log` **só de inclusão**: o usuário do banco da aplicação não tem `UPDATE`/`DELETE` nela (migração Flyway com `REVOKE`); opcional: hash encadeado para provar integridade
- [ ] BACK — eventos financeiros e de exclusão gravados **na mesma transação**; os demais podem ser assíncronos
- [ ] BACK — **nunca** registrar senha, token, código OAuth, dados de cartão, CPF completo; e-mail e telefone mascarados (vale também para o log da aplicação)
- [ ] BACK — conferir que `org.hibernate.type.descriptor.sql.BasicBinder: TRACE` e `show-sql` (grava valores do SQL, com dados pessoais) ficam **só** no perfil `dev`
- [ ] BACK — guarda: 6 meses (autenticação) e 5 anos (financeiro e admin); leitura só por `ADMIN_OWNER`

**Termos, privacidade e identificação — CDC art. 46; Decreto 7.962/2013 arts. 2º e 4º; LGPD arts. 8º, 9º e 41**
- [ ] JURÍDICO — redigir **Termos de Uso** e **Política de Privacidade**: dados coletados, finalidade, base legal de cada uso (inclusive geolocalização), compartilhamento (Mercado Pago, Google/Firebase, Expo), prazos de guarda, direitos do titular, contato do **encarregado (DPO)**
- [ ] BACK — tabela `terms_acceptances` (usuário, documento, versão, data/hora, IP); `POST /auth/register` exige `acceptedTermsVersion` e `acceptedPrivacyVersion` → `400` sem aceite
- [ ] BACK/FRONT — versão nova dos termos → no próximo acesso, tela de novo aceite antes de continuar
- [ ] FRONT — cadastro com caixa de aceite (desmarcada por padrão) com links para os dois textos
- [ ] FRONT — tela "Sobre" com razão social, CNPJ, endereço e contato (`EXPO_PUBLIC_COMPANY_*`)

**Maioridade — Código Civil arts. 3º a 5º; ECA Digital (Lei 15.211/2025)**
- [ ] BACK/FRONT — declarar **18 anos ou mais** no cadastro (data de nascimento ou declaração, a definir com o jurídico); prestador obrigatoriamente maior de idade
- [ ] JURÍDICO — confirmar as obrigações do ECA Digital para um app só para adultos

**Direitos do titular — LGPD arts. 18 e 19**
- [ ] BACK — `GET /users/me/export`: todos os dados da pessoa em JSON (perfil, endereços, agendamentos, pagamentos, avaliações, aceites, preferências), respondido em até 15 dias (gerar na hora já atende)
- [ ] FRONT — "Baixar meus dados" em `conta/seguranca`
- [ ] FRONT — canal do encarregado (e-mail) na Central de ajuda e na Política de Privacidade

**Transferência internacional — LGPD art. 33; Res. CD/ANPD 19/2024**
- [ ] JURÍDICO — Expo Push e Firebase tratam dados fora do Brasil: confirmar as cláusulas contratuais dos fornecedores e citar na Política de Privacidade (o mesmo vale para a hospedagem, quando for escolhida)

#### 3.12.2 Antes de ligar a cobrança real

- [ ] JURÍDICO/INFRA — **plano de resposta a incidentes**: quem age, como avaliar, comunicar a ANPD e os titulares em **3 dias úteis** (LGPD art. 48; Res. CD/ANPD 15/2024); alertas de erro e de acesso anormal
- [ ] BACK — **política de retenção** com jobs de limpeza (LGPD arts. 15 e 16; CTN arts. 173/174):

| Dado | Prazo |
|---|---|
| Registros de acesso | 6 meses, depois apagar |
| Auditoria de autenticação | 6 meses |
| Pagamentos, estornos, notas, auditoria financeira e admin | 5 anos completos |
| Tokens de push | apagar no logout, na exclusão e quando o Expo diz que não existe (já feito) |
| Localização do cliente | não guardar além da consulta |
| Agendamento `EXPIRED` sem pagamento | a definir |

- [ ] BACK — e-mail de **confirmação da contratação** com resumo: serviço, data, preço, taxa, total e política de cancelamento (Decreto 7.962 art. 4º)
- [ ] BACK — **limite de tentativas de login** e bloqueio temporário contra força bruta no Authorization Server (LGPD art. 46)
- [ ] INFRA — varredura de dependências vulneráveis no CI (Dependabot / OWASP Dependency-Check) e **backups cifrados** do banco com teste de restauração

#### 3.12.3 Logo depois do lançamento

- [ ] FRONT — **acessibilidade** (Lei 13.146/2015 art. 63; ABNT NBR 17225 na web): `accessibilityLabel`/`accessibilityRole` em todos os controles (hoje só 26 no app inteiro), contraste mínimo, fonte ampliada sem quebrar layout, teste com TalkBack e VoiceOver
- [ ] BACK/FRONT — **"Denunciar"** em avaliações, perfis e fotos, com fila no painel admin, prazo de análise e aviso ao denunciado (Marco Civil arts. 19 e 21, após a decisão do STF de 2025)
- [ ] JURÍDICO/BACK — processo para **ordens judiciais**: preservar e entregar registros (Marco Civil arts. 10 e 22)
- [ ] JURÍDICO — **registro das operações de tratamento** (LGPD art. 37), **relatório de impacto** para geolocalização + pagamento (art. 38) e indicação do encarregado (art. 41)
- [ ] FRONT — tela "Licenças de terceiros" a partir do inventário de licenças das dependências (MIT/Apache exigem atribuição)
- [ ] JURÍDICO/PRODUTO — **risco trabalhista** (CLT art. 3º): regras do prestador sem sinais de subordinação (não controlar horário; penalidades proporcionais e com direito de defesa). Afeta as decisões da 3.11.6

**Ordem sugerida:** sprint 1 — registros de acesso, auditoria, aceite dos termos, identificação da empresa, maioridade (auditoria e aceite primeiro: não dá para registrar o passado); sprint 2 — exportação de dados, retenção, confirmação por e-mail, limite de tentativas; em paralelo com o jurídico — textos, transferência internacional, plano de incidentes e documentos da LGPD.

**Fontes:** [Lei 12.965/2014 — Marco Civil](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm) · [Decreto 8.771/2016](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/decreto/d8771.htm) · [Lei 13.709/2018 — LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) · [Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm) · [Lei 13.146/2015 — LBI](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm) · [ANPD — Resoluções (incidentes nº 15/2024; transferência internacional nº 19/2024; pequeno porte nº 2/2022)](https://www.gov.br/anpd/pt-br) · Lei 15.211/2025 (ECA Digital), CDC (Lei 8.078/1990), CTN (Lei 5.172/1966) e CLT em planalto.gov.br

---

## 4. Pendências de backend que bloqueiam (segurança)

Resolver antes de liberar pagamento real.

- [x] **Webhook aceita qualquer coisa:** agora valida `x-signature` (HMAC-SHA256 com `MP_WEBHOOK_SECRET`; sem segredo, recusa tudo com `401`) e busca o status e o valor reais em `GET /v1/payments/{id}` do MP. Valor divergente não aprova.
- [x] **Valor vem do app:** `amount` saiu de `CreatePaymentRequest`; o backend usa o `finalPrice` do agendamento.
- [x] **Consulta sem dono:** `GET /payments/booking/{id}` só responde ao cliente ou ao prestador do agendamento (`403` para os demais).
- [x] **Lista do prestador:** `GET /bookings/provider` buscava pelo id do usuário em vez do id do perfil de prestador; corrigido (sem perfil → `404`).
- [x] **Status sem regra:** `PATCH /bookings/{id}/status` segue a tabela abaixo (`BookingStatusPolicy`). `finalPrice` é obrigatório (> 0) ao concluir e recusado (`400`) nas outras transições. Prestador não agenda o próprio serviço.

| De | Para | Quem |
|---|---|---|
| `PENDING` | `CONFIRMED` | prestador |
| `PENDING` | `CANCELLED` | cliente ou prestador |
| `CONFIRMED` | `IN_PROGRESS` | prestador |
| `CONFIRMED` | `CANCELLED` | cliente ou prestador |
| `IN_PROGRESS` | `COMPLETED` (+ `finalPrice`) | prestador |

Qualquer outra combinação → `409 Conflict`.

---

## 5. Ordem sugerida

1. Segurança do backend (seção 4)
2. Base do frontend (3.0)
3. Autenticação (3.1)
4. Busca de prestadores (3.2)
5. Agendamentos do cliente (3.3)
6. Lado do prestador (3.4)
7. Pagamento (3.5)
8. Avaliações (3.6)
9. Notificações (3.7)
10. Perfil e upload (3.8, 3.9)
11. Modelo de cobrança: pagamento no agendamento, cancelamento/reembolso e assinatura (3.11)
12. Painel administrativo ([`PLATAFORMA-ADMIN.md`](PLATAFORMA-ADMIN.md))

A conformidade legal (3.12.1) é pré-requisito para publicar nas lojas e deve entrar antes dos itens 11 e 12.

Cada item entra com seus testes unitários (regra do CLAUDE.md).

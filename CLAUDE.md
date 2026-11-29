# Marido de Aluguel — Guia de Desenvolvimento

App mobile + web para agendamento de serviços domésticos. Produto comercial.

## Stack

- **Frontend:** React Native 0.88 + Expo SDK 58 + Expo Router + TypeScript
- **Backend:** Spring Boot 4.2 + Kotlin 2.4 (JDK 25) + PostgreSQL 19 + Redis 8
- **Pagamento:** Mercado Pago
- **Storage:** Firebase Storage
- **Push Notifications:** Expo Push Service (entrega via FCM no Android e APNs no iOS)
- **E-mail:** Spring Mail + Thymeleaf (SMTP)
- **Testes:** Jest + jest-expo (front), JUnit 5 + MockK (back)
- **Infra:** Docker Compose, GitHub Actions, Git Flow

## Regras Obrigatórias

### Mensagens ao usuário
- Toda mensagem que pode chegar ao usuário é em **português**: `ApiException`, validações (`message = "..."`), páginas HTML do backend e textos do app
- Detalhes técnicos (stack trace, SQL, texto de exceção) só no log, nunca na resposta — o `GlobalExceptionHandler` já garante isso no 500

### Nomenclatura
- No frontend, usar **Service** (nunca "Store"). Ex: `AuthService`, `BookingService`
- Hooks de acesso: `useAuthService()`, `useBookingService()` (nunca `useAuth`, `useBooking`)
- Services implementados via React Context + Provider pattern
- Backend Kotlin: `NomeController.kt`, `NomeService.kt`, `NomeRepository.kt`, `Nome.kt` (entity)

### Arquitetura Frontend
```
frontend/
  app/              → Expo Router (file-based routing)
    (auth)/         → Login, Register
    (tabs)/         → Tab navigator (Home, Buscar, Agendamentos, Perfil)
    prestador/      → Provider detail [id]
    agendamento/    → New booking
    pagamento/      → Payment [id]
  src/
    components/     → Componentes reutilizáveis (StarRating, CategoryCard, ProviderCard, BookingCard)
    constants/      → Cores, categorias, mock data
    services/       → Context providers (AuthService, BookingService)
    types/          → TypeScript types
```
- Componentes reutilizáveis em `src/components/`
- Lógica de estado via Context + hooks em `src/services/`
- Types centralizados em `src/types/`
- Constantes e mock data em `src/constants/`

### Arquitetura Backend — MVC
- **Controller** → recebe requests, valida DTOs, delega para Service
- **Service** → lógica de negócio, transações, autorização
- **Repository** → Spring Data JPA
- **Model** → entidade JPA
- Nunca expor entidades diretamente nos endpoints — usar DTOs
- Exception handling centralizado no `GlobalExceptionHandler`

### SOLID (aplicar em toda alteração)
- **S** — Cada service/component tem uma única responsabilidade
- **O** — Código aberto para extensão, fechado para modificação
- **L** — Subtipos substituíveis
- **I** — Interfaces pequenas e específicas
- **D** — Depender de abstrações (React Context / Spring IoC)

### Testes Unitários
- A cada feature ou tarefa concluída, implementar os testes unitários correspondentes antes de seguir para a próxima
- Não acumular testes para uma fase separada — testes fazem parte da entrega da tarefa
- Frontend: Jest + jest-expo, testes em `__tests__/` ao lado do código (nunca dentro de `app/`, que o Expo Router lê como rota) | Backend: JUnit 5 + MockK

### Evitar Duplicação
- Componentes visuais reutilizáveis em `src/components/`
- Lógica compartilhada em services ou utils
- Types centralizados — nunca redefinir tipos inline
- Nunca duplicar lógica entre telas — extrair para service ou util

### Git Flow
- Branches: `main` (prod) → `develop` → `feat/*`, `fix/*`, `refactor/*`, `chore/*`
- Commits: Conventional Commits (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`)
- PRs sempre para `develop`, nunca direto para `main`
- Nunca push para develop, sempre crie uma branch separada e faça o PR
- Branch atual: `feat/commercial-rebuild`

## Comandos

```bash
# Frontend
cd frontend
npm start          # expo start
npm run android    # expo start --android
npm run ios        # expo start --ios
npm run web        # expo start --web
npm run typecheck  # tsc --noEmit
npm test           # jest

# Backend
cd backend
./gradlew bootRun                    # rodar local
./gradlew test                       # testes
./gradlew bootJar                    # build JAR

# Infra
docker-compose up -d                 # PostgreSQL + Redis
```

## Estado Atual

### Frontend (integrado à API)
- Auth (OAuth2 + PKCE), busca de prestadores/categorias, agendamentos do cliente e lado do prestador usam a API real (`src/services/api/`)
- Tabs por tipo de usuário: cliente (Início, Buscar, Agendamentos, Perfil), prestador (Pedidos, Serviços, Perfil) — `href: null` esconde as do outro tipo
- Listas paginadas usam `usePaginatedList` (base de `useProviderSearch` e `useBookings`); telas de lista usam `StatusTabs` + `BookingList`
- Regras de status no app ficam em `src/utils/bookingRules.ts` (espelham a `BookingStatusPolicy` do backend)
- Pagamento: Pix (QR + copia e cola) e cartão (Checkout Pro) via `PaymentService` + `usePayment` (polling); prestador conecta a conta MP em Serviços
- Avaliações: depois do pagamento (`ReviewService` + `ReviewModal`; "Avaliar" no card e na confirmação do pagamento)
- Notificações: `PushService` (expo-notifications; registra o aparelho ao entrar, abre a tela certa ao tocar)
- Conta: telas em `app/conta/` (editar com foto, notificações, endereços, senha e exclusão, ajuda) via `AccountService`; formulários usam `ModalHeader`, `TextField` e `PrimaryButton`
- Ainda falta: refinar estilos web/mobile (T3.6)

### Backend (quase completo)
- Auth, User, Category, Provider, Booking, Review: 100%
- Payment: Mercado Pago com split (OAuth do prestador em `SellerAccountService`, tokens cifrados com `TokenCipher`, comissão via `application_fee`/`marketplace_fee`). Pronto, mas **nunca testado com credenciais reais** — ver "Configurar quando as credenciais chegarem" em `docs/REQUISITOS.md` 3.5
- Notification: push (Expo Push Service) + e-mail (Spring Mail + Thymeleaf) disparados por eventos de domínio depois do commit (`NotificationListener`). Pronto, mas **sem credenciais** (EAS/Firebase, SMTP) — ver `docs/REQUISITOS.md` 3.7
- User: perfil, preferências, endereços, troca de senha, exclusão de conta (anonimiza; `AccountDeletionCheck` bloqueia com pendência, `AccountDeletedEvent` limpa os outros módulos) e foto (`ImageSanitizer` regrava em JPEG 512 px; `AvatarStorage` em disco no dev, Firebase Storage em produção)

### Pendências prioritárias
1. Testar com credenciais reais: Mercado Pago sandbox (3.5), EAS/Firebase e SMTP (3.7)
2. Refinar estilos web/mobile (T3.6)
3. Testes E2E e lint (Fase 4)
4. Configurar CI/CD (GitHub Actions)
5. Documentar o projeto

## Segurança (Spring Security)
- JWT stateless com `JwtAuthFilter`
- Rotas públicas: `/api/auth/**`, `/api/categories`, `GET /api/providers/**`
- Rotas protegidas: todas as demais
- Password: BCrypt
- Frontend: interceptor HTTP adiciona token JWT

## Ambientes
- Dev: `http://localhost:8080/api` (backend) + Expo dev server (frontend)
- Prod: `https://api.maridodealuguel.com.br/api`
- DB: PostgreSQL 19 via Docker (`docker-compose up -d`)
- Cache: Redis 8 via Docker

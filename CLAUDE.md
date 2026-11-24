# Marido de Aluguel — Guia de Desenvolvimento

App mobile + web para agendamento de serviços domésticos. Produto comercial.

## Stack

- **Frontend:** Angular 22 (standalone components, Signals, Signal Forms) + Ionic 9 + Capacitor 8
- **Backend:** Spring Boot 3.4.1 + Kotlin + PostgreSQL 16 + Redis 7
- **Pagamento:** Mercado Pago
- **Storage:** Firebase Storage
- **Push Notifications:** Firebase Cloud Messaging (FCM)
- **Testes:** Vitest (front), JUnit 5 + MockK (back)
- **Infra:** Docker Compose, GitHub Actions, Git Flow

## Regras Obrigatórias

### Nomenclatura
- No frontend, usar **Service** (nunca "Store"). Ex: `AuthService`, `BookingService`, `auth.service.ts`
- Arquivos Angular: `nome.page.ts`, `nome.component.ts`, `nome.service.ts`, `nome.pipe.ts`, `nome.directive.ts`, `nome.guard.ts`
- Backend Kotlin: `NomeController.kt`, `NomeService.kt`, `NomeRepository.kt`, `Nome.kt` (entity)

### Templates e Estilos
- **Nunca** usar HTML inline (`template:`) nos arquivos `.ts` — sempre arquivo `.html` dedicado (`templateUrl:`)
- **Nunca** usar CSS por componente (`styles:`) — usar CSS global (`src/global.scss`) sempre
- Arquivos `.ts` contêm apenas lógica, imports e decorador com `templateUrl`

### Arquitetura Frontend — Feature-based
```
frontend/src/app/
  core/           → Singleton services, guards, interceptors (carregados 1x)
  shared/         → Componentes, pipes, directives, utils e models reutilizáveis
  features/       → Cada feature é auto-contida (pages, services, routes)
```
- Features **nunca importam** de outras features diretamente
- Comunicação entre features via `shared/` ou `core/` services
- Usar **lazy loading** (`loadComponent`/`loadChildren`) em todas as rotas
- Standalone components (sem NgModules)
- State management via **Angular Signals** em services
- Forms via **Signal Forms** (Angular 22), NÃO Reactive Forms
- DI via `inject()`, não constructor injection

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
- **D** — Depender de abstrações (Angular DI / Spring IoC)

### Evitar Duplicação
- Lógica reutilizável vai para `shared/utils/` (DateUtils, StringUtils, FormUtils)
- Componentes visuais reutilizáveis vão para `shared/components/`
- Directives reutilizáveis vão para `shared/directives/`
- Nunca duplicar lógica entre pages — extrair para service ou util

### Git Flow
- Branches: `main` (prod) → `develop` → `feat/*`, `fix/*`, `refactor/*`, `chore/*`
- Commits: Conventional Commits (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`)
- PRs sempre para `develop`, nunca direto para `main`
- Branch atual: `feat/commercial-rebuild`

## Comandos

```bash
# Frontend
cd frontend
npm start          # dev server (ng serve)
npm run build      # build produção
npm run test       # testes (vitest)
npm run lint       # eslint

# Backend
cd backend
./gradlew bootRun                    # rodar local
./gradlew test                       # testes
./gradlew bootJar                    # build JAR

# Infra
docker-compose up -d                 # PostgreSQL + Redis
```

## Estado Atual

### Frontend (UI pronta, dados MOCK)
Os services abaixo usam dados mock e precisam ser integrados com a API real:
- `frontend/src/app/features/auth/services/auth.service.ts` — login/register mockados
- `frontend/src/app/features/booking/services/booking.service.ts` — bookings mockados
- `frontend/src/app/shared/constants/mock-providers.ts` — providers mockados (search, home, provider-detail usam este)

### Backend (quase completo)
- Auth, User, Category, Provider, Booking, Review: 100%
- Payment: 60% (falta Mercado Pago real — ver TODOs em `PaymentService.kt`)
- Notification: 20% (falta FCM + Spring Mail — ver TODOs em `NotificationService.kt`)

### Pendências prioritárias
1. Criar shared utils (DateUtils, StringUtils, FormUtils) e directives
2. Integrar frontend services com API real (remover mocks)
3. Integrar Mercado Pago e FCM no backend
4. Implementar telas de perfil (editar, notificações, configurações, ajuda)
5. Adicionar testes unitários e E2E
6. Configurar CI/CD (GitHub Actions)
7. Documentar o projeto

## Segurança (Spring Security)
- JWT stateless com `JwtAuthFilter`
- Rotas públicas: `/api/auth/**`, `/api/categories`, `GET /api/providers/**`
- Rotas protegidas: todas as demais
- Password: BCrypt
- Frontend: `AuthInterceptor` adiciona token, `ErrorInterceptor` trata 401

## Ambientes
- Dev: `http://localhost:8080/api` (backend) + `http://localhost:4200` (frontend)
- Prod: `https://api.maridodealuguel.com.br/api`
- DB: PostgreSQL 16 via Docker (`docker-compose up -d`)
- Cache: Redis 7 via Docker

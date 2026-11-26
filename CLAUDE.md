# Marido de Aluguel — Guia de Desenvolvimento

App mobile + web para agendamento de serviços domésticos. Produto comercial.

## Stack

- **Frontend:** React Native 0.88 + Expo SDK 58 + Expo Router + TypeScript
- **Backend:** Spring Boot 4.2 + Kotlin 2.4 (JDK 25) + PostgreSQL 19 + Redis 8
- **Pagamento:** Mercado Pago
- **Storage:** Firebase Storage
- **Push Notifications:** Firebase Cloud Messaging (FCM)
- **Testes:** Jest + jest-expo (front), JUnit 5 + MockK (back)
- **Infra:** Docker Compose, GitHub Actions, Git Flow

## Regras Obrigatórias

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

### Frontend (UI pronta, dados MOCK)
Os services abaixo usam dados mock e precisam ser integrados com a API real:
- `frontend/src/services/AuthService.tsx` — login/register mockados
- `frontend/src/services/BookingService.tsx` — bookings mockados
- `frontend/src/constants/mock-providers.ts` — providers mockados

### Backend (quase completo)
- Auth, User, Category, Provider, Booking, Review: 100%
- Payment: 60% (falta Mercado Pago real — ver TODOs em `PaymentService.kt`)
- Notification: 20% (falta FCM + Spring Mail — ver TODOs em `NotificationService.kt`)

### Pendências prioritárias
1. Integrar frontend services com API real (remover mocks)
2. Integrar Mercado Pago e FCM no backend
3. Implementar telas de perfil (editar, notificações, configurações, ajuda)
4. Adicionar testes unitários e E2E
5. Configurar CI/CD (GitHub Actions)
6. Documentar o projeto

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

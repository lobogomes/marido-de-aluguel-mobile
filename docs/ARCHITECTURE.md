# Arquitetura — Marido de Aluguel

## Visao Geral

App mobile + web para agendamento de servicos domesticos. Frontend React Native + Expo com backend Spring Boot/Kotlin.

---

## Frontend — React Native + Expo SDK 58

```
frontend/
  app/                              # Expo Router (file-based routing)
    _layout.tsx                     # Root layout (providers, fonts)
    index.tsx                       # Entry redirect
    (auth)/
      _layout.tsx                   # Auth layout (stack)
      login.tsx                     # Login screen
      register.tsx                  # Register screen
    (tabs)/
      _layout.tsx                   # Tab navigator (Home, Buscar, Agendamentos, Perfil)
      index.tsx                     # Home tab (categorias + destaques)
      buscar.tsx                    # Search tab (busca com filtros)
      agendamentos.tsx              # Bookings tab (lista de agendamentos)
      perfil.tsx                    # Profile tab (menu com opcoes)
    prestador/
      [id].tsx                      # Provider detail screen
    agendamento/
      novo.tsx                      # New booking screen
    pagamento/
      [id].tsx                      # Payment screen (QR Code PIX)
  src/
    components/                     # Componentes reutilizaveis
      StarRating.tsx                # Componente de estrelas
      CategoryCard.tsx              # Card de categoria
      ProviderCard.tsx              # Card de prestador
      BookingCard.tsx               # Card de agendamento
    constants/                      # Constantes e dados mock
      colors.ts                     # Design system colors
      categories.ts                 # SERVICE_CATEGORIES + URGENCY_OPTIONS
      mock-providers.ts             # MOCK — a remover na integracao com API
    services/                       # Context + Provider pattern
      AuthService.tsx               # MOCK — login, register, token
      BookingService.tsx            # MOCK — CRUD bookings
    types/
      index.ts                      # Interfaces TypeScript (User, Provider, Booking, etc.)
```

### Regras da Arquitetura
- State management via **React Context + Provider** pattern
- Hooks de acesso: `useAuthService()`, `useBookingService()` (nunca `useAuth`, `useBooking`)
- Nomenclatura: sempre "Service" (nunca "Store")
- Types centralizados em `src/types/`
- Componentes reutilizaveis em `src/components/`
- Logica compartilhada em services ou utils

---

## Backend — MVC Architecture (Spring Boot 4.2 + Kotlin 2.4)

```
backend/src/main/kotlin/com/maridodealuguel/
  config/
    SecurityConfig.kt              # JWT stateless, rotas publicas/protegidas
    CorsConfig.kt                  # CORS para localhost e producao
    RedisConfig.kt                 # Cache com Redis
  common/
    ApiException.kt                # Excecoes custom
    GlobalExceptionHandler.kt      # Handler centralizado de erros
    PageResponse.kt                # Wrapper de paginacao generico
  auth/
    AuthController.kt              # POST /auth/register, /auth/login, /auth/refresh
    AuthService.kt                 # Logica de autenticacao
    JwtUtil.kt                     # Geracao/validacao JWT (JJWT)
    JwtAuthFilter.kt               # Filtro que valida token em cada request
    dto.kt                         # LoginRequest, RegisterRequest, AuthResponse
  user/
    User.kt                        # Entidade (UUID, name, email, phone, type, avatarUrl)
    UserRepository.kt
    UserService.kt
    UserController.kt              # GET/PUT /users/me
  category/
    ServiceCategory.kt             # Entidade (id, name, icon, color, description)
    ServiceCategoryRepository.kt
    ServiceCategoryController.kt   # GET /categories
  provider/
    Provider.kt                    # Entidade (bio, lat/lng, verified, available)
    ProviderServiceEntity.kt       # Servicos do prestador (preco min/max)
    ProviderRepository.kt          # Queries geo-espaciais
    ProviderServiceEntityRepository.kt
    ProviderService.kt
    ProviderController.kt          # GET /providers, GET /providers/:id
  booking/
    Booking.kt                     # Entidade (status, urgency, scheduledDate/Time, prices)
    BookingRepository.kt
    BookingService.kt
    BookingController.kt           # POST /bookings, GET /bookings/client, PATCH /bookings/:id/status
  payment/
    Payment.kt                     # Entidade (method, status, mpPaymentId, mpQrCode)
    PaymentRepository.kt
    PaymentService.kt              # 60% — falta Mercado Pago API real
    PaymentController.kt           # POST /payments, POST /payments/webhook
  review/
    Review.kt                      # Entidade (rating 1-5, comment)
    ReviewRepository.kt
    ReviewService.kt
    ReviewController.kt            # POST /reviews, GET /providers/:id/reviews
  notification/
    NotificationService.kt         # 20% — falta FCM + Spring Mail
```

### Regras da Arquitetura
- **Controller** -> recebe requests, valida DTOs, delega para Service
- **Service** -> logica de negocio, transacoes, autorizacao
- **Repository** -> Spring Data JPA
- **Model** -> entidade JPA com validacao
- **DTOs** -> nunca expor entidades diretamente
- Exception handling centralizado no `GlobalExceptionHandler`

---

## Seguranca (Spring Security)

- JWT stateless com `JwtAuthFilter`
- Rotas publicas: `/api/auth/**`, `/api/categories`, `GET /api/providers/**`, `/api/payments/webhook`
- Rotas protegidas: todas as demais
- Password: BCrypt
- CORS: localhost (dev) + *.maridodealuguel.com.br (prod)

---

## Banco de Dados

- PostgreSQL 19 via Docker
- Flyway migrations: V1 (schema com indices geo) + V2 (seed 12 categorias)
- Redis 8 via Docker (cache)

---

## Ambientes

| Ambiente | Backend | Frontend |
|----------|---------|----------|
| Dev | http://localhost:8080/api | Expo dev server (localhost:8081) |
| Prod | https://api.maridodealuguel.com.br/api | EAS Build (mobile) + Web deploy |

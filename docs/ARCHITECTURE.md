# Arquitetura — Marido de Aluguel

## Visao Geral

App mobile + web para agendamento de servicos domesticos. Frontend Angular/Ionic com backend Spring Boot/Kotlin.

---

## Frontend — Feature-based Architecture (Angular 22)

```
frontend/src/app/
  core/                            # Singleton services, guards, interceptors (carregados 1x)
    services/
      api-base.service.ts          # Base HTTP com apiUrl
    interceptors/
      auth.interceptor.ts          # Adiciona JWT no header Authorization
      error.interceptor.ts         # Trata 401, faz logout e redireciona
    guards/
      auth.guard.ts                # Protege rotas autenticadas
  shared/                          # Reutilizavel entre features
    components/
      star-rating/                 # Componente de estrelas
      provider-card/               # Card de prestador
      booking-card/                # Card de agendamento
      category-card/               # Card de categoria
      empty-state/                 # Estado vazio reutilizavel
      loading-spinner/             # Spinner padronizado
      confirm-dialog/              # Dialog de confirmacao
    pipes/
      currency-brl.pipe.ts         # Formata moeda BRL
      relative-time.pipe.ts        # "Hoje", "Ontem", "3 dias atras"
    models/
      index.ts                     # Interfaces TypeScript (User, Provider, Booking, etc.)
    constants/
      categories.ts                # SERVICE_CATEGORIES + URGENCY_OPTIONS
      colors.ts                    # Design system colors
    utils/
      date.utils.ts                # formatDateBR, isToday, isPast, getRelativeTime, toISO
      string.utils.ts              # capitalize, truncate, toSlug, formatPhone, formatCPF, formatCEP
      form.utils.ts                # cpfValidator, phoneValidator, cepValidator, matchFields, getErrorMessage
    directives/
      mask.directive.ts            # Mascara de input (phone, CPF, CEP)
      autofocus.directive.ts       # Auto-focus em inputs
      debounce-click.directive.ts  # Prevenir double-click
  features/                        # Cada feature e auto-contida
    auth/
      pages/login.page.ts, register.page.ts
      services/auth.service.ts     # Login, register, refresh token (API real)
      auth.routes.ts
    home/
      pages/home.page.ts           # Categorias + destaques
      services/category.service.ts # GET /api/categories
      home.routes.ts
    search/
      pages/search.page.ts         # Busca server-side com filtros
      search.routes.ts
    provider/
      pages/provider-detail.page.ts
      services/provider.service.ts # GET /api/providers, GET /api/providers/:id
      provider.routes.ts
    booking/
      pages/new-booking.page.ts, booking-list.page.ts
      services/booking.service.ts  # CRUD bookings (API real)
      booking.routes.ts
    payment/
      pages/payment.page.ts        # Pagamento com QR Code PIX
      services/payment.service.ts  # POST /api/payments
      payment.routes.ts
    profile/
      pages/profile.page.ts        # Menu com editar, notificacoes, configuracoes, ajuda
      profile.routes.ts
    tabs/
      tabs.page.ts                 # Tab navigation shell
      tabs.routes.ts
```

### Regras da Arquitetura
- Features **nunca importam** de outras features diretamente
- Comunicacao entre features via `shared/` ou `core/` services
- Lazy loading em todas as rotas (`loadComponent`/`loadChildren`)
- State management via **Angular Signals** em services
- Standalone components (sem NgModules)
- DI via `inject()`, nao constructor injection
- Signal Forms (nao Reactive Forms)
- Nomenclatura: sempre "Service" (nunca "Store")

---

## Backend — MVC Architecture (Spring Boot 3.4.1 + Kotlin)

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
- **Controller** → recebe requests, valida DTOs, delega para Service
- **Service** → logica de negocio, transacoes, autorizacao
- **Repository** → Spring Data JPA
- **Model** → entidade JPA com validacao
- **DTOs** → nunca expor entidades diretamente
- Exception handling centralizado no `GlobalExceptionHandler`

---

## Seguranca (Spring Security)

- JWT stateless com `JwtAuthFilter`
- Rotas publicas: `/api/auth/**`, `/api/categories`, `GET /api/providers/**`, `/api/payments/webhook`
- Rotas protegidas: todas as demais
- Password: BCrypt
- CORS: localhost (dev) + *.maridodealuguel.com.br (prod)
- Frontend: `AuthInterceptor` adiciona token, `ErrorInterceptor` trata 401

---

## Banco de Dados

- PostgreSQL 16 via Docker
- Flyway migrations: V1 (schema com indices geo) + V2 (seed 12 categorias)
- Redis 7 via Docker (cache)

---

## Ambientes

| Ambiente | Backend | Frontend |
|----------|---------|----------|
| Dev | http://localhost:8080/api | http://localhost:4200 |
| Prod | https://api.maridodealuguel.com.br/api | Vercel |

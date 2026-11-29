# Plano de Implementacao — Marido de Aluguel

## Contexto

App mobile + web para agendamento de servicos domesticos. Produto comercial com React Native + Expo SDK 58 + Spring Boot + Kotlin.

---

## Status por Fase

### Fase 0 — Migracao para React Native + Expo ✅ CONCLUIDA
- [x] Migrar de Angular/Ionic para React Native + Expo Router
- [x] Recriar todas as telas em React Native (auth, tabs, prestador, agendamento, pagamento)
- [x] Criar services com Context + Provider pattern (AuthService, BookingService)
- [x] Criar componentes reutilizaveis (StarRating, CategoryCard, ProviderCard, BookingCard)
- [x] Configurar types centralizados, constantes e mock data

### Regra: Testes a cada fase concluída
Toda fase deve incluir testes unitarios antes de ser marcada como concluida. Nao acumular testes de uma fase para a próxima.

### Fase 1 — Integracao Frontend <-> Backend ✅ CONCLUIDA (falta o aceite ponta a ponta manual)
Autenticacao e autorizacao via **OAuth2.0** (decisao 2026-11-26): Spring Authorization Server embutido no backend (MVP), `authorization_code` + PKCE. Ver `docs/REQUISITOS.md` secao 3.1. Branch: `feat/oauth2`.
- [x] T1.0 Criar utilitarios shared (formatadores, helpers HTTP, API client)
- [x] T1.0a Backend: Spring Authorization Server (emite tokens; usuarios na tabela `User`, BCrypt) + Resource Server; remover `JwtAuthFilter`/`JwtUtil`
- [x] T1.0b Backend: autorizacao por roles `CLIENT`/`PROVIDER` (claim no token) + scopes, `@PreAuthorize` nos endpoints; testes JUnit 5 + MockK
- [x] T1.0c Backend: access token curto (5-15 min), refresh token com rotacao (revogacao de toda a sessao em caso de reuso fica para depois); client publico do app (PKCE, sem secret) com redirect URI do app
- [x] T1.1 Integrar AuthService com API real via OAuth2 (`expo-auth-session` + PKCE, navegador do sistema, tokens em `expo-secure-store`)
- [x] T1.2 Criar ProviderService (Context + Provider) com chamadas API
- [x] T1.3 Integrar BookingService com API real (CRUD + status)
- [x] T1.4 Criar CategoryService com chamada API
- [x] T1.5 Integrar tela Buscar com ProviderService (server-side search)
- [x] T1.6 Lado do prestador: perfil + servicos (`/providers/me`), tabs proprias, pedidos recebidos com aceitar/recusar/iniciar/concluir

### Fase 2 — Pagamento e Notificacoes ✅ IMPLEMENTADA (falta testar com credenciais reais)
- [x] T2.1 Integrar Mercado Pago no backend (Pix + Checkout Pro com split; OAuth do prestador) — falta testar com credenciais reais
- [x] T2.2 Criar PaymentService no frontend (QR Pix, Checkout Pro, polling; conta de recebimento do prestador)
- [x] T2.3 Push (Expo Push Service → FCM/APNs) backend + expo-notifications — falta projeto EAS/Firebase para testar
- [x] T2.4 Integrar Spring Mail com templates Thymeleaf — falta SMTP para testar

### Fase 3 — Funcionalidades Complementares ⬜ PENDENTE
- [x] T3.1 Tela de Editar Perfil (upload avatar via expo-image-picker + Firebase Storage) — Storage sem credenciais
- [x] T3.2 Tela de Notificacoes: preferencias (push/e-mail). Lista de notificacoes no app ficou de fora (os avisos chegam por push)
- [x] T3.3 Tela de Configuracoes (preferencias, alterar senha, excluir conta, enderecos salvos)
- [x] T3.4 Tela de Ajuda e Suporte (FAQ, contato)
- [x] T3.5 Sistema de Reviews no frontend (avaliar depois de pagar)
- [ ] T3.6 Refinar estilos para web e mobile (responsividade, layout adaptativo, Platform-specific styles)

### Fase 4 — Qualidade e Testes ⬜ PENDENTE
- [ ] T4.1 Revisar cobertura de testes unitarios frontend (Vitest, >80% cobertura services)
- [ ] T4.2 Revisar cobertura de testes unitarios backend (JUnit 5 + MockK, >80% cobertura)
- [ ] T4.3 Testes E2E (Detox ou Maestro para mobile)
- [ ] T4.4 Linting + pre-commit hooks

### Fase 5 — DevOps e Deploy ⬜ PENDENTE
- [ ] T5.1 GitHub Actions — CI (lint, testes, build)
- [ ] T5.2 GitHub Actions — CD (deploy automatico)
- [ ] T5.3 Build mobile (EAS Build — Android + iOS) + deploy web
- [ ] T5.4 Monitoramento (Sentry + Firebase Analytics)
- [ ] T5.5 Configurar Git Flow e branch protection

### Fase 6 — Publicacao nas Lojas ⬜ PENDENTE
- [ ] T6.1 Criar contas (Google Play $25, Apple $99/ano)
- [ ] T6.2 Preparar assets de loja (icone 1024x1024, screenshots, descricoes)
- [ ] T6.3 Criar paginas legais (Privacidade LGPD, Termos de Uso)
- [ ] T6.4 Configurar signing e certificados
- [ ] T6.5 Teste fechado Android (20 testers, 14 dias)
- [ ] T6.6 Submeter para review

### Fase 7 — Documentacao ⬜ PENDENTE
- [ ] T7.1 README.md, frontend/README.md, backend/README.md
- [ ] docs/API.md, docs/DEPLOYMENT.md, docs/CONTRIBUTING.md, CHANGELOG.md

### Evolucao futura da autenticacao (pos-MVP, nao fazer agora)
MFA, painel de administracao de usuarios, login social (Google/Apple), auditoria detalhada de logins e alta disponibilidade. Como o app ja fala OAuth2 padrao, migrar para Keycloak ou IdP gerenciado (Auth0, Cognito) so troca a URL do emissor e a configuracao.

---

## Custos de Infra (estimativa mensal)

### MVP: ~$10-50/mes
- Railway ~$5-15, Firebase $0-10, Sentry $0, GitHub $0, Dominio ~$3/mes

### Escala: ~$120-250/mes
- AWS ECS ~$30-100, RDS ~$15-30, ElastiCache ~$12-25, Firebase ~$10-50, Sentry $26

### Taxas fixas
- Google Play: $25 (unica)
- Apple Developer: $99/ano
- Mercado Pago: 4,99% por transacao (PIX: 0,99%)

---

## Verificacao por Fase

1. **Fase 1:** Login OAuth2 (PKCE) funciona, token expirado renova, rota de PROVIDER recusa CLIENT (403), buscar prestadores retorna do banco, booking persiste no PostgreSQL
2. **Fase 2:** PIX gera QR real, push chega no dispositivo, email enviado
3. **Fase 3:** Perfil editavel com upload de foto, notificacoes listadas, review funciona
4. **Fase 4:** Testes >80% cobertura, lint limpo, E2E verde
5. **Fase 5:** Push na develop dispara CI, merge na main faz deploy, app roda Android/iOS
6. **Fase 6:** App aprovado Google Play e App Store
7. **Fase 7:** Docs completos, Swagger acessivel

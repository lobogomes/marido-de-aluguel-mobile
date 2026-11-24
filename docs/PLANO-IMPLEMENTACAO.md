# Plano de Implementacao — Marido de Aluguel

## Contexto

App mobile + web para agendamento de servicos domesticos. Produto comercial com Angular 22 + Ionic 9 + Spring Boot + Kotlin.

---

## Status por Fase

### Fase 0 — Limpeza de codigo obsoleto ✅ CONCLUIDA
- [x] T0.1 Remover AGENTS.md (referenciava Expo/React Native)
- [x] T0.2 Remover codigo React/Expo da raiz (App.tsx, app.json, index.ts, package.json, package-lock.json, tsconfig.json, app/, src/, assets/)
- [x] T0.3 Renomear .store.ts para .service.ts (AuthStore→AuthService, BookingStore→BookingService)
- [x] Remover mock-providers.ts (nao mais referenciado)
- [x] Limpar .gitignore (remover regras Expo/Metro)

### T1.0 — Shared Utils ✅ CONCLUIDA
- [x] DateUtils (formatDateBR, formatTimeBR, isToday, isPast, getRelativeTime, toISO)
- [x] StringUtils (capitalize, truncate, toSlug, formatPhone, formatCPF, formatCEP, onlyDigits)
- [x] FormUtils (cpfValidator, phoneValidator, cepValidator, matchFields, getErrorMessage)
- [x] Directives: mask (phone/CPF/CEP), autofocus, debounce-click
- [x] Componentes: empty-state, loading-spinner, confirm-dialog

### Fase 1 — Integracao Frontend ↔ Backend ✅ CONCLUIDA
- [x] T1.1 AuthService integrado com API real (login, register, refresh token)
- [x] T1.2 ProviderService criado (GET /api/providers, GET /api/providers/:id, reviews)
- [x] T1.3 BookingService integrado com API real (CRUD + status)
- [x] T1.4 CategoryService criado (GET /api/categories)
- [x] T1.5 SearchPage atualizada (busca server-side com filtros)
- [x] T2.2 PaymentService criado no frontend (POST /api/payments, GET status, QR Code)
- [x] Todas as pages atualizadas para usar services reais
- [ ] T1.6 Migrar forms para Signal Forms (pendente)

### Fase 2 — Pagamento e Notificacoes ⬜ PENDENTE
- [ ] T2.1 Integrar Mercado Pago no backend (PaymentService.kt)
- [ ] T2.3 Integrar Firebase Cloud Messaging (backend + frontend Capacitor plugin)
- [ ] T2.4 Integrar Spring Mail com templates Thymeleaf

### Fase 3 — Funcionalidades Complementares ⬜ PENDENTE
- [ ] T3.1 Tela de Editar Perfil (upload avatar, editar dados)
- [ ] T3.2 Tela de Notificacoes (listar, marcar como lida)
- [ ] T3.3 Tela de Configuracoes (preferencias, alterar senha, excluir conta)
- [ ] T3.4 Tela de Ajuda e Suporte (FAQ, contato)
- [ ] T3.5 Sistema de Reviews no frontend

### Fase 4 — Qualidade e Testes ⬜ PENDENTE
- [ ] T4.1 Testes unitarios frontend (Vitest, >80% cobertura services)
- [ ] T4.2 Testes unitarios backend (JUnit 5 + MockK, >80% cobertura)
- [ ] T4.3 Testes E2E (Cypress ou Playwright)
- [ ] T4.4 Prettier + Husky + lint-staged

### Fase 5 — DevOps e Deploy ⬜ PENDENTE
- [ ] T5.1 GitHub Actions — CI (lint, testes, build)
- [ ] T5.2 GitHub Actions — CD (deploy automatico)
- [ ] T5.3 Build mobile (Capacitor Android + iOS)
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

---

## Custos de Infra (estimativa mensal)

### MVP: ~$10-50/mes
- Railway ~$5-15, Vercel $0-20, Firebase $0-10, Sentry $0, GitHub $0, Dominio ~$3/mes

### Escala: ~$120-250/mes
- AWS ECS ~$30-100, RDS ~$15-30, ElastiCache ~$12-25, Vercel $20/membro, Firebase ~$10-50, Sentry $26

### Taxas fixas
- Google Play: $25 (unica)
- Apple Developer: $99/ano
- Mercado Pago: 4,99% por transacao (PIX: 0,99%)

---

## Verificacao por Fase

1. **Fase 1:** Login real funciona, buscar prestadores retorna do banco, booking persiste no PostgreSQL
2. **Fase 2:** PIX gera QR real, push chega no dispositivo, email enviado
3. **Fase 3:** Perfil editavel com upload de foto, notificacoes listadas, review funciona
4. **Fase 4:** `ng test` >80% cobertura, `ng lint` limpo, E2E verde
5. **Fase 5:** Push na develop dispara CI, merge na main faz deploy, app roda Android/iOS
6. **Fase 6:** App aprovado Google Play e App Store
7. **Fase 7:** Docs completos, Swagger acessivel

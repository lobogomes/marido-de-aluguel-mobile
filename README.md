# Marido de Aluguel

App mobile + web para agendamento de serviços domésticos.

- **Frontend:** React Native + Expo (pasta `frontend/`)
- **Backend:** Spring Boot + Kotlin, JDK 25 (pasta `backend/`)
- **Banco e cache:** PostgreSQL 19 e Redis 8 via Docker

Detalhes de arquitetura em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Pré-requisitos

- Docker Desktop (aberto e rodando)
- Node.js e npm
- JDK 17 ou mais novo para executar o Gradle (o JDK 25 do projeto é baixado automaticamente se não estiver instalado)

## Como rodar

Use um terminal para cada parte.

### 1. Banco e cache

```bash
docker compose up -d
```

Sobe o PostgreSQL (porta 5432) e o Redis (porta 6379). Os dados ficam salvos entre reinícios.

### 2. Backend

```bash
cd backend
./gradlew bootRun
```

No PowerShell, use `.\gradlew bootRun`. O perfil `dev` é o padrão e as migrações do banco rodam sozinhas na subida.

Fica pronto quando aparecer `Started MaridoDeAluguelApplicationKt` no terminal.

- API: http://localhost:8080/api
- Swagger: http://localhost:8080/swagger-ui/index.html

### 3. Frontend

```bash
cd frontend
npm install   # só na primeira vez ou quando as dependências mudarem
npm start
```

No terminal do Expo:

- `w` abre a versão web;
- `a` abre o emulador Android;
- ou leia o QR code com o app Expo Go no celular.

Para abrir direto em uma plataforma: `npm run web` ou `npm run android`.

> O frontend ainda usa dados de exemplo e não chama o backend. As telas não mostram o que está no banco até a integração ser feita.

### Para parar

- Backend e frontend: `Ctrl+C` no terminal de cada um.
- Banco e cache: `docker compose down` (os dados continuam salvos).

## Testes

```bash
# Frontend
cd frontend
npm run typecheck
npm test

# Backend
cd backend
./gradlew test
```

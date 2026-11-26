// Defina EXPO_PUBLIC_API_URL no frontend/.env (veja .env.example).
// Emulador Android: http://10.0.2.2:8080/api · Celular físico: IP da máquina na rede.
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080/api';

export const apiConfig = {
  apiUrl: API_URL,
  /** Authorization Server: mesma origem da API, sem o prefixo `/api`. */
  authUrl: process.env.EXPO_PUBLIC_AUTH_URL ?? API_URL.replace(/\/api\/?$/, ''),
  /** Client público do app, registrado no backend (`app.auth.client.id`). */
  clientId: 'marido-app',
  scopes: [
    'profile:read',
    'profile:write',
    'booking:read',
    'booking:write',
    'payment:write',
    'review:write',
  ],
  /** Deve bater com o `scheme` do app.json e com `app.auth.client.redirect-uris` do backend. */
  redirectScheme: 'maridodealuguel',
  redirectPath: 'auth/callback',
} as const;

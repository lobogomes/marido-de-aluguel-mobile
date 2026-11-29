-- Aparelhos que recebem push (token do Expo Push Service: "ExponentPushToken[...]").
-- Um token pertence a um usuário por vez: se outra conta entrar no mesmo aparelho, o token muda de dono.
CREATE TABLE device_tokens (
    token VARCHAR(255) PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    platform VARCHAR(10) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_device_tokens_user ON device_tokens(user_id);

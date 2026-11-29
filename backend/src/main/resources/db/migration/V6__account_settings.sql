-- Preferências de notificação e exclusão de conta (LGPD / exigência das lojas).
ALTER TABLE users
    ADD COLUMN notify_push BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN notify_email BOOLEAN NOT NULL DEFAULT TRUE,
    -- Conta excluída: dados pessoais anonimizados, histórico de agendamentos e pagamentos mantido.
    ADD COLUMN deleted_at TIMESTAMP;

-- Endereços salvos do cliente, para não digitar a cada agendamento.
CREATE TABLE user_addresses (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label VARCHAR(50) NOT NULL,
    street VARCHAR(255) NOT NULL,
    complement VARCHAR(100),
    district VARCHAR(100),
    city VARCHAR(100) NOT NULL,
    state CHAR(2) NOT NULL,
    zip_code VARCHAR(9),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_addresses_user ON user_addresses(user_id);

-- Conta Mercado Pago conectada pelo prestador (OAuth do marketplace).
-- Os pagamentos são criados com o token do prestador e a comissão da plataforma
-- vai em application_fee (Pix) / marketplace_fee (Checkout Pro): é assim que o MP faz o split.
-- Tokens ficam cifrados (AES-GCM, chave em MP_TOKEN_ENCRYPTION_KEY), nunca em texto puro.
CREATE TABLE seller_accounts (
    provider_id UUID PRIMARY KEY REFERENCES providers(id) ON DELETE CASCADE,
    mp_user_id VARCHAR(50) NOT NULL,
    access_token_enc TEXT NOT NULL,
    refresh_token_enc TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    live_mode BOOLEAN NOT NULL DEFAULT FALSE,
    connected_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE payments
    ADD COLUMN mp_qr_code_base64 TEXT,
    ADD COLUMN mp_preference_id VARCHAR(255),
    ADD COLUMN checkout_url VARCHAR(1000),
    ADD COLUMN platform_fee DECIMAL(10,2),
    ADD COLUMN expires_at TIMESTAMP,
    ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT NOW();

CREATE INDEX idx_payments_mp_payment_id ON payments(mp_payment_id);

package com.maridodealuguel.payment

import org.springframework.boot.context.properties.ConfigurationProperties
import java.math.BigDecimal

/** Configuração do Mercado Pago (`app.mercadopago.*`). Segredos só por variável de ambiente. */
@ConfigurationProperties(prefix = "app.mercadopago")
data class MercadoPagoProperties(
    val apiUrl: String = "https://api.mercadopago.com",
    /** Tela de autorização do OAuth (o prestador conecta a conta dele ao marketplace). */
    val authUrl: String = "https://auth.mercadopago.com.br/authorization",
    /** Access token da aplicação (marketplace); nunca vai para o app. */
    val accessToken: String = "",
    /** `client_id` (APP_ID) e `client_secret` da aplicação, usados no OAuth dos prestadores. */
    val clientId: String = "",
    val clientSecret: String = "",
    /** Assinatura secreta do webhook (painel do Mercado Pago → Webhooks). Vazio recusa todo webhook. */
    val webhookSecret: String = "",
    val notificationUrl: String = "",
    /**
     * URL pública do backend (sem `/api`), usada no `redirect_uri` do OAuth e nas páginas de retorno
     * do Checkout Pro. Precisa estar cadastrada no painel do Mercado Pago.
     */
    val publicBaseUrl: String = "http://localhost:8080",
    /** Comissão da plataforma em % sobre o valor final (vai para o marketplace no split). */
    val marketplaceFeePercent: BigDecimal = BigDecimal("5"),
    /** Credenciais de teste: o Checkout Pro abre o `sandbox_init_point`. */
    val sandbox: Boolean = true,
    /** Chave AES-256 em Base64 para cifrar os tokens dos prestadores. Dev/test gera uma efêmera. */
    val tokenEncryptionKey: String = "",
    /** Validade do QR Pix gerado. */
    val pixExpirationMinutes: Long = 30,
    /** Validade do link do Checkout Pro. */
    val checkoutExpirationHours: Long = 24
) {
    /** O OAuth dos prestadores só funciona com APP_ID e segredo configurados. */
    val oauthConfigured: Boolean get() = clientId.isNotBlank() && clientSecret.isNotBlank()

    val oauthRedirectUri: String get() = "${publicBaseUrl.trimEnd('/')}/api/public/mercadopago/oauth/callback"

    val checkoutReturnUrl: String get() = "${publicBaseUrl.trimEnd('/')}/api/public/mercadopago/return"
}

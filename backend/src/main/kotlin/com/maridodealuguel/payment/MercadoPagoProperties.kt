package com.maridodealuguel.payment

import org.springframework.boot.context.properties.ConfigurationProperties

/** Configuração do Mercado Pago (`app.mercadopago.*`). Segredos só por variável de ambiente. */
@ConfigurationProperties(prefix = "app.mercadopago")
data class MercadoPagoProperties(
    val apiUrl: String = "https://api.mercadopago.com",
    /** Access token da aplicação; nunca vai para o app. */
    val accessToken: String = "",
    /** Assinatura secreta do webhook (painel do Mercado Pago → Webhooks). Vazio recusa todo webhook. */
    val webhookSecret: String = "",
    val notificationUrl: String = ""
)

package com.maridodealuguel.payment

import java.math.BigDecimal
import java.time.OffsetDateTime

/** Situação de um pagamento segundo o provedor (fonte da verdade, nunca o corpo do webhook). */
data class GatewayPayment(
    val status: PaymentStatus,
    val amount: BigDecimal?,
    /** Id do nosso `Payment`, enviado na criação; confere que a notificação é deste pagamento. */
    val externalReference: String? = null
)

/** Dados comuns para cobrar um agendamento em nome do prestador. */
data class ChargeRequest(
    /** Id do nosso `Payment` (vai como `external_reference`). */
    val reference: String,
    val description: String,
    val amount: BigDecimal,
    /** Comissão da plataforma: o MP desconta do prestador e repassa ao marketplace. */
    val platformFee: BigDecimal,
    val payerEmail: String,
    val notificationUrl: String,
    val expiresAt: OffsetDateTime
)

data class PixCharge(
    val externalId: String,
    val status: PaymentStatus,
    /** Pix copia e cola. */
    val qrCode: String?,
    /** Imagem PNG do QR em Base64. */
    val qrCodeBase64: String?
)

data class CheckoutCharge(
    val preferenceId: String,
    /** Link do Checkout Pro (`init_point` ou `sandbox_init_point`). */
    val checkoutUrl: String
)

/**
 * Cobranças no provedor. Todas as operações usam o access token do **prestador**
 * ([sellerAccessToken]): é isso que faz o dinheiro cair na conta dele (split).
 * Hoje a única implementação é [MercadoPagoGateway].
 */
interface PaymentGateway {
    /** Devolve `null` quando o pagamento não existe no provedor. */
    fun fetchPayment(externalId: String, sellerAccessToken: String): GatewayPayment?

    fun createPix(request: ChargeRequest, sellerAccessToken: String): PixCharge

    /** Cartão (e as demais formas do Mercado Pago) pela página do Checkout Pro. */
    fun createCheckout(request: ChargeRequest, sellerAccessToken: String): CheckoutCharge

    /** Cancela um Pix ainda não pago. Devolve o status depois da tentativa (pode já estar aprovado). */
    fun cancelPayment(externalId: String, sellerAccessToken: String): PaymentStatus?
}

/** Tokens de um vendedor (prestador) obtidos no OAuth do marketplace. */
data class SellerTokens(
    val accessToken: String,
    val refreshToken: String,
    val userId: String,
    val expiresInSeconds: Long,
    val liveMode: Boolean
)

/** OAuth do marketplace: o prestador autoriza a plataforma a cobrar em nome dele. */
interface SellerOAuthGateway {
    fun exchangeCode(code: String, redirectUri: String): SellerTokens
    fun refresh(refreshToken: String): SellerTokens
}

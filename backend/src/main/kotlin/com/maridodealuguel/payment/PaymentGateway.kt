package com.maridodealuguel.payment

import java.math.BigDecimal

/** Situação de um pagamento segundo o provedor (fonte da verdade, nunca o corpo do webhook). */
data class GatewayPayment(
    val status: PaymentStatus,
    val amount: BigDecimal?
)

/** Abstração do provedor de pagamento; hoje a única implementação é [MercadoPagoGateway]. */
interface PaymentGateway {
    /** Devolve `null` quando o pagamento não existe no provedor. */
    fun fetchPayment(externalId: String): GatewayPayment?
}

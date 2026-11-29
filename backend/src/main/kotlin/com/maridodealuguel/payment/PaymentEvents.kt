package com.maridodealuguel.payment

import java.util.UUID

/** Publicado quando o webhook do Mercado Pago aprova um pagamento. */
data class PaymentApprovedEvent(val paymentId: UUID)

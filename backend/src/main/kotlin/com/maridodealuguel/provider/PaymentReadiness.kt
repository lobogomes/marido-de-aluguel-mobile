package com.maridodealuguel.provider

import java.util.UUID

/**
 * Se o prestador já pode receber pagamentos (conta Mercado Pago conectada).
 * Fica no pacote `provider` e é implementada em `payment`, para a busca não depender do pagamento.
 */
interface PaymentReadiness {
    fun isReady(providerId: UUID): Boolean
}

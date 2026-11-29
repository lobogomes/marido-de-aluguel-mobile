package com.maridodealuguel.payment

import com.maridodealuguel.provider.PaymentReadiness
import org.springframework.stereotype.Component
import java.util.UUID

/** Prestador sem conta Mercado Pago conectada não aparece na busca nem recebe agendamentos. */
@Component
class SellerAccountReadiness(private val repository: SellerAccountRepository) : PaymentReadiness {
    override fun isReady(providerId: UUID): Boolean = repository.existsById(providerId)
}

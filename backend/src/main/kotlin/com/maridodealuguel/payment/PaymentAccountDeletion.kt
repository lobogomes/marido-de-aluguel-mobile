package com.maridodealuguel.payment

import com.maridodealuguel.provider.ProviderRepository
import com.maridodealuguel.user.AccountDeletedEvent
import com.maridodealuguel.user.AccountDeletionCheck
import org.springframework.context.event.EventListener
import org.springframework.stereotype.Component
import java.util.UUID

/** Não exclui a conta do cliente com serviço concluído sem pagar (o prestador ficaria sem receber). */
@Component
class PaymentAccountDeletionCheck(private val payments: PaymentRepository) : AccountDeletionCheck {
    override fun blockingReason(userId: UUID): String? =
        if (payments.hasUnpaidCompletedBookings(userId)) {
            "Há serviços concluídos aguardando pagamento. Pague antes de excluir a conta."
        } else null
}

/** Conta excluída: apaga os tokens do Mercado Pago do prestador (ninguém mais cobra em nome dele). */
@Component
class SellerAccountCleanup(
    private val providers: ProviderRepository,
    private val sellerAccounts: SellerAccountRepository
) {
    @EventListener
    fun onAccountDeleted(event: AccountDeletedEvent) {
        providers.findByUserId(event.userId)?.let { provider ->
            sellerAccounts.findById(provider.id).ifPresent { sellerAccounts.delete(it) }
        }
    }
}

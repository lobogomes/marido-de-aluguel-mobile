package com.maridodealuguel.booking

import com.maridodealuguel.user.AccountDeletionCheck
import org.springframework.stereotype.Component
import java.util.UUID

/** Não exclui a conta com agendamento em aberto, de nenhum dos lados. */
@Component
class BookingAccountDeletionCheck(private val bookings: BookingRepository) : AccountDeletionCheck {

    override fun blockingReason(userId: UUID): String? {
        val open = listOf(BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS)
        val hasOpen = bookings.existsByClientIdAndStatusIn(userId, open) ||
            bookings.existsByProviderUserIdAndStatusIn(userId, open)
        return if (hasOpen) "Você tem agendamentos em aberto. Conclua ou cancele antes de excluir a conta." else null
    }
}

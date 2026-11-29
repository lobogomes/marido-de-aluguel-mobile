package com.maridodealuguel.auth

import com.maridodealuguel.user.AccountDeletedEvent
import org.springframework.context.event.EventListener
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Component

/**
 * Conta excluída: derruba todas as sessões OAuth (os refresh tokens deixam de valer na hora).
 * O usuário das sessões é o e-mail (ver [AppUserDetailsService]), por isso o evento traz o e-mail original.
 */
@Component
class SessionAccountCleanup(private val jdbc: JdbcTemplate) {
    @EventListener
    fun onAccountDeleted(event: AccountDeletedEvent) {
        jdbc.update("DELETE FROM oauth2_authorization WHERE principal_name = ?", event.email)
    }
}

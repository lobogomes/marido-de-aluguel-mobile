package com.maridodealuguel.provider

import com.maridodealuguel.user.AccountDeletedEvent
import org.springframework.context.event.EventListener
import org.springframework.stereotype.Component

/** Conta excluída: o perfil sai da busca e perde os dados pessoais (avaliações e histórico ficam). */
@Component
class ProviderAccountCleanup(private val providers: ProviderRepository) {
    @EventListener
    fun onAccountDeleted(event: AccountDeletedEvent) {
        providers.findByUserId(event.userId)?.let {
            it.available = false
            it.bio = null
            it.responseTime = null
            it.latitude = null
            it.longitude = null
            providers.save(it)
        }
    }
}

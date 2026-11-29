package com.maridodealuguel.notification

import com.maridodealuguel.user.AccountDeletedEvent
import org.springframework.context.event.EventListener
import org.springframework.stereotype.Component

/** Conta excluída: nenhum aparelho recebe mais push dela. */
@Component
class DeviceAccountCleanup(private val devices: DeviceTokenRepository) {
    @EventListener
    fun onAccountDeleted(event: AccountDeletedEvent) {
        devices.deleteAll(devices.findByUserId(event.userId))
    }
}

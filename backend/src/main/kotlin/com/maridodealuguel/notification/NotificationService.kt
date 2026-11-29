package com.maridodealuguel.notification

import com.maridodealuguel.user.User
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service

/**
 * Entrega uma [Notification] a um usuário: push em todos os aparelhos dele e, se houver, e-mail.
 * Falha de envio só vai para o log: notificação nunca derruba a operação que a gerou.
 */
@Service
class NotificationService(
    private val devices: DeviceService,
    private val pushGateway: PushGateway,
    private val emailSender: EmailSender,
    private val properties: NotificationProperties
) {

    private val logger = LoggerFactory.getLogger(NotificationService::class.java)

    /** Respeita as preferências da pessoa (`notifyPush` / `notifyEmail`). */
    fun notify(user: User, notification: Notification) {
        if (user.deletedAt != null) return
        if (user.notifyPush) sendPush(user, notification.push)
        if (user.notifyEmail) notification.email?.let { sendEmail(user, it) }
    }

    private fun sendPush(user: User, message: PushMessage) {
        if (!properties.push.enabled) return
        val tokens = devices.tokensOf(user.id)
        if (tokens.isEmpty()) return
        try {
            devices.removeInvalid(pushGateway.send(tokens, message))
        } catch (e: Exception) {
            logger.warn("Falha ao enviar push para o usuário {}: {}", user.id, e.message)
        }
    }

    private fun sendEmail(user: User, email: EmailMessage) {
        try {
            emailSender.send(user.email, user.name, email)
        } catch (e: Exception) {
            logger.warn("Falha ao enviar e-mail para o usuário {}: {}", user.id, e.message)
        }
    }
}

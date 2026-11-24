package com.maridodealuguel.notification

import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service
import java.util.UUID

@Service
class NotificationService {

    private val logger = LoggerFactory.getLogger(NotificationService::class.java)

    /**
     * Send a push notification to a specific user.
     * TODO: Integrate with Firebase Cloud Messaging (FCM) or similar service.
     */
    fun sendPushNotification(userId: UUID, title: String, body: String, data: Map<String, String>? = null) {
        logger.info("Push notification to user $userId: [$title] $body")
        // TODO: Implement FCM integration
    }

    /**
     * Send an email notification.
     * TODO: Integrate with Spring Mail or a transactional email service.
     */
    fun sendEmailNotification(to: String, subject: String, body: String) {
        logger.info("Email notification to $to: [$subject] $body")
        // TODO: Implement email sending via Spring Mail
    }

    /**
     * Notify provider of a new booking request.
     */
    fun notifyNewBooking(providerUserId: UUID, bookingId: UUID, serviceName: String) {
        sendPushNotification(
            userId = providerUserId,
            title = "Novo pedido de servico",
            body = "Voce recebeu um novo pedido: $serviceName",
            data = mapOf("bookingId" to bookingId.toString(), "type" to "NEW_BOOKING")
        )
    }

    /**
     * Notify client that the booking status has changed.
     */
    fun notifyBookingStatusChange(clientUserId: UUID, bookingId: UUID, status: String) {
        sendPushNotification(
            userId = clientUserId,
            title = "Atualizacao do servico",
            body = "O status do seu servico foi atualizado para: $status",
            data = mapOf("bookingId" to bookingId.toString(), "type" to "BOOKING_STATUS")
        )
    }

    /**
     * Notify provider of a new review.
     */
    fun notifyNewReview(providerUserId: UUID, rating: Int) {
        sendPushNotification(
            userId = providerUserId,
            title = "Nova avaliacao",
            body = "Voce recebeu uma avaliacao de $rating estrelas!",
            data = mapOf("type" to "NEW_REVIEW")
        )
    }

    /**
     * Notify client that payment was confirmed.
     */
    fun notifyPaymentConfirmed(clientUserId: UUID, bookingId: UUID) {
        sendPushNotification(
            userId = clientUserId,
            title = "Pagamento confirmado",
            body = "Seu pagamento foi confirmado com sucesso!",
            data = mapOf("bookingId" to bookingId.toString(), "type" to "PAYMENT_CONFIRMED")
        )
    }
}

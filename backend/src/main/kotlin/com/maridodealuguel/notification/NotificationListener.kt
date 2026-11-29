package com.maridodealuguel.notification

import com.maridodealuguel.booking.Booking
import com.maridodealuguel.booking.BookingCreatedEvent
import com.maridodealuguel.booking.BookingRepository
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.booking.BookingStatusChangedEvent
import com.maridodealuguel.payment.PaymentApprovedEvent
import com.maridodealuguel.payment.PaymentRepository
import com.maridodealuguel.provider.PaymentReadiness
import com.maridodealuguel.provider.ProviderProfileCreatedEvent
import com.maridodealuguel.provider.ProviderRepository
import com.maridodealuguel.review.ReviewCreatedEvent
import com.maridodealuguel.review.ReviewRepository
import org.springframework.scheduling.annotation.Async
import org.springframework.stereotype.Component
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.event.TransactionalEventListener

/**
 * Transforma eventos de domínio em notificações. Roda **depois do commit** (só avisa o que
 * de fato foi gravado) e em outra thread (a resposta da API não espera push nem e-mail).
 * Cada método abre a própria transação para carregar os dados atualizados.
 */
@Component
class NotificationListener(
    private val bookings: BookingRepository,
    private val payments: PaymentRepository,
    private val reviews: ReviewRepository,
    private val providers: ProviderRepository,
    private val paymentReadiness: PaymentReadiness,
    private val notifications: NotificationService
) {

    @Async
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    fun onBookingCreated(event: BookingCreatedEvent) {
        val booking = bookings.findById(event.bookingId).orElse(null) ?: return
        notifications.notify(booking.provider.user, NotificationMessages.newBooking(booking.info()))
    }

    @Async
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    fun onStatusChanged(event: BookingStatusChangedEvent) {
        val booking = bookings.findById(event.bookingId).orElse(null) ?: return
        if (event.to == BookingStatus.CANCELLED && !event.byProvider) {
            notifications.notify(booking.provider.user, NotificationMessages.cancelledByClient(booking.info()))
            return
        }
        NotificationMessages.statusForClient(booking.info(), event.to.name)
            ?.let { notifications.notify(booking.client, it) }
    }

    @Async
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    fun onPaymentApproved(event: PaymentApprovedEvent) {
        val payment = payments.findById(event.paymentId).orElse(null) ?: return
        val booking = payment.booking
        notifications.notify(booking.client, NotificationMessages.paymentConfirmedForClient(booking.info(), payment.amount))
        notifications.notify(
            booking.provider.user,
            NotificationMessages.paymentReceivedForProvider(booking.info(), payment.amount, payment.platformFee)
        )
    }

    @Async
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    fun onReviewCreated(event: ReviewCreatedEvent) {
        val review = reviews.findById(event.reviewId).orElse(null) ?: return
        notifications.notify(
            review.provider.user,
            NotificationMessages.newReview(review.booking.service, review.client.name, review.rating, review.comment)
        )
    }

    /** Perfil criado sem Mercado Pago: o prestador não aparece na busca até conectar. */
    @Async
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    fun onProviderProfileCreated(event: ProviderProfileCreatedEvent) {
        val provider = providers.findById(event.providerId).orElse(null) ?: return
        if (paymentReadiness.isReady(provider.id)) return
        notifications.notify(provider.user, NotificationMessages.connectMercadoPago())
    }

    private fun Booking.info() = NotificationMessages.BookingInfo(
        bookingId = id.toString(),
        service = service,
        clientName = client.name,
        providerName = provider.user.name,
        date = scheduledDate,
        time = scheduledTime,
        finalPrice = finalPrice
    )
}

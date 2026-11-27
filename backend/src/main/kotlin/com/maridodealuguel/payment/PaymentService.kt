package com.maridodealuguel.payment

import com.maridodealuguel.booking.BookingRepository
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.common.ApiException
import jakarta.validation.constraints.NotNull
import org.slf4j.LoggerFactory
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

/** O valor não vem do app: é sempre o `finalPrice` do agendamento concluído. */
data class CreatePaymentRequest(
    @field:NotNull(message = "Booking ID is required")
    val bookingId: UUID,
    @field:NotNull(message = "Payment method is required")
    val method: PaymentMethod
)

data class PaymentResponse(
    val id: String,
    val bookingId: String,
    val method: PaymentMethod,
    val status: PaymentStatus,
    val amount: Double,
    val mpPaymentId: String?,
    val mpQrCode: String?,
    val createdAt: String
)

data class WebhookPayload(
    val action: String? = null,
    val type: String? = null,
    val data: WebhookData? = null
)

data class WebhookData(
    val id: String? = null
)

/** Cabeçalhos e id que o Mercado Pago manda em cada notificação. */
data class WebhookRequest(
    val signature: String?,
    val requestId: String?,
    val dataId: String?,
    val type: String?
)

@Service
class PaymentService(
    private val paymentRepository: PaymentRepository,
    private val bookingRepository: BookingRepository,
    private val paymentGateway: PaymentGateway,
    private val signatureVerifier: WebhookSignatureVerifier
) {

    private val logger = LoggerFactory.getLogger(PaymentService::class.java)

    @Transactional
    fun createPayment(userId: UUID, request: CreatePaymentRequest): PaymentResponse {
        val booking = bookingRepository.findById(request.bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Booking not found") }

        if (booking.client.id != userId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Only the client can create a payment")
        }

        // Pagamento só depois do serviço concluído (decisão de produto: paga depois).
        if (booking.status != BookingStatus.COMPLETED) {
            throw ApiException(HttpStatus.CONFLICT, "Only completed bookings can be paid")
        }

        val amount = booking.finalPrice
            ?: throw ApiException(HttpStatus.CONFLICT, "Booking has no final price")

        if (paymentRepository.findByBookingId(request.bookingId) != null) {
            throw ApiException(HttpStatus.CONFLICT, "Payment already exists for this booking")
        }

        val payment = Payment(
            booking = booking,
            method = request.method,
            amount = amount
        )

        // TODO(T2.1): criar o pagamento no Mercado Pago (Pix: QR + copia e cola; cartão: Checkout Pro)
        // e gravar mpPaymentId; até lá o webhook não encontra este pagamento.
        if (request.method == PaymentMethod.PIX) {
            payment.mpQrCode = "placeholder-qr-code-${payment.id}"
        }

        val saved = paymentRepository.save(payment)
        return saved.toResponse()
    }

    /**
     * Notificação do Mercado Pago. Só confia no que consultar na API do MP: o corpo do webhook
     * serve apenas para saber qual pagamento mudou. Assinatura inválida → 401.
     */
    @Transactional
    fun processWebhook(request: WebhookRequest) {
        if (!signatureVerifier.isValid(request.signature, request.requestId, request.dataId)) {
            throw ApiException(HttpStatus.UNAUTHORIZED, "Invalid webhook signature")
        }

        if (request.type != null && request.type != "payment") return
        val mpPaymentId = request.dataId ?: return
        val payment = paymentRepository.findByMpPaymentId(mpPaymentId) ?: return

        val remote = paymentGateway.fetchPayment(mpPaymentId) ?: run {
            logger.warn("Pagamento {} não encontrado no Mercado Pago", mpPaymentId)
            return
        }

        if (remote.status == PaymentStatus.APPROVED &&
            (remote.amount == null || remote.amount.compareTo(payment.amount) != 0)
        ) {
            logger.error(
                "Valor divergente no pagamento {}: esperado {}, Mercado Pago {}",
                mpPaymentId, payment.amount, remote.amount
            )
            return
        }

        // O agendamento já está COMPLETED; aprovar o pagamento não muda o status dele.
        payment.status = remote.status
        paymentRepository.save(payment)
    }

    fun getPaymentByBookingId(bookingId: UUID, userId: UUID): PaymentResponse {
        val payment = paymentRepository.findByBookingId(bookingId)
            ?: throw ApiException(HttpStatus.NOT_FOUND, "Payment not found")

        val booking = payment.booking
        if (booking.client.id != userId && booking.provider.user.id != userId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Access denied")
        }

        return payment.toResponse()
    }

    private fun Payment.toResponse() = PaymentResponse(
        id = id.toString(),
        bookingId = booking.id.toString(),
        method = method,
        status = status,
        amount = amount.toDouble(),
        mpPaymentId = mpPaymentId,
        mpQrCode = mpQrCode,
        createdAt = createdAt.toString()
    )
}

package com.maridodealuguel.payment

import com.maridodealuguel.booking.BookingRepository
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.common.ApiException
import jakarta.validation.constraints.NotNull
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.math.BigDecimal
import java.util.UUID

data class CreatePaymentRequest(
    @field:NotNull(message = "Booking ID is required")
    val bookingId: UUID,
    val method: PaymentMethod,
    val amount: BigDecimal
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
    val action: String?,
    val data: WebhookData?
)

data class WebhookData(
    val id: String?
)

@Service
class PaymentService(
    private val paymentRepository: PaymentRepository,
    private val bookingRepository: BookingRepository
) {

    @Transactional
    fun createPayment(userId: UUID, request: CreatePaymentRequest): PaymentResponse {
        val booking = bookingRepository.findById(request.bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Booking not found") }

        if (booking.client.id != userId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Only the client can create a payment")
        }

        if (paymentRepository.findByBookingId(request.bookingId) != null) {
            throw ApiException(HttpStatus.CONFLICT, "Payment already exists for this booking")
        }

        val payment = Payment(
            booking = booking,
            method = request.method,
            amount = request.amount
        )

        // TODO: Integrate with Mercado Pago API to create actual payment
        // For PIX, generate QR code via MP API
        if (request.method == PaymentMethod.PIX) {
            payment.mpQrCode = "placeholder-qr-code-${payment.id}"
        }

        val saved = paymentRepository.save(payment)
        return saved.toResponse()
    }

    @Transactional
    fun processWebhook(payload: WebhookPayload) {
        val paymentId = payload.data?.id ?: return

        val payment = paymentRepository.findByMpPaymentId(paymentId) ?: return

        // TODO: Verify payment status with Mercado Pago API
        // For now, mark as approved
        payment.status = PaymentStatus.APPROVED

        val booking = payment.booking
        booking.status = BookingStatus.CONFIRMED

        paymentRepository.save(payment)
        bookingRepository.save(booking)
    }

    fun getPaymentByBookingId(bookingId: UUID): PaymentResponse {
        val payment = paymentRepository.findByBookingId(bookingId)
            ?: throw ApiException(HttpStatus.NOT_FOUND, "Payment not found")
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

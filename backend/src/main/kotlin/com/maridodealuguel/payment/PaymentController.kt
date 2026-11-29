package com.maridodealuguel.payment

import com.maridodealuguel.auth.Access
import com.maridodealuguel.common.userId
import org.springframework.security.access.prepost.PreAuthorize
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api/payments")
class PaymentController(
    private val paymentService: PaymentService
) {

    @PreAuthorize("${Access.CLIENT} and ${Access.PAYMENT_WRITE}")
    @PostMapping
    fun createPayment(
        authentication: Authentication,
        @Valid @RequestBody request: CreatePaymentRequest
    ): ResponseEntity<PaymentResponse> {
        val userId = authentication.userId()
        val payment = paymentService.createPayment(userId, request)
        return ResponseEntity.status(HttpStatus.CREATED).body(payment)
    }

    /** Público, mas protegido pela assinatura `x-signature` (ver [WebhookSignatureVerifier]). */
    @PostMapping("/webhook")
    fun handleWebhook(
        @RequestHeader("x-signature", required = false) signature: String?,
        @RequestHeader("x-request-id", required = false) requestId: String?,
        @RequestParam("data.id", required = false) dataIdParam: String?,
        @RequestParam("type", required = false) typeParam: String?,
        @RequestParam("ref", required = false) reference: String?,
        @RequestBody(required = false) payload: WebhookPayload?
    ): ResponseEntity<Void> {
        paymentService.processWebhook(
            WebhookRequest(
                signature = signature,
                requestId = requestId,
                // A assinatura do MP é calculada sobre o data.id da query string.
                dataId = dataIdParam ?: payload?.data?.id,
                type = typeParam ?: payload?.type,
                reference = reference
            )
        )
        return ResponseEntity.ok().build()
    }

    @PreAuthorize(Access.BOOKING_READ)
    @GetMapping("/booking/{bookingId}")
    fun getPaymentByBooking(
        authentication: Authentication,
        @PathVariable bookingId: UUID
    ): ResponseEntity<PaymentResponse> {
        val payment = paymentService.getPaymentByBookingId(bookingId, authentication.userId())
        return ResponseEntity.ok(payment)
    }
}

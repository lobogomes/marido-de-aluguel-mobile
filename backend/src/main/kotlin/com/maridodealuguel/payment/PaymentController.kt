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

    @PostMapping("/webhook")
    fun handleWebhook(@RequestBody payload: WebhookPayload): ResponseEntity<Void> {
        paymentService.processWebhook(payload)
        return ResponseEntity.ok().build()
    }

    @PreAuthorize(Access.BOOKING_READ)
    @GetMapping("/booking/{bookingId}")
    fun getPaymentByBooking(@PathVariable bookingId: UUID): ResponseEntity<PaymentResponse> {
        val payment = paymentService.getPaymentByBookingId(bookingId)
        return ResponseEntity.ok(payment)
    }
}

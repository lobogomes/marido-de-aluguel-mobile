package com.maridodealuguel.payment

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

    @PostMapping
    fun createPayment(
        authentication: Authentication,
        @Valid @RequestBody request: CreatePaymentRequest
    ): ResponseEntity<PaymentResponse> {
        val userId = UUID.fromString(authentication.principal as String)
        val payment = paymentService.createPayment(userId, request)
        return ResponseEntity.status(HttpStatus.CREATED).body(payment)
    }

    @PostMapping("/webhook")
    fun handleWebhook(@RequestBody payload: WebhookPayload): ResponseEntity<Void> {
        paymentService.processWebhook(payload)
        return ResponseEntity.ok().build()
    }

    @GetMapping("/booking/{bookingId}")
    fun getPaymentByBooking(@PathVariable bookingId: UUID): ResponseEntity<PaymentResponse> {
        val payment = paymentService.getPaymentByBookingId(bookingId)
        return ResponseEntity.ok(payment)
    }
}

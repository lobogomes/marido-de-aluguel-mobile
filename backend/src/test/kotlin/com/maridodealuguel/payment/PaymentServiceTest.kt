package com.maridodealuguel.payment

import com.maridodealuguel.booking.BookingRepository
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.testing.Fixtures
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.http.HttpStatus
import java.math.BigDecimal
import java.util.Optional
import java.util.UUID

class PaymentServiceTest {

    private val paymentRepository = mockk<PaymentRepository>()
    private val bookingRepository = mockk<BookingRepository>()
    private val gateway = mockk<PaymentGateway>()
    private val verifier = mockk<WebhookSignatureVerifier>()
    private val service = PaymentService(paymentRepository, bookingRepository, gateway, verifier)

    private val validWebhook = WebhookRequest(signature = "ok", requestId = "r", dataId = "123456", type = "payment")

    init {
        every { paymentRepository.save(any()) } answers { firstArg() }
        every { verifier.isValid("ok", any(), any()) } returns true
        every { verifier.isValid(neq("ok"), any(), any()) } returns false
    }

    // --- createPayment ---

    @Test
    fun `valor do pagamento e o preco final do agendamento`() {
        val booking = Fixtures.booking(status = BookingStatus.COMPLETED, finalPrice = BigDecimal("150.00"))
        every { bookingRepository.findById(booking.id) } returns Optional.of(booking)
        every { paymentRepository.findByBookingId(booking.id) } returns null

        val result = service.createPayment(booking.client.id, CreatePaymentRequest(booking.id, PaymentMethod.PIX))

        assertEquals(150.0, result.amount)
    }

    @Test
    fun `agendamento nao concluido nao pode ser pago (409)`() {
        val booking = Fixtures.booking(status = BookingStatus.CONFIRMED)
        every { bookingRepository.findById(booking.id) } returns Optional.of(booking)

        val ex = assertThrows<ApiException> {
            service.createPayment(booking.client.id, CreatePaymentRequest(booking.id, PaymentMethod.PIX))
        }

        assertEquals(HttpStatus.CONFLICT, ex.status)
    }

    @Test
    fun `so o cliente do agendamento paga (403)`() {
        val booking = Fixtures.booking(status = BookingStatus.COMPLETED, finalPrice = BigDecimal.TEN)
        every { bookingRepository.findById(booking.id) } returns Optional.of(booking)

        val ex = assertThrows<ApiException> {
            service.createPayment(UUID.randomUUID(), CreatePaymentRequest(booking.id, PaymentMethod.PIX))
        }

        assertEquals(HttpStatus.FORBIDDEN, ex.status)
    }

    // --- webhook ---

    @Test
    fun `assinatura invalida responde 401 e nao consulta nada`() {
        val ex = assertThrows<ApiException> { service.processWebhook(validWebhook.copy(signature = "ruim")) }

        assertEquals(HttpStatus.UNAUTHORIZED, ex.status)
        verify(exactly = 0) { paymentRepository.findByMpPaymentId(any()) }
        verify(exactly = 0) { gateway.fetchPayment(any()) }
    }

    @Test
    fun `aprova com o status consultado no Mercado Pago e nao mexe no agendamento`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByMpPaymentId("123456") } returns payment
        every { gateway.fetchPayment("123456") } returns GatewayPayment(PaymentStatus.APPROVED, BigDecimal("150.0"))

        service.processWebhook(validWebhook)

        assertEquals(PaymentStatus.APPROVED, payment.status)
        assertEquals(BookingStatus.COMPLETED, payment.booking.status)
    }

    @Test
    fun `status pendente no Mercado Pago nao aprova`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByMpPaymentId("123456") } returns payment
        every { gateway.fetchPayment("123456") } returns GatewayPayment(PaymentStatus.PENDING, BigDecimal("150.00"))

        service.processWebhook(validWebhook)

        assertEquals(PaymentStatus.PENDING, payment.status)
    }

    @Test
    fun `valor divergente no Mercado Pago nao aprova`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByMpPaymentId("123456") } returns payment
        every { gateway.fetchPayment("123456") } returns GatewayPayment(PaymentStatus.APPROVED, BigDecimal("1.00"))

        service.processWebhook(validWebhook)

        assertEquals(PaymentStatus.PENDING, payment.status)
        verify(exactly = 0) { paymentRepository.save(any()) }
    }

    @Test
    fun `notificacao que nao e de pagamento e ignorada`() {
        service.processWebhook(validWebhook.copy(type = "merchant_order"))

        verify(exactly = 0) { paymentRepository.findByMpPaymentId(any()) }
    }

    // --- consulta ---

    @Test
    fun `quem nao participa do agendamento nao ve o pagamento (403)`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByBookingId(payment.booking.id) } returns payment

        val ex = assertThrows<ApiException> { service.getPaymentByBookingId(payment.booking.id, UUID.randomUUID()) }

        assertEquals(HttpStatus.FORBIDDEN, ex.status)
    }

    @Test
    fun `prestador do agendamento ve o pagamento`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByBookingId(payment.booking.id) } returns payment

        val result = service.getPaymentByBookingId(payment.booking.id, payment.booking.provider.user.id)

        assertEquals(payment.id.toString(), result.id)
    }
}

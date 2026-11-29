package com.maridodealuguel.payment

import com.maridodealuguel.booking.Booking
import com.maridodealuguel.booking.BookingRepository
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.testing.Fixtures
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.context.ApplicationEventPublisher
import org.springframework.http.HttpStatus
import java.math.BigDecimal
import java.time.Clock
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.util.Optional
import java.util.UUID

class PaymentServiceTest {

    private val paymentRepository = mockk<PaymentRepository>()
    private val bookingRepository = mockk<BookingRepository>()
    private val gateway = mockk<PaymentGateway>()
    private val verifier = mockk<WebhookSignatureVerifier>()
    private val sellerAccounts = mockk<SellerAccountService>()
    private val events = mockk<ApplicationEventPublisher>(relaxed = true)
    private val clock = Clock.fixed(Instant.parse("2026-12-01T15:00:00Z"), ZoneId.of("America/Sao_Paulo"))
    private val properties = MercadoPagoProperties(
        notificationUrl = "https://api.test/api/payments/webhook",
        marketplaceFeePercent = BigDecimal("5")
    )
    private val service = PaymentService(
        paymentRepository, bookingRepository, gateway, verifier, sellerAccounts, properties, clock, events
    )

    private val validWebhook = WebhookRequest(signature = "ok", requestId = "r", dataId = "123456", type = "payment")
    private val now: LocalDateTime = LocalDateTime.now(clock)

    init {
        every { paymentRepository.save(any()) } answers { firstArg() }
        every { verifier.isValid("ok", any(), any()) } returns true
        every { verifier.isValid(neq("ok"), any(), any()) } returns false
        every { sellerAccounts.accessTokenFor(any()) } returns "SELLER_TOKEN"
    }

    private fun completedBooking(price: String = "150.00"): Booking {
        val booking = Fixtures.booking(status = BookingStatus.COMPLETED, finalPrice = BigDecimal(price))
        every { bookingRepository.findById(booking.id) } returns Optional.of(booking)
        every { paymentRepository.findByBookingId(booking.id) } returns null
        return booking
    }

    private fun pay(booking: Booking, method: PaymentMethod = PaymentMethod.PIX) =
        service.createPayment(booking.client.id, CreatePaymentRequest(booking.id, method))

    // --- createPayment ---

    @Test
    fun `pix e criado com o token do prestador, o preco final e a comissao da plataforma`() {
        val booking = completedBooking("150.00")
        val charge = slot<ChargeRequest>()
        every { gateway.createPix(capture(charge), "SELLER_TOKEN") } returns
            PixCharge("mp-1", PaymentStatus.PENDING, "copia-e-cola", "base64png")

        val result = pay(booking)

        assertEquals(150.0, result.amount)
        assertEquals(7.5, result.platformFee)
        assertEquals("mp-1", result.mpPaymentId)
        assertEquals("copia-e-cola", result.mpQrCode)
        assertEquals("base64png", result.mpQrCodeBase64)
        assertEquals(BigDecimal("7.50"), charge.captured.platformFee)
        assertEquals(booking.client.email, charge.captured.payerEmail)
        assertEquals(result.id, charge.captured.reference)
        assertEquals("https://api.test/api/payments/webhook?ref=${result.id}", charge.captured.notificationUrl)
        verify { sellerAccounts.accessTokenFor(booking.provider.id) }
    }

    @Test
    fun `cartao abre o Checkout Pro`() {
        val booking = completedBooking()
        every { gateway.createCheckout(any(), "SELLER_TOKEN") } returns CheckoutCharge("pref-1", "https://mp/checkout")

        val result = pay(booking, PaymentMethod.CREDIT_CARD)

        assertEquals("https://mp/checkout", result.checkoutUrl)
        assertNull(result.mpPaymentId)
        assertEquals(PaymentStatus.PENDING, result.status)
    }

    @Test
    fun `prestador sem conta conectada nao recebe (409)`() {
        val booking = completedBooking()
        every { sellerAccounts.accessTokenFor(booking.provider.id) } returns null

        val ex = assertThrows<ApiException> { pay(booking) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
        verify(exactly = 0) { gateway.createPix(any(), any()) }
    }

    @Test
    fun `boleto nao e aceito (400)`() {
        val booking = completedBooking()

        val ex = assertThrows<ApiException> { pay(booking, PaymentMethod.BOLETO) }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
    }

    @Test
    fun `agendamento nao concluido nao pode ser pago (409)`() {
        val booking = Fixtures.booking(status = BookingStatus.CONFIRMED)
        every { bookingRepository.findById(booking.id) } returns Optional.of(booking)

        val ex = assertThrows<ApiException> { pay(booking) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
    }

    @Test
    fun `so o cliente do agendamento paga (403)`() {
        val booking = completedBooking()

        val ex = assertThrows<ApiException> {
            service.createPayment(UUID.randomUUID(), CreatePaymentRequest(booking.id, PaymentMethod.PIX))
        }

        assertEquals(HttpStatus.FORBIDDEN, ex.status)
    }

    @Test
    fun `ja pago nao gera outra cobranca (409)`() {
        val booking = completedBooking()
        val payment = Fixtures.payment(booking = booking).apply { status = PaymentStatus.APPROVED }
        every { paymentRepository.findByBookingId(booking.id) } returns payment

        val ex = assertThrows<ApiException> { pay(booking) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
    }

    @Test
    fun `pix pendente e valido e devolvido de novo, sem nova cobranca`() {
        val booking = completedBooking()
        val payment = Fixtures.payment(booking = booking).apply { expiresAt = now.plusMinutes(10) }
        every { paymentRepository.findByBookingId(booking.id) } returns payment

        val result = pay(booking)

        assertEquals(payment.id.toString(), result.id)
        verify(exactly = 0) { gateway.createPix(any(), any()) }
    }

    @Test
    fun `trocar para cartao cancela o pix pendente e reaproveita o registro`() {
        val booking = completedBooking()
        val payment = Fixtures.payment(booking = booking, mpPaymentId = "pix-old").apply { expiresAt = now.plusMinutes(10) }
        every { paymentRepository.findByBookingId(booking.id) } returns payment
        every { gateway.cancelPayment("pix-old", "SELLER_TOKEN") } returns PaymentStatus.REJECTED
        every { gateway.createCheckout(any(), any()) } returns CheckoutCharge("pref-1", "https://mp/checkout")

        val result = pay(booking, PaymentMethod.CREDIT_CARD)

        verify { gateway.cancelPayment("pix-old", "SELLER_TOKEN") }
        assertEquals(payment.id.toString(), result.id)
        assertEquals(PaymentMethod.CREDIT_CARD, result.method)
        assertNull(result.mpQrCode)
    }

    @Test
    fun `pix vencido que ja tinha sido pago nao gera outro (409)`() {
        val booking = completedBooking()
        val payment = Fixtures.payment(booking = booking, mpPaymentId = "pix-old").apply { expiresAt = now.minusMinutes(1) }
        every { paymentRepository.findByBookingId(booking.id) } returns payment
        every { gateway.cancelPayment("pix-old", any()) } returns PaymentStatus.APPROVED

        val ex = assertThrows<ApiException> { pay(booking) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
        verify(exactly = 0) { gateway.createPix(any(), any()) }
    }

    // --- webhook ---

    @Test
    fun `assinatura invalida responde 401 e nao consulta nada`() {
        val ex = assertThrows<ApiException> { service.processWebhook(validWebhook.copy(signature = "ruim")) }

        assertEquals(HttpStatus.UNAUTHORIZED, ex.status)
        verify(exactly = 0) { paymentRepository.findByMpPaymentId(any()) }
        verify(exactly = 0) { gateway.fetchPayment(any(), any()) }
    }

    @Test
    fun `aprova com o status consultado no Mercado Pago usando o token do prestador`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByMpPaymentId("123456") } returns payment
        every { gateway.fetchPayment("123456", "SELLER_TOKEN") } returns
            GatewayPayment(PaymentStatus.APPROVED, BigDecimal("150.0"), payment.id.toString())

        service.processWebhook(validWebhook)

        assertEquals(PaymentStatus.APPROVED, payment.status)
        assertEquals(BookingStatus.COMPLETED, payment.booking.status)
    }

    @Test
    fun `checkout pro e achado pelo ref e grava o id do pagamento do MP`() {
        val payment = Fixtures.payment(mpPaymentId = null).apply { method = PaymentMethod.CREDIT_CARD }
        every { paymentRepository.findByMpPaymentId("123456") } returns null
        every { paymentRepository.findById(payment.id) } returns Optional.of(payment)
        every { gateway.fetchPayment("123456", any()) } returns
            GatewayPayment(PaymentStatus.APPROVED, BigDecimal("150.00"), payment.id.toString())

        service.processWebhook(validWebhook.copy(reference = payment.id.toString()))

        assertEquals(PaymentStatus.APPROVED, payment.status)
        assertEquals("123456", payment.mpPaymentId)
    }

    @Test
    fun `ref de outro pagamento nao aprova (external_reference diferente)`() {
        val payment = Fixtures.payment(mpPaymentId = null)
        every { paymentRepository.findByMpPaymentId("123456") } returns null
        every { paymentRepository.findById(payment.id) } returns Optional.of(payment)
        every { gateway.fetchPayment("123456", any()) } returns
            GatewayPayment(PaymentStatus.APPROVED, BigDecimal("150.00"), UUID.randomUUID().toString())

        service.processWebhook(validWebhook.copy(reference = payment.id.toString()))

        assertEquals(PaymentStatus.PENDING, payment.status)
        verify(exactly = 0) { paymentRepository.save(any()) }
    }

    @Test
    fun `aprovacao por outra cobranca fecha o pix ainda aberto`() {
        val payment = Fixtures.payment(mpPaymentId = "pix-open")
        every { paymentRepository.findByMpPaymentId("123456") } returns null
        every { paymentRepository.findById(payment.id) } returns Optional.of(payment)
        every { gateway.fetchPayment("123456", any()) } returns
            GatewayPayment(PaymentStatus.APPROVED, BigDecimal("150.00"), payment.id.toString())
        every { gateway.cancelPayment("pix-open", any()) } returns PaymentStatus.REJECTED

        service.processWebhook(validWebhook.copy(reference = payment.id.toString()))

        verify { gateway.cancelPayment("pix-open", "SELLER_TOKEN") }
        assertEquals(PaymentStatus.APPROVED, payment.status)
    }

    @Test
    fun `tentativa recusada nao desfaz pagamento ja aprovado`() {
        val payment = Fixtures.payment(mpPaymentId = "aprovado").apply { status = PaymentStatus.APPROVED }
        every { paymentRepository.findByMpPaymentId("123456") } returns null
        every { paymentRepository.findById(payment.id) } returns Optional.of(payment)
        every { gateway.fetchPayment("123456", any()) } returns
            GatewayPayment(PaymentStatus.REJECTED, BigDecimal("150.00"), payment.id.toString())

        service.processWebhook(validWebhook.copy(reference = payment.id.toString()))

        assertEquals(PaymentStatus.APPROVED, payment.status)
        assertEquals("aprovado", payment.mpPaymentId)
    }

    @Test
    fun `status pendente no Mercado Pago nao aprova`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByMpPaymentId("123456") } returns payment
        every { gateway.fetchPayment("123456", any()) } returns
            GatewayPayment(PaymentStatus.PENDING, BigDecimal("150.00"), payment.id.toString())

        service.processWebhook(validWebhook)

        assertEquals(PaymentStatus.PENDING, payment.status)
    }

    @Test
    fun `valor divergente no Mercado Pago nao aprova`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByMpPaymentId("123456") } returns payment
        every { gateway.fetchPayment("123456", any()) } returns
            GatewayPayment(PaymentStatus.APPROVED, BigDecimal("1.00"), payment.id.toString())

        service.processWebhook(validWebhook)

        assertEquals(PaymentStatus.PENDING, payment.status)
        verify(exactly = 0) { paymentRepository.save(any()) }
    }

    @Test
    fun `prestador desconectado faz o webhook ser ignorado`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByMpPaymentId("123456") } returns payment
        every { sellerAccounts.accessTokenFor(payment.booking.provider.id) } returns null

        service.processWebhook(validWebhook)

        verify(exactly = 0) { gateway.fetchPayment(any(), any()) }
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

    @Test
    fun `aprovacao publica o evento uma vez so`() {
        val payment = Fixtures.payment()
        every { paymentRepository.findByMpPaymentId("123456") } returns payment
        every { gateway.fetchPayment("123456", any()) } returns
            GatewayPayment(PaymentStatus.APPROVED, BigDecimal("150.00"), payment.id.toString())

        service.processWebhook(validWebhook)
        service.processWebhook(validWebhook) // o MP reenvia notificações

        verify(exactly = 1) { events.publishEvent(PaymentApprovedEvent(payment.id)) }
    }
}

package com.maridodealuguel.booking

import com.maridodealuguel.common.ApiException
import com.maridodealuguel.payment.PaymentRepository
import com.maridodealuguel.payment.PaymentStatus
import com.maridodealuguel.provider.PaymentReadiness
import com.maridodealuguel.provider.ProviderRepository
import com.maridodealuguel.review.ReviewRepository
import com.maridodealuguel.testing.Fixtures
import com.maridodealuguel.user.UserRepository
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.context.ApplicationEventPublisher
import org.springframework.data.domain.Page
import org.springframework.data.domain.PageImpl
import org.springframework.http.HttpStatus
import java.math.BigDecimal
import java.util.Optional
import java.util.UUID

class BookingServiceTest {

    private val bookingRepository = mockk<BookingRepository>()
    private val userRepository = mockk<UserRepository>()
    private val providerRepository = mockk<ProviderRepository>()
    private val paymentRepository = mockk<PaymentRepository>()
    private val readiness = mockk<PaymentReadiness>()
    private val reviewRepository = mockk<ReviewRepository>()
    private val events = mockk<ApplicationEventPublisher>(relaxed = true)
    private val service = BookingService(
        bookingRepository, userRepository, providerRepository, mockk(), paymentRepository, readiness, reviewRepository, events
    )

    private fun givenBooking(status: BookingStatus): Booking {
        val booking = Fixtures.booking(status = status)
        every { bookingRepository.findById(booking.id) } returns Optional.of(booking)
        every { bookingRepository.save(any()) } answers { firstArg() }
        every { paymentRepository.findByBookingId(booking.id) } returns null
        every { reviewRepository.findByBookingId(booking.id) } returns null
        return booking
    }

    private fun update(booking: Booking, userId: UUID, status: BookingStatus, finalPrice: BigDecimal? = null) =
        service.updateBookingStatus(booking.id, userId, UpdateBookingStatusRequest(status, finalPrice))

    @Test
    fun `prestador aceita pedido pendente`() {
        val booking = givenBooking(BookingStatus.PENDING)

        val result = update(booking, booking.provider.user.id, BookingStatus.CONFIRMED)

        assertEquals(BookingStatus.CONFIRMED, result.status)
    }

    @Test
    fun `cliente nao pode confirmar o proprio pedido (409)`() {
        val booking = givenBooking(BookingStatus.PENDING)

        val ex = assertThrows<ApiException> { update(booking, booking.client.id, BookingStatus.CONFIRMED) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
        verify(exactly = 0) { bookingRepository.save(any()) }
    }

    @Test
    fun `nao volta de concluido para pendente (409)`() {
        val booking = givenBooking(BookingStatus.COMPLETED)

        val ex = assertThrows<ApiException> { update(booking, booking.provider.user.id, BookingStatus.PENDING) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
    }

    @Test
    fun `quem nao participa do agendamento recebe 403`() {
        val booking = givenBooking(BookingStatus.PENDING)

        val ex = assertThrows<ApiException> { update(booking, UUID.randomUUID(), BookingStatus.CANCELLED) }

        assertEquals(HttpStatus.FORBIDDEN, ex.status)
    }

    @Test
    fun `concluir grava o preco final`() {
        val booking = givenBooking(BookingStatus.IN_PROGRESS)

        val result = update(booking, booking.provider.user.id, BookingStatus.COMPLETED, BigDecimal("180.00"))

        assertEquals(BookingStatus.COMPLETED, result.status)
        assertEquals(180.0, result.finalPrice)
    }

    @Test
    fun `concluir sem preco final responde 400`() {
        val booking = givenBooking(BookingStatus.IN_PROGRESS)

        val ex = assertThrows<ApiException> { update(booking, booking.provider.user.id, BookingStatus.COMPLETED) }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
    }

    @Test
    fun `preco final fora da conclusao responde 400`() {
        val booking = givenBooking(BookingStatus.PENDING)

        val ex = assertThrows<ApiException> {
            update(booking, booking.provider.user.id, BookingStatus.CONFIRMED, BigDecimal("10.00"))
        }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
    }

    @Test
    fun `lista do prestador busca pelo id da tabela providers, nao pelo id do usuario`() {
        val provider = Fixtures.provider()
        every { providerRepository.findByUserId(provider.user.id) } returns provider
        every { bookingRepository.findByProviderId(any(), any()) } returns Page.empty()

        service.getBookingsByProvider(provider.user.id, null, 0, 20)

        verify { bookingRepository.findByProviderId(provider.id, any()) }
    }

    @Test
    fun `lista do cliente filtra por varios status`() {
        val clientId = UUID.randomUUID()
        val active = listOf(BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS)
        every { bookingRepository.findByClientIdAndStatusIn(any(), any(), any()) } returns Page.empty()

        service.getBookingsByClient(clientId, active, 0, 20)

        verify { bookingRepository.findByClientIdAndStatusIn(clientId, active, any()) }
        verify(exactly = 0) { bookingRepository.findByClientId(any(), any()) }
    }

    @Test
    fun `lista do cliente sem status traz todos`() {
        val clientId = UUID.randomUUID()
        every { bookingRepository.findByClientId(any(), any()) } returns Page.empty()

        service.getBookingsByClient(clientId, emptyList(), 0, 20)

        verify { bookingRepository.findByClientId(clientId, any()) }
    }

    @Test
    fun `lista marca como pago so o agendamento com pagamento aprovado`() {
        val paidBooking = Fixtures.booking(status = BookingStatus.COMPLETED)
        val unpaidBooking = Fixtures.booking(status = BookingStatus.COMPLETED)
        every { bookingRepository.findByClientId(any(), any()) } returns PageImpl(listOf(paidBooking, unpaidBooking))
        every {
            paymentRepository.findByBookingIdInAndStatus(listOf(paidBooking.id, unpaidBooking.id), PaymentStatus.APPROVED)
        } returns listOf(Fixtures.payment(booking = paidBooking).apply { status = PaymentStatus.APPROVED })
        every { reviewRepository.findReviewedBookingIds(listOf(paidBooking.id, unpaidBooking.id)) } returns listOf(paidBooking.id)

        val result = service.getBookingsByClient(paidBooking.client.id, null, 0, 20)

        assertTrue(result.content.single { it.id == paidBooking.id.toString() }.paid)
        assertFalse(result.content.single { it.id == unpaidBooking.id.toString() }.paid)
        assertTrue(result.content.single { it.id == paidBooking.id.toString() }.reviewed)
        assertFalse(result.content.single { it.id == unpaidBooking.id.toString() }.reviewed)
    }

    @Test
    fun `detalhe com pagamento pendente nao esta pago`() {
        val booking = givenBooking(BookingStatus.COMPLETED)
        every { paymentRepository.findByBookingId(booking.id) } returns Fixtures.payment(booking = booking)

        val result = service.getBookingById(booking.id, booking.client.id)

        assertFalse(result.paid)
    }

    @Test
    fun `lista do prestador sem perfil responde 404`() {
        every { providerRepository.findByUserId(any()) } returns null

        val ex = assertThrows<ApiException> { service.getBookingsByProvider(UUID.randomUUID(), null, 0, 20) }

        assertEquals(HttpStatus.NOT_FOUND, ex.status)
    }

    @Test
    fun `prestador nao agenda o proprio servico (400)`() {
        val provider = Fixtures.provider()
        every { userRepository.findById(provider.user.id) } returns Optional.of(provider.user)
        every { providerRepository.findById(provider.id) } returns Optional.of(provider)

        val ex = assertThrows<ApiException> {
            service.createBooking(provider.user.id, CreateBookingRequest(providerId = provider.id, service = "x"))
        }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
    }

    @Test
    fun `prestador sem conta Mercado Pago conectada nao recebe agendamento (409)`() {
        val client = Fixtures.user()
        val provider = Fixtures.provider()
        every { userRepository.findById(client.id) } returns Optional.of(client)
        every { providerRepository.findById(provider.id) } returns Optional.of(provider)
        every { readiness.isReady(provider.id) } returns false

        val ex = assertThrows<ApiException> {
            service.createBooking(client.id, CreateBookingRequest(providerId = provider.id, service = "Trocar chuveiro"))
        }

        assertEquals(HttpStatus.CONFLICT, ex.status)
        verify(exactly = 0) { bookingRepository.save(any()) }
    }

    @Test
    fun `prestador pronto recebe o agendamento`() {
        val client = Fixtures.user()
        val provider = Fixtures.provider()
        every { userRepository.findById(client.id) } returns Optional.of(client)
        every { providerRepository.findById(provider.id) } returns Optional.of(provider)
        every { readiness.isReady(provider.id) } returns true
        every { bookingRepository.save(any()) } answers { firstArg() }

        val result = service.createBooking(client.id, CreateBookingRequest(providerId = provider.id, service = "Trocar chuveiro"))

        assertEquals(BookingStatus.PENDING, result.status)
        assertFalse(result.paid)
    }

    @Test
    fun `mudar o status publica o evento com quem mudou`() {
        val booking = givenBooking(BookingStatus.PENDING)

        update(booking, booking.provider.user.id, BookingStatus.CONFIRMED)

        verify {
            events.publishEvent(
                BookingStatusChangedEvent(booking.id, BookingStatus.PENDING, BookingStatus.CONFIRMED, byProvider = true)
            )
        }
    }

    @Test
    fun `transicao recusada nao publica evento`() {
        val booking = givenBooking(BookingStatus.PENDING)

        assertThrows<ApiException> { update(booking, booking.client.id, BookingStatus.CONFIRMED) }

        verify(exactly = 0) { events.publishEvent(any<Any>()) }
    }
}

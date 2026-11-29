package com.maridodealuguel.review

import com.maridodealuguel.booking.Booking
import com.maridodealuguel.booking.BookingRepository
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.payment.PaymentRepository
import com.maridodealuguel.payment.PaymentStatus
import com.maridodealuguel.testing.Fixtures
import com.maridodealuguel.user.UserRepository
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
import java.util.Optional
import java.util.UUID

class ReviewServiceTest {

    private val reviewRepository = mockk<ReviewRepository>()
    private val bookingRepository = mockk<BookingRepository>()
    private val userRepository = mockk<UserRepository>()
    private val paymentRepository = mockk<PaymentRepository>()
    private val events = mockk<ApplicationEventPublisher>(relaxed = true)
    private val service = ReviewService(reviewRepository, bookingRepository, userRepository, mockk(), paymentRepository, events)

    init {
        every { reviewRepository.save(any()) } answers { firstArg() }
    }

    private fun givenBooking(status: BookingStatus = BookingStatus.COMPLETED, paid: Boolean = true): Booking {
        val booking = Fixtures.booking(status = status, finalPrice = BigDecimal("150.00"))
        every { bookingRepository.findById(booking.id) } returns Optional.of(booking)
        every { userRepository.findById(booking.client.id) } returns Optional.of(booking.client)
        every { reviewRepository.findByBookingId(booking.id) } returns null
        every { paymentRepository.findByBookingId(booking.id) } returns
            Fixtures.payment(booking = booking).apply { if (paid) this.status = PaymentStatus.APPROVED }
        return booking
    }

    private fun review(booking: Booking, rating: Int = 5, comment: String? = null, by: UUID = booking.client.id) =
        service.createReview(by, CreateReviewRequest(bookingId = booking.id, rating = rating, comment = comment))

    @Test
    fun `cliente avalia servico concluido e pago`() {
        val booking = givenBooking()
        val saved = slot<Review>()
        every { reviewRepository.save(capture(saved)) } answers { firstArg() }

        val result = review(booking, rating = 4, comment = "  Muito bom  ")

        assertEquals(4, result.rating)
        assertEquals("Muito bom", saved.captured.comment)
        assertEquals(booking.provider.id, saved.captured.provider.id)
    }

    @Test
    fun `comentario em branco vira nulo`() {
        val booking = givenBooking()

        assertNull(review(booking, comment = "   ").comment)
    }

    @Test
    fun `antes de pagar nao avalia (409)`() {
        val booking = givenBooking(paid = false)

        val ex = assertThrows<ApiException> { review(booking) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
        verify(exactly = 0) { reviewRepository.save(any()) }
    }

    @Test
    fun `servico nao concluido nao avalia (400)`() {
        val booking = givenBooking(status = BookingStatus.IN_PROGRESS)

        val ex = assertThrows<ApiException> { review(booking) }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
    }

    @Test
    fun `so o cliente do agendamento avalia (403)`() {
        val booking = givenBooking()

        val ex = assertThrows<ApiException> { review(booking, by = UUID.randomUUID()) }

        assertEquals(HttpStatus.FORBIDDEN, ex.status)
    }

    @Test
    fun `nao avalia duas vezes (409)`() {
        val booking = givenBooking()
        every { reviewRepository.findByBookingId(booking.id) } returns mockk()

        val ex = assertThrows<ApiException> { review(booking) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
    }
}

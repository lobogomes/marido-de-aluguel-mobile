package com.maridodealuguel.booking

import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test
import java.util.UUID

class BookingAccountDeletionCheckTest {

    private val bookings = mockk<BookingRepository>()
    private val check = BookingAccountDeletionCheck(bookings)
    private val userId = UUID.randomUUID()

    @Test
    fun `agendamento em aberto como cliente ou prestador bloqueia`() {
        every { bookings.existsByClientIdAndStatusIn(userId, any()) } returns false
        every { bookings.existsByProviderUserIdAndStatusIn(userId, any()) } returns true

        assertNotNull(check.blockingReason(userId))
    }

    @Test
    fun `sem pendencia pode excluir`() {
        every { bookings.existsByClientIdAndStatusIn(userId, any()) } returns false
        every { bookings.existsByProviderUserIdAndStatusIn(userId, any()) } returns false

        assertNull(check.blockingReason(userId))
    }
}

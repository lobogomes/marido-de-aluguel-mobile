package com.maridodealuguel.booking

import com.maridodealuguel.booking.BookingActor.CLIENT
import com.maridodealuguel.booking.BookingActor.PROVIDER
import com.maridodealuguel.booking.BookingStatus.*
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test

class BookingStatusPolicyTest {

    /** A tabela da seção 4 de docs/REQUISITOS.md; todo o resto deve ser recusado. */
    private val expected = setOf(
        Triple(PENDING, CONFIRMED, PROVIDER),
        Triple(PENDING, CANCELLED, CLIENT),
        Triple(PENDING, CANCELLED, PROVIDER),
        Triple(CONFIRMED, IN_PROGRESS, PROVIDER),
        Triple(CONFIRMED, CANCELLED, CLIENT),
        Triple(CONFIRMED, CANCELLED, PROVIDER),
        Triple(IN_PROGRESS, COMPLETED, PROVIDER)
    )

    @Test
    fun `permite exatamente as transicoes da tabela`() {
        for (from in BookingStatus.entries) for (to in BookingStatus.entries) for (actor in BookingActor.entries) {
            assertEquals(
                Triple(from, to, actor) in expected,
                BookingStatusPolicy.isAllowed(from, to, actor),
                "$from -> $to por $actor"
            )
        }
    }
}

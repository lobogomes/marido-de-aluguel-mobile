package com.maridodealuguel.booking

import com.maridodealuguel.booking.BookingStatus.*

/** Quem está agindo sobre o agendamento. */
enum class BookingActor { CLIENT, PROVIDER }

/**
 * Transições de status permitidas e quem pode fazer cada uma (docs/REQUISITOS.md, seção 4).
 * Qualquer combinação fora da tabela é recusada.
 */
object BookingStatusPolicy {

    private val transitions: Map<Pair<BookingStatus, BookingStatus>, Set<BookingActor>> = mapOf(
        (PENDING to CONFIRMED) to setOf(BookingActor.PROVIDER),
        (PENDING to CANCELLED) to setOf(BookingActor.CLIENT, BookingActor.PROVIDER),
        (CONFIRMED to IN_PROGRESS) to setOf(BookingActor.PROVIDER),
        (CONFIRMED to CANCELLED) to setOf(BookingActor.CLIENT, BookingActor.PROVIDER),
        (IN_PROGRESS to COMPLETED) to setOf(BookingActor.PROVIDER)
    )

    fun isAllowed(from: BookingStatus, to: BookingStatus, actor: BookingActor): Boolean =
        transitions[from to to]?.contains(actor) == true
}

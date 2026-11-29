package com.maridodealuguel.booking

import java.util.UUID

/** Publicado ao criar um agendamento (o prestador é avisado depois do commit). */
data class BookingCreatedEvent(val bookingId: UUID)

/** Publicado a cada mudança de status; [byProvider] diz quem mudou. */
data class BookingStatusChangedEvent(
    val bookingId: UUID,
    val from: BookingStatus,
    val to: BookingStatus,
    val byProvider: Boolean
)

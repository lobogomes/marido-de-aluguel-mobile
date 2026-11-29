package com.maridodealuguel.review

import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface ReviewRepository : JpaRepository<Review, UUID> {

    fun findByProviderId(providerId: UUID, pageable: Pageable): Page<Review>

    fun findByBookingId(bookingId: UUID): Review?

    fun countByProviderId(providerId: UUID): Long

    /** Quais destes agendamentos já têm avaliação (uma consulta por página da lista). */
    @Query("SELECT r.booking.id FROM Review r WHERE r.booking.id IN :bookingIds")
    fun findReviewedBookingIds(@Param("bookingIds") bookingIds: Collection<UUID>): List<UUID>

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.provider.id = :providerId")
    fun findAverageRatingByProviderId(@Param("providerId") providerId: UUID): Double?
}

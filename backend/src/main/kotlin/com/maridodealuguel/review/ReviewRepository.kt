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

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.provider.id = :providerId")
    fun findAverageRatingByProviderId(@Param("providerId") providerId: UUID): Double?
}

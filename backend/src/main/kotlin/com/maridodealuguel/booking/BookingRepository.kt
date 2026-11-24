package com.maridodealuguel.booking

import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface BookingRepository : JpaRepository<Booking, UUID> {
    fun findByClientId(clientId: UUID, pageable: Pageable): Page<Booking>
    fun findByProviderId(providerId: UUID, pageable: Pageable): Page<Booking>
    fun findByClientIdAndStatus(clientId: UUID, status: BookingStatus, pageable: Pageable): Page<Booking>
    fun findByProviderIdAndStatus(providerId: UUID, status: BookingStatus, pageable: Pageable): Page<Booking>
}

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
    fun findByClientIdAndStatusIn(clientId: UUID, statuses: Collection<BookingStatus>, pageable: Pageable): Page<Booking>
    fun findByProviderIdAndStatusIn(providerId: UUID, statuses: Collection<BookingStatus>, pageable: Pageable): Page<Booking>
    fun existsByClientIdAndStatusIn(clientId: UUID, statuses: Collection<BookingStatus>): Boolean
    fun existsByProviderUserIdAndStatusIn(providerUserId: UUID, statuses: Collection<BookingStatus>): Boolean
}

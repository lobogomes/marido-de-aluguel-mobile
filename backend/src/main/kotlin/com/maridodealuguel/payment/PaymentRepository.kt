package com.maridodealuguel.payment

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface PaymentRepository : JpaRepository<Payment, UUID> {
    fun findByBookingId(bookingId: UUID): Payment?
    fun findByMpPaymentId(mpPaymentId: String): Payment?
    fun findByBookingIdInAndStatus(bookingIds: Collection<UUID>, status: PaymentStatus): List<Payment>
}

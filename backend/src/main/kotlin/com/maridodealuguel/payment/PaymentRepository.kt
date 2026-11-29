package com.maridodealuguel.payment

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface PaymentRepository : JpaRepository<Payment, UUID> {
    fun findByBookingId(bookingId: UUID): Payment?
    fun findByMpPaymentId(mpPaymentId: String): Payment?
    fun findByBookingIdInAndStatus(bookingIds: Collection<UUID>, status: PaymentStatus): List<Payment>

    /** Serviços concluídos do cliente que ainda não têm pagamento aprovado. */
    @Query(
        """
        SELECT COUNT(b) > 0 FROM Booking b
        WHERE b.client.id = :clientId
        AND b.status = com.maridodealuguel.booking.BookingStatus.COMPLETED
        AND NOT EXISTS (
            SELECT p FROM Payment p
            WHERE p.booking = b AND p.status = com.maridodealuguel.payment.PaymentStatus.APPROVED
        )
        """
    )
    fun hasUnpaidCompletedBookings(@Param("clientId") clientId: UUID): Boolean
}

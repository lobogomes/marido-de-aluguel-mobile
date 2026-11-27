package com.maridodealuguel.booking

import com.maridodealuguel.category.ServiceCategory
import com.maridodealuguel.provider.Provider
import com.maridodealuguel.user.User
import jakarta.persistence.*
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.type.SqlTypes
import java.math.BigDecimal
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.util.UUID

enum class UrgencyLevel {
    NORMAL, URGENT, EMERGENCY
}

enum class BookingStatus {
    PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED
}

@Entity
@Table(name = "bookings")
class Booking(
    @Id
    @Column(columnDefinition = "uuid", updatable = false)
    val id: UUID = UUID.randomUUID(),

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "client_id", nullable = false)
    val client: User,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id", nullable = false)
    val provider: Provider,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    val category: ServiceCategory? = null,

    @Column(nullable = false)
    val service: String,

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "urgency_level")
    val urgency: UrgencyLevel = UrgencyLevel.NORMAL,

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "booking_status")
    var status: BookingStatus = BookingStatus.PENDING,

    @Column(name = "scheduled_date")
    val scheduledDate: LocalDate? = null,

    @Column(name = "scheduled_time")
    val scheduledTime: LocalTime? = null,

    @Column(length = 500)
    val address: String? = null,

    @Column
    val latitude: Double? = null,

    @Column
    val longitude: Double? = null,

    @Column(columnDefinition = "TEXT")
    val description: String? = null,

    @Column(name = "estimated_price", precision = 10, scale = 2)
    val estimatedPrice: BigDecimal? = null,

    @Column(name = "final_price", precision = 10, scale = 2)
    var finalPrice: BigDecimal? = null,

    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: LocalDateTime = LocalDateTime.now()
)

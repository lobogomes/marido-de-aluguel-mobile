package com.maridodealuguel.payment

import com.maridodealuguel.booking.Booking
import jakarta.persistence.*
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.type.SqlTypes
import java.math.BigDecimal
import java.time.LocalDateTime
import java.util.UUID

enum class PaymentMethod {
    PIX, CREDIT_CARD, DEBIT_CARD, BOLETO
}

enum class PaymentStatus {
    PENDING, APPROVED, REJECTED, REFUNDED
}

@Entity
@Table(name = "payments")
class Payment(
    @Id
    @Column(columnDefinition = "uuid", updatable = false)
    val id: UUID = UUID.randomUUID(),

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", nullable = false, unique = true)
    val booking: Booking,

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "payment_method")
    val method: PaymentMethod,

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "payment_status")
    var status: PaymentStatus = PaymentStatus.PENDING,

    @Column(nullable = false, precision = 10, scale = 2)
    val amount: BigDecimal,

    @Column(name = "mp_payment_id")
    var mpPaymentId: String? = null,

    @Column(name = "mp_qr_code", columnDefinition = "TEXT")
    var mpQrCode: String? = null,

    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: LocalDateTime = LocalDateTime.now()
)

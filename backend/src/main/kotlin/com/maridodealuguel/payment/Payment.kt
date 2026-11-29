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
    var method: PaymentMethod,

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "payment_status")
    var status: PaymentStatus = PaymentStatus.PENDING,

    @Column(nullable = false, precision = 10, scale = 2)
    var amount: BigDecimal,

    @Column(name = "mp_payment_id")
    var mpPaymentId: String? = null,

    /** Pix copia e cola. */
    @Column(name = "mp_qr_code", columnDefinition = "TEXT")
    var mpQrCode: String? = null,

    /** Imagem do QR Pix em Base64 (PNG). */
    @Column(name = "mp_qr_code_base64", columnDefinition = "TEXT")
    var mpQrCodeBase64: String? = null,

    /** Preferência do Checkout Pro (cartão). */
    @Column(name = "mp_preference_id")
    var mpPreferenceId: String? = null,

    @Column(name = "checkout_url", length = 1000)
    var checkoutUrl: String? = null,

    /** Comissão da plataforma retida no split. */
    @Column(name = "platform_fee", precision = 10, scale = 2)
    var platformFee: BigDecimal? = null,

    /** Fim da validade do QR Pix ou do link do Checkout Pro. */
    @Column(name = "expires_at")
    var expiresAt: LocalDateTime? = null,

    @Column(name = "updated_at", nullable = false)
    var updatedAt: LocalDateTime = LocalDateTime.now(),

    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: LocalDateTime = LocalDateTime.now()
)

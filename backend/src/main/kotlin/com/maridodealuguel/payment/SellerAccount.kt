package com.maridodealuguel.payment

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.time.LocalDateTime
import java.util.UUID

/** Conta Mercado Pago que o prestador conectou ao marketplace. Os tokens ficam cifrados ([TokenCipher]). */
@Entity
@Table(name = "seller_accounts")
class SellerAccount(
    @Id
    @Column(name = "provider_id", columnDefinition = "uuid", updatable = false)
    val providerId: UUID,

    @Column(name = "mp_user_id", nullable = false, length = 50)
    var mpUserId: String,

    @Column(name = "access_token_enc", nullable = false, columnDefinition = "TEXT")
    var accessTokenEnc: String,

    @Column(name = "refresh_token_enc", nullable = false, columnDefinition = "TEXT")
    var refreshTokenEnc: String,

    @Column(name = "expires_at", nullable = false)
    var expiresAt: LocalDateTime,

    @Column(name = "live_mode", nullable = false)
    var liveMode: Boolean = false,

    @Column(name = "connected_at", nullable = false)
    var connectedAt: LocalDateTime = LocalDateTime.now(),

    @Column(name = "updated_at", nullable = false)
    var updatedAt: LocalDateTime = LocalDateTime.now()
)

@Repository
interface SellerAccountRepository : JpaRepository<SellerAccount, UUID>

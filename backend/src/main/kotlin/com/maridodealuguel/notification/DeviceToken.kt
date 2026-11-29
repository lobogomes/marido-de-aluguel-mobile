package com.maridodealuguel.notification

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.time.LocalDateTime
import java.util.UUID

/** Aparelho registrado para receber push. */
@Entity
@Table(name = "device_tokens")
class DeviceToken(
    @Id
    @Column(length = 255)
    val token: String,

    @Column(name = "user_id", nullable = false, columnDefinition = "uuid")
    var userId: UUID,

    /** `ios`, `android` ou `web`. */
    @Column(nullable = false, length = 10)
    var platform: String,

    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: LocalDateTime = LocalDateTime.now(),

    @Column(name = "last_seen_at", nullable = false)
    var lastSeenAt: LocalDateTime = LocalDateTime.now()
)

@Repository
interface DeviceTokenRepository : JpaRepository<DeviceToken, String> {
    fun findByUserId(userId: UUID): List<DeviceToken>
}

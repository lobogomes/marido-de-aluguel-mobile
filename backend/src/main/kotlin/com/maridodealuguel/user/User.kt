package com.maridodealuguel.user

import jakarta.persistence.*
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.type.SqlTypes
import java.time.LocalDateTime
import java.util.UUID

enum class UserType {
    CLIENT, PROVIDER
}

@Entity
@Table(name = "users")
class User(
    @Id
    @Column(columnDefinition = "uuid", updatable = false)
    val id: UUID = UUID.randomUUID(),

    @Column(nullable = false)
    var name: String,

    @Column(nullable = false, unique = true)
    /** `var` só para anonimizar ao excluir a conta. */
    var email: String,

    @Column(nullable = false, length = 20)
    var phone: String,

    @Column(name = "password_hash", nullable = false)
    var passwordHash: String,

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "user_type")
    val type: UserType,

    @Column(name = "avatar_url", length = 500)
    var avatarUrl: String? = null,

    @Column(name = "notify_push", nullable = false)
    var notifyPush: Boolean = true,

    @Column(name = "notify_email", nullable = false)
    var notifyEmail: Boolean = true,

    /** Preenchido quando a conta foi excluída (dados pessoais já anonimizados). */
    @Column(name = "deleted_at")
    var deletedAt: LocalDateTime? = null,

    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: LocalDateTime = LocalDateTime.now()
)

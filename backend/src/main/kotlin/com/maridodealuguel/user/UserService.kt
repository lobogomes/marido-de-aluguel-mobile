package com.maridodealuguel.user

import com.maridodealuguel.common.ApiException
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import org.springframework.context.ApplicationEventPublisher
import org.springframework.http.HttpStatus
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.time.LocalDateTime
import java.util.UUID

data class UserProfileResponse(
    val id: String,
    val name: String,
    val email: String,
    val phone: String,
    val type: UserType,
    val avatarUrl: String?,
    val notifyPush: Boolean,
    val notifyEmail: Boolean,
    val createdAt: String
)

/** A foto não entra aqui: só muda pelo upload (`/users/me/avatar`), que valida a imagem. */
data class UpdateUserRequest(
    @field:NotBlank(message = "Informe o nome.")
    @field:Size(min = 2, max = 255, message = "O nome deve ter entre 2 e 255 caracteres.")
    val name: String? = null,
    @field:NotBlank(message = "Informe o telefone.")
    @field:Pattern(regexp = PHONE_PATTERN, message = "Telefone inválido. Use DDD + número, ex.: (11) 91234-5678.")
    val phone: String? = null
)

data class UpdatePreferencesRequest(
    @field:NotNull(message = "Informe se quer receber notificações no celular.")
    val notifyPush: Boolean? = null,
    @field:NotNull(message = "Informe se quer receber e-mails.")
    val notifyEmail: Boolean? = null
)

data class ChangePasswordRequest(
    @field:NotBlank(message = "Informe a senha atual.")
    val currentPassword: String? = null,
    @field:NotBlank(message = "Informe a nova senha.")
    @field:Size(min = 6, max = 100, message = "A senha deve ter entre 6 e 100 caracteres.")
    val newPassword: String? = null
)

data class DeleteAccountRequest(
    @field:NotBlank(message = "Confirme com a sua senha.")
    val password: String? = null
)

/** 10 ou 11 dígitos com DDD, aceitando parênteses, espaço e hífen. */
const val PHONE_PATTERN = """^\(?\d{2}\)?\s?9?\d{4}-?\d{4}$"""

@Service
class UserService(
    private val userRepository: UserRepository,
    private val passwordEncoder: PasswordEncoder,
    private val deletionChecks: List<AccountDeletionCheck>,
    private val events: ApplicationEventPublisher,
    private val clock: Clock
) {

    fun getUserById(userId: UUID): User {
        return userRepository.findById(userId)
            .filter { it.deletedAt == null }
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Usuário não encontrado.") }
    }

    fun getUserProfile(userId: UUID): UserProfileResponse = getUserById(userId).toProfileResponse()

    @Transactional
    fun updateUser(userId: UUID, request: UpdateUserRequest): UserProfileResponse {
        val user = getUserById(userId)
        request.name?.let { user.name = it.trim() }
        request.phone?.let { user.phone = it.trim() }
        return userRepository.save(user).toProfileResponse()
    }

    @Transactional
    fun updatePreferences(userId: UUID, request: UpdatePreferencesRequest): UserProfileResponse {
        val user = getUserById(userId)
        request.notifyPush?.let { user.notifyPush = it }
        request.notifyEmail?.let { user.notifyEmail = it }
        return userRepository.save(user).toProfileResponse()
    }

    @Transactional
    fun changePassword(userId: UUID, request: ChangePasswordRequest) {
        val user = getUserById(userId)
        val current = request.currentPassword.orEmpty()
        val next = request.newPassword.orEmpty()
        if (!passwordEncoder.matches(current, user.passwordHash)) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Senha atual incorreta.")
        }
        if (current == next) {
            throw ApiException(HttpStatus.BAD_REQUEST, "A nova senha precisa ser diferente da atual.")
        }
        user.passwordHash = checkNotNull(passwordEncoder.encode(next))
        userRepository.save(user)
    }

    /**
     * Exclui a conta: anonimiza os dados pessoais e mantém o histórico (agendamentos e pagamentos
     * são registros da outra parte também). Bloqueia se houver pendência ([AccountDeletionCheck]).
     */
    @Transactional
    fun deleteAccount(userId: UUID, request: DeleteAccountRequest) {
        val user = getUserById(userId)
        if (!passwordEncoder.matches(request.password.orEmpty(), user.passwordHash)) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Senha incorreta.")
        }
        deletionChecks.firstNotNullOfOrNull { it.blockingReason(userId) }
            ?.let { throw ApiException(HttpStatus.CONFLICT, it) }

        val originalEmail = user.email
        user.name = "Conta excluída"
        user.email = "excluida-${user.id}@invalid.local"
        user.phone = ""
        user.avatarUrl = null
        user.notifyPush = false
        user.notifyEmail = false
        // Ninguém sabe esta senha: a conta não entra mais.
        user.passwordHash = checkNotNull(passwordEncoder.encode(UUID.randomUUID().toString()))
        user.deletedAt = LocalDateTime.now(clock)
        userRepository.save(user)

        events.publishEvent(AccountDeletedEvent(userId, originalEmail))
    }

    private fun User.toProfileResponse() = UserProfileResponse(
        id = id.toString(),
        name = name,
        email = email,
        phone = phone,
        type = type,
        avatarUrl = avatarUrl,
        notifyPush = notifyPush,
        notifyEmail = notifyEmail,
        createdAt = createdAt.toString()
    )
}

package com.maridodealuguel.notification

import com.maridodealuguel.auth.Access
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.common.userId
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.*
import java.time.Clock
import java.time.LocalDateTime
import java.util.UUID

data class RegisterDeviceRequest(
    @field:NotBlank(message = "Informe o token do aparelho.")
    @field:Size(max = 255, message = "Token do aparelho inválido.")
    val token: String? = null,
    @field:NotBlank(message = "Informe a plataforma do aparelho.")
    @field:Pattern(regexp = "ios|android|web", message = "Plataforma do aparelho inválida.")
    val platform: String? = null
)

@Service
class DeviceService(
    private val repository: DeviceTokenRepository,
    private val clock: Clock
) {

    /** Registra ou atualiza o aparelho. Se o token era de outra conta (troca de login), passa para esta. */
    @Transactional
    fun register(userId: UUID, token: String, platform: String) {
        if (!isExpoToken(token)) throw ApiException(HttpStatus.BAD_REQUEST, "Token do aparelho inválido.")
        val now = LocalDateTime.now(clock)
        val device = repository.findById(token).orElse(null)
            ?.apply {
                this.userId = userId
                this.platform = platform
                lastSeenAt = now
            }
            ?: DeviceToken(token = token, userId = userId, platform = platform, createdAt = now, lastSeenAt = now)
        repository.save(device)
    }

    /** Ao sair da conta: o aparelho para de receber push deste usuário. Token de outra conta é ignorado. */
    @Transactional
    fun unregister(userId: UUID, token: String) {
        repository.findById(token).filter { it.userId == userId }.ifPresent { repository.delete(it) }
    }

    /** Tokens que o Expo disse não existirem mais (app desinstalado, permissão revogada). */
    @Transactional
    fun removeInvalid(tokens: Collection<String>) {
        if (tokens.isNotEmpty()) repository.deleteAllById(tokens)
    }

    fun tokensOf(userId: UUID): List<String> = repository.findByUserId(userId).map { it.token }

    companion object {
        private val EXPO_TOKEN = Regex("""^Expo(nent)?PushToken\[[^\]]+]$""")
        fun isExpoToken(token: String) = EXPO_TOKEN.matches(token)
    }
}

/** Aparelhos do usuário logado (cliente ou prestador) para receber push. */
@RestController
@RequestMapping("/api/users/me/devices")
class DeviceController(private val service: DeviceService) {

    @PreAuthorize(Access.PROFILE_WRITE)
    @PostMapping
    fun register(authentication: Authentication, @Valid @RequestBody request: RegisterDeviceRequest): ResponseEntity<Void> {
        service.register(authentication.userId(), request.token!!, request.platform!!)
        return ResponseEntity.noContent().build()
    }

    /** O token vai na query (`?token=`): ele tem colchetes, ruins para usar no caminho. */
    @PreAuthorize(Access.PROFILE_WRITE)
    @DeleteMapping
    fun unregister(authentication: Authentication, @RequestParam token: String): ResponseEntity<Void> {
        service.unregister(authentication.userId(), token)
        return ResponseEntity.noContent().build()
    }
}

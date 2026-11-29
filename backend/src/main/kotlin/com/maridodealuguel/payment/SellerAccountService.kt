package com.maridodealuguel.payment

import com.maridodealuguel.common.ApiException
import com.maridodealuguel.provider.Provider
import com.maridodealuguel.provider.ProviderRepository
import org.slf4j.LoggerFactory
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.util.UriComponentsBuilder
import java.time.Clock
import java.time.Duration
import java.time.LocalDateTime
import java.util.UUID

data class SellerAccountStatus(
    /** `false` enquanto a plataforma não tiver as credenciais do Mercado Pago. */
    val configured: Boolean,
    val connected: Boolean,
    val mpUserId: String? = null,
    val liveMode: Boolean? = null,
    val connectedAt: String? = null
)

data class ConnectUrlResponse(val url: String)

/**
 * Conta Mercado Pago do prestador (vendedor do marketplace).
 * Sem conta conectada o prestador não recebe: o pagamento é sempre criado com o token dele.
 */
@Service
class SellerAccountService(
    private val repository: SellerAccountRepository,
    private val providerRepository: ProviderRepository,
    private val oauthGateway: SellerOAuthGateway,
    private val cipher: TokenCipher,
    private val properties: MercadoPagoProperties,
    private val clock: Clock
) {

    private val logger = LoggerFactory.getLogger(SellerAccountService::class.java)

    fun status(userId: UUID): SellerAccountStatus {
        val account = repository.findById(findProvider(userId).id).orElse(null)
        return SellerAccountStatus(
            configured = properties.oauthConfigured,
            connected = account != null,
            mpUserId = account?.mpUserId,
            liveMode = account?.liveMode,
            connectedAt = account?.connectedAt?.toString()
        )
    }

    /** URL da tela de autorização do Mercado Pago, com `state` cifrado e com validade. */
    fun authorizationUrl(userId: UUID): ConnectUrlResponse {
        if (!properties.oauthConfigured) {
            throw ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Os pagamentos ainda estão sendo configurados. Tente mais tarde.")
        }
        val provider = findProvider(userId)
        val expires = LocalDateTime.now(clock).plus(STATE_TTL)
        val state = cipher.encrypt("${provider.id}|$expires")

        val url = UriComponentsBuilder.fromUriString(properties.authUrl)
            .queryParam("client_id", properties.clientId)
            .queryParam("response_type", "code")
            .queryParam("platform_id", "mp")
            .queryParam("state", state)
            .queryParam("redirect_uri", properties.oauthRedirectUri)
            .encode()
            .build()
            .toUriString()
        return ConnectUrlResponse(url)
    }

    /** Volta do OAuth: troca o `code` pelos tokens do prestador indicado no `state`. */
    @Transactional
    fun handleCallback(code: String?, state: String?) {
        if (code.isNullOrBlank() || state.isNullOrBlank()) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Link inválido. Tente conectar de novo.")
        }
        val providerId = parseState(state)
            ?: throw ApiException(HttpStatus.BAD_REQUEST, "Link inválido ou expirado. Tente conectar de novo.")
        if (!providerRepository.existsById(providerId)) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Link inválido ou expirado. Tente conectar de novo.")
        }

        val tokens = oauthGateway.exchangeCode(code, properties.oauthRedirectUri)
        val account = repository.findById(providerId).orElse(null)
        val now = LocalDateTime.now(clock)
        if (account == null) {
            repository.save(
                SellerAccount(
                    providerId = providerId,
                    mpUserId = tokens.userId,
                    accessTokenEnc = cipher.encrypt(tokens.accessToken),
                    refreshTokenEnc = cipher.encrypt(tokens.refreshToken),
                    expiresAt = now.plusSeconds(tokens.expiresInSeconds),
                    liveMode = tokens.liveMode,
                    connectedAt = now,
                    updatedAt = now
                )
            )
        } else {
            account.apply(tokens, now).also { it.connectedAt = now }
            repository.save(account)
        }
    }

    @Transactional
    fun disconnect(userId: UUID) {
        val provider = findProvider(userId)
        repository.findById(provider.id).ifPresent { repository.delete(it) }
    }

    /**
     * Token válido para cobrar em nome do prestador, renovando quando faltar pouco para vencer.
     * `null` se o prestador não conectou a conta (ou a conexão não vale mais e ele precisa reconectar).
     */
    @Transactional
    fun accessTokenFor(providerId: UUID): String? {
        val account = repository.findById(providerId).orElse(null) ?: return null
        val now = LocalDateTime.now(clock)
        val current = cipher.decrypt(account.accessTokenEnc)
            ?: return null.also { logger.warn("Token do prestador {} ilegível (chave trocada?)", providerId) }

        if (account.expiresAt.isAfter(now.plus(REFRESH_BEFORE))) return current

        val refreshToken = cipher.decrypt(account.refreshTokenEnc)
        val refreshed = refreshToken?.let {
            runCatching { oauthGateway.refresh(it) }
                .onFailure { e -> logger.warn("Falha ao renovar o token do prestador {}: {}", providerId, e.message) }
                .getOrNull()
        }
        if (refreshed != null) {
            repository.save(account.apply(refreshed, now))
            return refreshed.accessToken
        }
        // Renovação falhou: ainda dá para usar o atual se não venceu.
        return current.takeIf { account.expiresAt.isAfter(now) }
    }

    private fun SellerAccount.apply(tokens: SellerTokens, now: LocalDateTime): SellerAccount = apply {
        mpUserId = tokens.userId
        accessTokenEnc = cipher.encrypt(tokens.accessToken)
        refreshTokenEnc = cipher.encrypt(tokens.refreshToken)
        expiresAt = now.plusSeconds(tokens.expiresInSeconds)
        liveMode = tokens.liveMode
        updatedAt = now
    }

    private fun parseState(state: String): UUID? {
        val (id, expires) = cipher.decrypt(state)?.split("|")?.takeIf { it.size == 2 } ?: return null
        val expiresAt = runCatching { LocalDateTime.parse(expires) }.getOrNull() ?: return null
        if (expiresAt.isBefore(LocalDateTime.now(clock))) return null
        return runCatching { UUID.fromString(id) }.getOrNull()
    }

    private fun findProvider(userId: UUID): Provider =
        providerRepository.findByUserId(userId)
            ?: throw ApiException(HttpStatus.NOT_FOUND, "Complete seu perfil de profissional primeiro.")

    private companion object {
        val STATE_TTL: Duration = Duration.ofMinutes(15)
        /** Renova o token quando faltar menos que isso (vale 180 dias). */
        val REFRESH_BEFORE: Duration = Duration.ofDays(7)
    }
}

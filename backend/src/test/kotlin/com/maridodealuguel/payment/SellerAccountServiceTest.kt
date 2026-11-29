package com.maridodealuguel.payment

import com.maridodealuguel.common.ApiException
import com.maridodealuguel.provider.ProviderRepository
import com.maridodealuguel.testing.Fixtures
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.http.HttpStatus
import org.springframework.mock.env.MockEnvironment
import org.springframework.web.util.UriComponentsBuilder
import java.time.Clock
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.util.Optional

class SellerAccountServiceTest {

    private val repository = mockk<SellerAccountRepository>()
    private val providerRepository = mockk<ProviderRepository>()
    private val oauth = mockk<SellerOAuthGateway>()
    private val properties = MercadoPagoProperties(
        clientId = "APP_ID",
        clientSecret = "SECRET",
        publicBaseUrl = "https://api.test",
        authUrl = "https://auth.mp.test/authorization"
    )
    private val cipher = TokenCipher(properties, MockEnvironment().apply { setActiveProfiles("test") })
    private var clock = Clock.fixed(Instant.parse("2026-12-01T15:00:00Z"), ZoneId.of("America/Sao_Paulo"))
    private fun service(props: MercadoPagoProperties = properties) =
        SellerAccountService(repository, providerRepository, oauth, cipher, props, clock)

    private val provider = Fixtures.provider()
    private val now get() = LocalDateTime.now(clock)
    private val tokens = SellerTokens("APP_USR-novo", "TG-refresh-novo", "42", 15_552_000, false)

    init {
        every { providerRepository.findByUserId(provider.user.id) } returns provider
        every { providerRepository.existsById(provider.id) } returns true
        every { repository.save(any()) } answers { firstArg() }
    }

    private fun account(expiresAt: LocalDateTime) = SellerAccount(
        providerId = provider.id,
        mpUserId = "42",
        accessTokenEnc = cipher.encrypt("APP_USR-atual"),
        refreshTokenEnc = cipher.encrypt("TG-refresh"),
        expiresAt = expiresAt
    )

    private fun stateFromUrl(url: String) =
        UriComponentsBuilder.fromUriString(url).build().queryParams.getFirst("state")!!
            .let { java.net.URLDecoder.decode(it, Charsets.UTF_8) }

    @Test
    fun `url de conexao leva client_id, redirect_uri e state cifrado`() {
        val url = service().authorizationUrl(provider.user.id).url

        assertTrue(url.startsWith("https://auth.mp.test/authorization?client_id=APP_ID&response_type=code"))
        assertTrue(url.contains("redirect_uri=https://api.test/api/public/mercadopago/oauth/callback"))
        assertFalse(stateFromUrl(url).contains(provider.id.toString()), "o state não expõe o id do prestador")
    }

    @Test
    fun `sem credenciais conectar responde 503`() {
        val ex = assertThrows<ApiException> {
            service(MercadoPagoProperties()).authorizationUrl(provider.user.id)
        }

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.status)
    }

    @Test
    fun `callback valido grava os tokens cifrados do prestador`() {
        val state = stateFromUrl(service().authorizationUrl(provider.user.id).url)
        every { repository.findById(provider.id) } returns Optional.empty()
        every { oauth.exchangeCode("TG-code", "https://api.test/api/public/mercadopago/oauth/callback") } returns tokens
        val saved = slot<SellerAccount>()
        every { repository.save(capture(saved)) } answers { firstArg() }

        service().handleCallback("TG-code", state)

        assertEquals(provider.id, saved.captured.providerId)
        assertEquals("42", saved.captured.mpUserId)
        assertNotEquals("APP_USR-novo", saved.captured.accessTokenEnc)
        assertEquals("APP_USR-novo", cipher.decrypt(saved.captured.accessTokenEnc))
        assertEquals(now.plusSeconds(15_552_000), saved.captured.expiresAt)
    }

    @Test
    fun `state adulterado ou vencido responde 400 sem chamar o Mercado Pago`() {
        val state = stateFromUrl(service().authorizationUrl(provider.user.id).url)

        assertThrows<ApiException> { service().handleCallback("TG-code", state.dropLast(2) + "xx") }

        clock = Clock.offset(clock, java.time.Duration.ofMinutes(16))
        val ex = assertThrows<ApiException> { service().handleCallback("TG-code", state) }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
        verify(exactly = 0) { oauth.exchangeCode(any(), any()) }
    }

    @Test
    fun `token longe de vencer e usado direto`() {
        every { repository.findById(provider.id) } returns Optional.of(account(now.plusDays(90)))

        assertEquals("APP_USR-atual", service().accessTokenFor(provider.id))
        verify(exactly = 0) { oauth.refresh(any()) }
    }

    @Test
    fun `token perto de vencer e renovado e salvo`() {
        val account = account(now.plusDays(2))
        every { repository.findById(provider.id) } returns Optional.of(account)
        every { oauth.refresh("TG-refresh") } returns tokens

        assertEquals("APP_USR-novo", service().accessTokenFor(provider.id))
        assertEquals("TG-refresh-novo", cipher.decrypt(account.refreshTokenEnc))
    }

    @Test
    fun `renovacao falhou e o token venceu - precisa reconectar`() {
        every { repository.findById(provider.id) } returns Optional.of(account(now.minusDays(1)))
        every { oauth.refresh(any()) } throws RuntimeException("invalid_grant")

        assertNull(service().accessTokenFor(provider.id))
    }

    @Test
    fun `sem conta conectada nao ha token`() {
        every { repository.findById(provider.id) } returns Optional.empty()

        assertNull(service().accessTokenFor(provider.id))
        assertFalse(service().status(provider.user.id).connected)
    }
}

package com.maridodealuguel.config

import com.maridodealuguel.auth.AuthProperties
import com.maridodealuguel.auth.OAuthScopes
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.security.oauth2.core.AuthorizationGrantType
import org.springframework.security.oauth2.core.ClientAuthenticationMethod
import java.time.Duration

class AuthorizationServerConfigTest {

    private val properties = AuthProperties(
        issuer = "https://api.exemplo.com",
        accessTokenTtl = Duration.ofMinutes(10),
        refreshTokenTtl = Duration.ofDays(3),
        client = AuthProperties.Client("marido-app", listOf("maridodealuguel://auth/callback"))
    )
    private val config = AuthorizationServerConfig()

    private val client = config.registeredClientRepository(properties).findByClientId("marido-app")

    @Test
    fun `app e client publico - sem secret e com PKCE obrigatorio`() {
        assertNotNull(client)
        assertEquals(setOf(ClientAuthenticationMethod.NONE), client!!.clientAuthenticationMethods)
        assertTrue(client.clientSettings.isRequireProofKey)
    }

    @Test
    fun `so authorization_code e refresh_token - sem grant password`() {
        assertEquals(
            setOf(AuthorizationGrantType.AUTHORIZATION_CODE, AuthorizationGrantType.REFRESH_TOKEN),
            client!!.authorizationGrantTypes
        )
    }

    @Test
    fun `redirect uri e scopes vem da configuracao`() {
        assertEquals(setOf("maridodealuguel://auth/callback"), client!!.redirectUris)
        assertEquals(OAuthScopes.ALL.toSet(), client.scopes)
    }

    @Test
    fun `tokens curtos e refresh token com rotacao`() {
        assertEquals(Duration.ofMinutes(10), client!!.tokenSettings.accessTokenTimeToLive)
        assertEquals(Duration.ofDays(3), client.tokenSettings.refreshTokenTimeToLive)
        assertFalse(client.tokenSettings.isReuseRefreshTokens)
    }

    @Test
    fun `emissor vem da configuracao`() {
        assertEquals("https://api.exemplo.com", config.authorizationServerSettings(properties).issuer)
    }
}

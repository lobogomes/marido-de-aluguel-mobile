package com.maridodealuguel.auth

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.security.oauth2.jwt.Jwt
import java.time.Instant

class JwtValidationTest {

    private fun jwt(vararg claims: Pair<String, Any>): Jwt =
        Jwt.withTokenValue("token")
            .header("alg", "RS256")
            .subject("user-id")
            .issuedAt(Instant.now())
            .expiresAt(Instant.now().plusSeconds(60))
            .claims { it.putAll(claims.toMap()) }
            .build()

    @Test
    fun `audience valida quando o token e para esta API`() {
        val result = AudienceValidator("marido-api").validate(jwt("aud" to listOf("marido-api")))

        assertFalse(result.hasErrors())
    }

    @Test
    fun `audience rejeita token de outro destinatario`() {
        val result = AudienceValidator("marido-api").validate(jwt("aud" to listOf("outra-api")))

        assertTrue(result.hasErrors())
    }

    @Test
    fun `audience rejeita token sem aud`() {
        assertTrue(AudienceValidator("marido-api").validate(jwt()).hasErrors())
    }

    @Test
    fun `converte scopes e role em authorities`() {
        val authorities = RoleAndScopeAuthoritiesConverter()
            .convert(jwt("scope" to listOf("booking:read", "booking:write"), "role" to "CLIENT"))
            .map { it.authority }

        assertEquals(
            setOf("SCOPE_booking:read", "SCOPE_booking:write", "ROLE_CLIENT"),
            authorities.toSet()
        )
    }

    @Test
    fun `sem role no token nao cria authority de role`() {
        val authorities = RoleAndScopeAuthoritiesConverter()
            .convert(jwt("scope" to listOf("profile:read")))
            .map { it.authority }

        assertEquals(listOf("SCOPE_profile:read"), authorities)
    }
}

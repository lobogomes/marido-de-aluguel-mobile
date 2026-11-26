package com.maridodealuguel.auth

import com.maridodealuguel.user.User
import com.maridodealuguel.user.UserRepository
import com.maridodealuguel.user.UserType
import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.security.authentication.TestingAuthenticationToken
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.security.oauth2.core.OAuth2ErrorCodes
import org.springframework.security.oauth2.jwt.JwtClaimsSet
import org.springframework.security.oauth2.server.authorization.OAuth2TokenType
import org.springframework.security.oauth2.server.authorization.token.JwtEncodingContext

class TokenClaimsCustomizerTest {

    private val userRepository = mockk<UserRepository>()
    private val customizer = TokenClaimsCustomizer(userRepository, "marido-api")

    private val user = User(
        name = "Maria",
        email = "maria@email.com",
        phone = "11999999999",
        passwordHash = "hash",
        type = UserType.CLIENT
    )

    private fun context(tokenType: OAuth2TokenType, claims: JwtClaimsSet.Builder): JwtEncodingContext {
        val context = mockk<JwtEncodingContext>()
        every { context.tokenType } returns tokenType
        every { context.getPrincipal<TestingAuthenticationToken>() } returns
            TestingAuthenticationToken("maria@email.com", null)
        every { context.claims } returns claims
        return context
    }

    @Test
    fun `access token recebe sub, aud, role e email do usuario`() {
        every { userRepository.findByEmail("maria@email.com") } returns user
        val claims = JwtClaimsSet.builder().issuer("http://localhost:8080")

        customizer.customize(context(OAuth2TokenType.ACCESS_TOKEN, claims))

        val built = claims.build()
        assertEquals(user.id.toString(), built.subject)
        assertEquals(listOf("marido-api"), built.audience)
        assertEquals("CLIENT", built.getClaimAsString("role"))
        assertEquals("maria@email.com", built.getClaimAsString("email"))
    }

    @Test
    fun `refresh token nao e alterado`() {
        val claims = JwtClaimsSet.builder().issuer("http://localhost:8080").subject("original")

        customizer.customize(context(OAuth2TokenType.REFRESH_TOKEN, claims))

        assertEquals("original", claims.build().subject)
        assertTrue(claims.build().claims["role"] == null)
    }

    @Test
    fun `usuario removido nao consegue gerar token (invalid_grant)`() {
        every { userRepository.findByEmail("maria@email.com") } returns null
        val claims = JwtClaimsSet.builder().issuer("http://localhost:8080")

        val ex = assertThrows(OAuth2AuthenticationException::class.java) {
            customizer.customize(context(OAuth2TokenType.ACCESS_TOKEN, claims))
        }

        assertEquals(OAuth2ErrorCodes.INVALID_GRANT, ex.error.errorCode)
    }

}

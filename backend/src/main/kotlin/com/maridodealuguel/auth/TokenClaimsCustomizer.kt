package com.maridodealuguel.auth

import com.maridodealuguel.user.UserRepository
import org.springframework.security.core.Authentication
import org.springframework.security.oauth2.core.OAuth2AuthenticationException
import org.springframework.security.oauth2.core.OAuth2ErrorCodes
import org.springframework.security.oauth2.server.authorization.OAuth2TokenType
import org.springframework.security.oauth2.server.authorization.token.JwtEncodingContext
import org.springframework.security.oauth2.server.authorization.token.OAuth2TokenCustomizer

/**
 * Preenche o access token: `sub` = id do usuário, `aud` = esta API, `role` e `email`.
 * Roda também na renovação (refresh), então um usuário removido não consegue renovar.
 */
class TokenClaimsCustomizer(
    private val userRepository: UserRepository,
    private val audience: String
) : OAuth2TokenCustomizer<JwtEncodingContext> {

    override fun customize(context: JwtEncodingContext) {
        if (context.tokenType != OAuth2TokenType.ACCESS_TOKEN) return

        val email = checkNotNull(context.getPrincipal<Authentication>()).name
        val user = userRepository.findByEmail(email)
            ?: throw OAuth2AuthenticationException(OAuth2ErrorCodes.INVALID_GRANT)

        context.claims
            .subject(user.id.toString())
            .audience(listOf(audience))
            .claim(ROLE_CLAIM, user.type.name)
            .claim(EMAIL_CLAIM, user.email)
    }

    companion object {
        const val ROLE_CLAIM = "role"
        const val EMAIL_CLAIM = "email"
    }
}

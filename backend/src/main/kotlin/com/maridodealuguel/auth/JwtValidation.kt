package com.maridodealuguel.auth

import org.springframework.core.convert.converter.Converter
import org.springframework.security.core.GrantedAuthority
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.oauth2.core.OAuth2Error
import org.springframework.security.oauth2.core.OAuth2ErrorCodes
import org.springframework.security.oauth2.core.OAuth2TokenValidator
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter

/** Rejeita tokens cujo `aud` não inclui esta API. */
class AudienceValidator(private val audience: String) : OAuth2TokenValidator<Jwt> {

    override fun validate(token: Jwt): OAuth2TokenValidatorResult =
        if (token.audience.orEmpty().contains(audience)) {
            OAuth2TokenValidatorResult.success()
        } else {
            OAuth2TokenValidatorResult.failure(
                OAuth2Error(OAuth2ErrorCodes.INVALID_TOKEN, "The required audience is missing", null)
            )
        }
}

/** Converte os scopes (`SCOPE_x`) e o claim `role` (`ROLE_CLIENT`/`ROLE_PROVIDER`) em authorities. */
class RoleAndScopeAuthoritiesConverter : Converter<Jwt, Collection<GrantedAuthority>> {

    private val scopes = JwtGrantedAuthoritiesConverter()

    override fun convert(jwt: Jwt): Collection<GrantedAuthority> {
        val authorities = scopes.convert(jwt).orEmpty().toMutableList<GrantedAuthority>()
        jwt.getClaimAsString(TokenClaimsCustomizer.ROLE_CLAIM)?.let {
            authorities += SimpleGrantedAuthority("ROLE_$it")
        }
        return authorities
    }
}

fun jwtAuthenticationConverter(): JwtAuthenticationConverter =
    JwtAuthenticationConverter().apply {
        setJwtGrantedAuthoritiesConverter(RoleAndScopeAuthoritiesConverter())
    }

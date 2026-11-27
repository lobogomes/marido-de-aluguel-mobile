package com.maridodealuguel.config

import com.maridodealuguel.auth.AuthProperties
import com.maridodealuguel.auth.OAuthScopes
import com.maridodealuguel.auth.RsaKeyProvider
import com.maridodealuguel.auth.TokenClaimsCustomizer
import com.maridodealuguel.user.UserRepository
import com.nimbusds.jose.jwk.JWKSet
import com.nimbusds.jose.jwk.RSAKey
import com.nimbusds.jose.jwk.source.ImmutableJWKSet
import com.nimbusds.jose.jwk.source.JWKSource
import com.nimbusds.jose.proc.SecurityContext
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.annotation.Order
import org.springframework.http.MediaType
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.config.Customizer
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configurers.oauth2.server.authorization.OAuth2AuthorizationServerConfigurer
import org.springframework.security.oauth2.core.AuthorizationGrantType
import org.springframework.security.oauth2.core.ClientAuthenticationMethod
import org.springframework.security.oauth2.server.authorization.JdbcOAuth2AuthorizationService
import org.springframework.security.oauth2.server.authorization.OAuth2AuthorizationService
import org.springframework.security.oauth2.server.authorization.client.InMemoryRegisteredClientRepository
import org.springframework.security.oauth2.server.authorization.client.RegisteredClient
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository
import org.springframework.security.oauth2.server.authorization.settings.AuthorizationServerSettings
import org.springframework.security.oauth2.server.authorization.settings.ClientSettings
import org.springframework.security.oauth2.server.authorization.settings.OAuth2TokenFormat
import org.springframework.security.oauth2.server.authorization.settings.TokenSettings
import org.springframework.security.oauth2.server.authorization.token.JwtEncodingContext
import org.springframework.security.oauth2.server.authorization.token.OAuth2TokenCustomizer
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint
import org.springframework.security.web.util.matcher.MediaTypeRequestMatcher

/**
 * Authorization Server OAuth2 embutido (MVP). Emite os tokens; a API os valida em [SecurityConfig].
 * Fluxo do app: authorization_code + PKCE (client público) e refresh_token com rotação.
 */
@Configuration
@EnableConfigurationProperties(AuthProperties::class)
class AuthorizationServerConfig {

    @Bean
    @Order(1)
    fun authorizationServerSecurityFilterChain(http: HttpSecurity): SecurityFilterChain {
        val authorizationServer = OAuth2AuthorizationServerConfigurer()

        http
            .securityMatcher(authorizationServer.endpointsMatcher)
            .with(authorizationServer, Customizer.withDefaults())
            .cors(Customizer.withDefaults())
            .authorizeHttpRequests { it.anyRequest().authenticated() }
            // Usuário sem sessão que abre /oauth2/authorize vai para a tela de login
            .exceptionHandling {
                it.defaultAuthenticationEntryPointFor(
                    LoginUrlAuthenticationEntryPoint("/login"),
                    MediaTypeRequestMatcher(MediaType.TEXT_HTML)
                )
            }

        return http.build()
    }

    /** App mobile/web como client público: sem secret, PKCE obrigatório, redirect URIs exatas. */
    @Bean
    fun registeredClientRepository(properties: AuthProperties): RegisteredClientRepository {
        val client = RegisteredClient.withId(properties.client.id)
            .clientId(properties.client.id)
            .clientAuthenticationMethod(ClientAuthenticationMethod.NONE)
            .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
            .authorizationGrantType(AuthorizationGrantType.REFRESH_TOKEN)
            .redirectUris { it.addAll(properties.client.redirectUris) }
            .scopes { it.addAll(OAuthScopes.ALL) }
            .clientSettings(
                ClientSettings.builder()
                    .requireProofKey(true)
                    .requireAuthorizationConsent(false)
                    .build()
            )
            .tokenSettings(
                TokenSettings.builder()
                    .accessTokenFormat(OAuth2TokenFormat.SELF_CONTAINED)
                    .accessTokenTimeToLive(properties.accessTokenTtl)
                    .refreshTokenTimeToLive(properties.refreshTokenTtl)
                    // Rotação: cada renovação invalida o refresh token anterior
                    .reuseRefreshTokens(false)
                    .build()
            )
            .build()

        return InMemoryRegisteredClientRepository(client)
    }

    /** Tokens persistidos no PostgreSQL (tabela `oauth2_authorization`): sobrevivem a reinício. */
    @Bean
    fun oAuth2AuthorizationService(
        jdbcTemplate: JdbcTemplate,
        registeredClientRepository: RegisteredClientRepository
    ): OAuth2AuthorizationService = JdbcOAuth2AuthorizationService(jdbcTemplate, registeredClientRepository)

    @Bean
    fun authorizationServerSettings(properties: AuthProperties): AuthorizationServerSettings =
        AuthorizationServerSettings.builder().issuer(properties.issuer).build()

    @Bean
    fun jwkSource(keys: RsaKeyProvider): JWKSource<SecurityContext> {
        val rsaKey = RSAKey.Builder(keys.publicKey)
            .privateKey(keys.privateKey)
            .keyIDFromThumbprint()
            .build()
        return ImmutableJWKSet(JWKSet(rsaKey))
    }

    @Bean
    fun tokenClaimsCustomizer(
        userRepository: UserRepository,
        properties: AuthProperties
    ): OAuth2TokenCustomizer<JwtEncodingContext> =
        TokenClaimsCustomizer(userRepository, properties.audience)
}

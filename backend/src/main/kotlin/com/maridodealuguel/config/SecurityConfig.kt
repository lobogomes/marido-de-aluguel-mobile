package com.maridodealuguel.config

import com.maridodealuguel.auth.AudienceValidator
import com.maridodealuguel.auth.AuthProperties
import com.maridodealuguel.auth.RsaKeyProvider
import com.maridodealuguel.auth.jwtAuthenticationConverter
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.annotation.Order
import org.springframework.http.HttpMethod
import org.springframework.security.config.Customizer
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator
import org.springframework.security.oauth2.jwt.JwtDecoder
import org.springframework.security.oauth2.jwt.JwtValidators
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder
import org.springframework.security.web.SecurityFilterChain

/**
 * Segurança da API (Resource Server). A cadeia do Authorization Server está em [AuthorizationServerConfig].
 * Ordem das cadeias: 1 = endpoints OAuth2, 2 = rotas da API (token Bearer), 3 = login e Swagger.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
class SecurityConfig {

    @Bean
    @Order(2)
    fun apiSecurityFilterChain(http: HttpSecurity): SecurityFilterChain {
        http
            .securityMatcher("/api/**")
            .cors(Customizer.withDefaults())
            .csrf { it.disable() }
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
            .authorizeHttpRequests { auth ->
                auth
                    .requestMatchers(HttpMethod.POST, "/api/auth/register").permitAll()
                    .requestMatchers("/api/public/**").permitAll()
                    .requestMatchers("/api/categories/**").permitAll()
                    // O perfil do próprio prestador exige token; precisa vir antes da regra pública abaixo.
                    .requestMatchers("/api/providers/me", "/api/providers/me/**").authenticated()
                    // Busca, perfil e avaliações de prestadores são vitrine pública (CLAUDE.md).
                    .requestMatchers(HttpMethod.GET, "/api/providers/**").permitAll()
                    .requestMatchers("/api/payments/webhook").permitAll()
                    .anyRequest().authenticated()
            }
            .oauth2ResourceServer { it.jwt { jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()) } }

        return http.build()
    }

    /** Tela de login (usada pelo fluxo authorization_code, no navegador do sistema) e documentação. */
    @Bean
    @Order(3)
    fun defaultSecurityFilterChain(http: HttpSecurity): SecurityFilterChain {
        http
            .authorizeHttpRequests { auth ->
                auth
                    .requestMatchers("/swagger-ui/**", "/swagger-ui.html").permitAll()
                    .requestMatchers("/v3/api-docs/**").permitAll()
                    .requestMatchers("/error").permitAll()
                    .anyRequest().authenticated()
            }
            // Página própria em português (LoginPageController); o POST /login continua sendo do Spring.
            .formLogin { it.loginPage("/login").permitAll() }

        return http.build()
    }

    /** Valida assinatura, expiração, emissor (`iss`) e destinatário (`aud`) dos access tokens. */
    @Bean
    fun jwtDecoder(keys: RsaKeyProvider, properties: AuthProperties): JwtDecoder =
        NimbusJwtDecoder.withPublicKey(keys.publicKey).build().apply {
            setJwtValidator(
                DelegatingOAuth2TokenValidator(
                    JwtValidators.createDefaultWithIssuer(properties.issuer),
                    AudienceValidator(properties.audience)
                )
            )
        }

    @Bean
    fun passwordEncoder(): PasswordEncoder = BCryptPasswordEncoder()
}

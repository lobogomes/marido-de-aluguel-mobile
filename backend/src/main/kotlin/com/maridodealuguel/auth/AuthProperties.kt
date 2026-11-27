package com.maridodealuguel.auth

import org.springframework.boot.context.properties.ConfigurationProperties
import java.time.Duration

/** Configuração do OAuth2 (`app.auth.*`). */
@ConfigurationProperties(prefix = "app.auth")
data class AuthProperties(
    /** URL pública do Authorization Server; vai no claim `iss` dos tokens. */
    val issuer: String = "http://localhost:8080",
    /** Valor do claim `aud`: para quem o access token é destinado (esta API). */
    val audience: String = "marido-api",
    val accessTokenTtl: Duration = Duration.ofMinutes(15),
    val refreshTokenTtl: Duration = Duration.ofDays(7),
    val client: Client = Client(),
    val rsa: Rsa = Rsa()
) {
    /** App mobile/web: client público (sem secret), protegido por PKCE. */
    data class Client(
        val id: String = "marido-app",
        val redirectUris: List<String> = listOf("maridodealuguel://auth/callback")
    )

    /** Par de chaves RSA (PEM) que assina os tokens. Vazio só é aceito em dev/test. */
    data class Rsa(
        val privateKey: String = "",
        val publicKey: String = ""
    )
}

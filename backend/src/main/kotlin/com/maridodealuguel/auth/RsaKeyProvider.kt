package com.maridodealuguel.auth

import org.slf4j.LoggerFactory
import org.springframework.core.env.Environment
import org.springframework.core.env.Profiles
import org.springframework.stereotype.Component
import java.security.KeyFactory
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey
import java.security.spec.PKCS8EncodedKeySpec
import java.security.spec.X509EncodedKeySpec
import java.util.Base64

/**
 * Fornece o par RSA que assina/valida os tokens.
 * Em produção as chaves vêm de variável de ambiente (PEM), nunca do repositório.
 * Em dev/test, sem chaves configuradas, gera um par efêmero (tokens deixam de valer ao reiniciar).
 */
@Component
class RsaKeyProvider(
    properties: AuthProperties,
    environment: Environment
) {
    private val log = LoggerFactory.getLogger(javaClass)

    val keyPair: KeyPair = load(properties.rsa, environment)

    val publicKey: RSAPublicKey get() = keyPair.public as RSAPublicKey
    val privateKey: RSAPrivateKey get() = keyPair.private as RSAPrivateKey

    private fun load(rsa: AuthProperties.Rsa, environment: Environment): KeyPair {
        if (rsa.privateKey.isNotBlank() && rsa.publicKey.isNotBlank()) {
            return KeyPair(parsePublic(rsa.publicKey), parsePrivate(rsa.privateKey))
        }
        check(environment.acceptsProfiles(Profiles.of("dev", "test"))) {
            "AUTH_RSA_PRIVATE_KEY e AUTH_RSA_PUBLIC_KEY são obrigatórias fora de dev/test"
        }
        log.warn("Sem chaves RSA configuradas: gerando par efêmero (somente dev/test).")
        return KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()
    }

    companion object {
        fun parsePublic(pem: String): RSAPublicKey =
            KeyFactory.getInstance("RSA").generatePublic(X509EncodedKeySpec(decode(pem))) as RSAPublicKey

        fun parsePrivate(pem: String): RSAPrivateKey =
            KeyFactory.getInstance("RSA").generatePrivate(PKCS8EncodedKeySpec(decode(pem))) as RSAPrivateKey

        /** Aceita PEM com quebras de linha reais ou `\n` literais (comum em variáveis de ambiente). */
        private fun decode(pem: String): ByteArray {
            val body = pem.replace("\\n", "\n")
                .lines()
                .filterNot { it.startsWith("-----") }
                .joinToString("") { it.trim() }
            return Base64.getDecoder().decode(body)
        }
    }
}

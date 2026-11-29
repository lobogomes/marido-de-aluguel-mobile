package com.maridodealuguel.payment

import org.slf4j.LoggerFactory
import org.springframework.core.env.Environment
import org.springframework.core.env.Profiles
import org.springframework.stereotype.Component
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * Cifra AES-256-GCM para os tokens do Mercado Pago dos prestadores (quem tem o token movimenta
 * a conta do prestador) e para o `state` do OAuth. O GCM também garante que o texto não foi alterado.
 *
 * Em produção a chave vem de `MP_TOKEN_ENCRYPTION_KEY` (32 bytes em Base64; gere com
 * `openssl rand -base64 32`). Em dev/test, sem chave, usa uma efêmera: as contas conectadas
 * deixam de valer ao reiniciar e o prestador precisa conectar de novo.
 */
@Component
class TokenCipher(properties: MercadoPagoProperties, environment: Environment) {

    private val log = LoggerFactory.getLogger(javaClass)
    private val random = SecureRandom()
    private val key: SecretKey = load(properties.tokenEncryptionKey, environment)

    fun encrypt(plain: String): String {
        val iv = ByteArray(IV_BYTES).also(random::nextBytes)
        val cipher = Cipher.getInstance(TRANSFORMATION).apply { init(Cipher.ENCRYPT_MODE, key, GCMParameterSpec(TAG_BITS, iv)) }
        val encrypted = cipher.doFinal(plain.toByteArray(Charsets.UTF_8))
        return Base64.getUrlEncoder().withoutPadding().encodeToString(iv + encrypted)
    }

    /** `null` quando o texto foi adulterado, cifrado com outra chave ou não é Base64 válido. */
    fun decrypt(encoded: String): String? = try {
        val bytes = Base64.getUrlDecoder().decode(encoded)
        val cipher = Cipher.getInstance(TRANSFORMATION).apply {
            init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(TAG_BITS, bytes, 0, IV_BYTES))
        }
        String(cipher.doFinal(bytes, IV_BYTES, bytes.size - IV_BYTES), Charsets.UTF_8)
    } catch (e: Exception) {
        null
    }

    private fun load(configured: String, environment: Environment): SecretKey {
        if (configured.isNotBlank()) {
            val bytes = Base64.getDecoder().decode(configured.trim())
            require(bytes.size == 32) { "MP_TOKEN_ENCRYPTION_KEY precisa ter 32 bytes (Base64 de 44 caracteres)" }
            return SecretKeySpec(bytes, "AES")
        }
        check(environment.acceptsProfiles(Profiles.of("dev", "test"))) {
            "MP_TOKEN_ENCRYPTION_KEY é obrigatória fora de dev/test"
        }
        log.warn("Sem MP_TOKEN_ENCRYPTION_KEY: usando chave efêmera (somente dev/test).")
        return KeyGenerator.getInstance("AES").apply { init(256) }.generateKey()
    }

    private companion object {
        const val TRANSFORMATION = "AES/GCM/NoPadding"
        const val IV_BYTES = 12
        const val TAG_BITS = 128
    }
}

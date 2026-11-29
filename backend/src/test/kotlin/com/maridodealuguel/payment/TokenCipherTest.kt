package com.maridodealuguel.payment

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.mock.env.MockEnvironment
import java.util.Base64

class TokenCipherTest {

    private val key = Base64.getEncoder().encodeToString(ByteArray(32) { it.toByte() })
    private val prod = MockEnvironment().apply { setActiveProfiles("prod") }
    private val cipher = TokenCipher(MercadoPagoProperties(tokenEncryptionKey = key), prod)

    @Test
    fun `cifra e decifra, com IV diferente a cada vez`() {
        val a = cipher.encrypt("APP_USR-segredo")
        val b = cipher.encrypt("APP_USR-segredo")

        assertNotEquals(a, b)
        assertEquals("APP_USR-segredo", cipher.decrypt(a))
    }

    @Test
    fun `texto adulterado ou de outra chave nao decifra`() {
        val encrypted = cipher.encrypt("APP_USR-segredo")
        val other = TokenCipher(
            MercadoPagoProperties(tokenEncryptionKey = Base64.getEncoder().encodeToString(ByteArray(32))),
            prod
        )

        assertNull(cipher.decrypt(encrypted.dropLast(3) + "AAA"))
        assertNull(other.decrypt(encrypted))
        assertNull(cipher.decrypt("não é base64"))
    }

    @Test
    fun `fora de dev ou test a chave e obrigatoria`() {
        assertThrows<IllegalStateException> { TokenCipher(MercadoPagoProperties(), prod) }
    }

    @Test
    fun `chave com tamanho errado e recusada`() {
        assertThrows<IllegalArgumentException> {
            TokenCipher(MercadoPagoProperties(tokenEncryptionKey = Base64.getEncoder().encodeToString(ByteArray(16))), prod)
        }
    }
}

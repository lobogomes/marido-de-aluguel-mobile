package com.maridodealuguel.auth

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.springframework.mock.env.MockEnvironment
import java.security.KeyPairGenerator
import java.util.Base64

class RsaKeyProviderTest {

    private fun env(profile: String) = MockEnvironment().apply { setActiveProfiles(profile) }

    /** PEM com quebras reais; `literalBreaks` simula variável de ambiente com `\n` escrito como texto. */
    private fun pem(label: String, der: ByteArray, literalBreaks: Boolean = false): String {
        val body = Base64.getMimeEncoder(64, "\n".toByteArray()).encodeToString(der)
        val text = "-----BEGIN $label-----\n$body\n-----END $label-----"
        return if (literalBreaks) text.replace("\n", "\\n") else text
    }

    @Test
    fun `em dev sem chaves gera um par efemero`() {
        val provider = RsaKeyProvider(AuthProperties(), env("dev"))

        assertEquals(2048, provider.publicKey.modulus.bitLength())
    }

    @Test
    fun `fora de dev e test sem chaves falha a inicializacao`() {
        assertThrows(IllegalStateException::class.java) { RsaKeyProvider(AuthProperties(), env("prod")) }
    }

    @Test
    fun `carrega as chaves PEM configuradas, inclusive com barra-n literal`() {
        val pair = KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()
        val privatePem = pem("PRIVATE KEY", pair.private.encoded, literalBreaks = true)
        val publicPem = pem("PUBLIC KEY", pair.public.encoded)
        val properties = AuthProperties(rsa = AuthProperties.Rsa(privatePem, publicPem))

        val provider = RsaKeyProvider(properties, env("prod"))

        assertEquals(pair.public, provider.publicKey)
        assertEquals(pair.private, provider.privateKey)
    }
}

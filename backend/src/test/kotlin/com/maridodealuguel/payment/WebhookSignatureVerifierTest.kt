package com.maridodealuguel.payment

import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class WebhookSignatureVerifierTest {

    private val secret = "segredo-do-webhook"
    private val verifier = WebhookSignatureVerifier(MercadoPagoProperties(webhookSecret = secret))

    private fun sign(manifest: String) = WebhookSignatureVerifier.hmacSha256Hex(secret, manifest)

    @Test
    fun `aceita assinatura valida`() {
        val v1 = sign("id:123456;request-id:req-1;ts:1700000000;")

        assertTrue(verifier.isValid("ts=1700000000,v1=$v1", "req-1", "123456"))
    }

    @Test
    fun `aceita header com espacos e data id em maiusculas`() {
        val v1 = sign("id:abc123;request-id:req-1;ts:1700000000;")

        assertTrue(verifier.isValid("ts=1700000000, v1=$v1", "req-1", "ABC123"))
    }

    @Test
    fun `sem x-request-id a parte sai do manifesto`() {
        val v1 = sign("id:123456;ts:1700000000;")

        assertTrue(verifier.isValid("ts=1700000000,v1=$v1", null, "123456"))
    }

    @Test
    fun `recusa quando o data id foi trocado`() {
        val v1 = sign("id:123456;request-id:req-1;ts:1700000000;")

        assertFalse(verifier.isValid("ts=1700000000,v1=$v1", "req-1", "999999"))
    }

    @Test
    fun `recusa assinatura feita com outro segredo`() {
        val v1 = WebhookSignatureVerifier.hmacSha256Hex("outro", "id:123456;request-id:req-1;ts:1700000000;")

        assertFalse(verifier.isValid("ts=1700000000,v1=$v1", "req-1", "123456"))
    }

    @Test
    fun `recusa header ausente ou malformado`() {
        assertFalse(verifier.isValid(null, "req-1", "123456"))
        assertFalse(verifier.isValid("lixo", "req-1", "123456"))
        assertFalse(verifier.isValid("ts=1700000000", "req-1", "123456"))
    }

    @Test
    fun `sem segredo configurado recusa tudo`() {
        val semSegredo = WebhookSignatureVerifier(MercadoPagoProperties(webhookSecret = ""))
        val v1 = sign("id:123456;ts:1700000000;")

        assertFalse(semSegredo.isValid("ts=1700000000,v1=$v1", null, "123456"))
    }
}

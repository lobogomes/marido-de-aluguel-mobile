package com.maridodealuguel.payment

import org.slf4j.LoggerFactory
import org.springframework.stereotype.Component
import java.security.MessageDigest
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * Valida o header `x-signature` dos webhooks do Mercado Pago.
 *
 * Formato: `x-signature: ts=<timestamp>,v1=<hmac>`, onde `hmac` é o HMAC-SHA256 (hex) do manifesto
 * `id:<data.id>;request-id:<x-request-id>;ts:<ts>;` com a assinatura secreta do webhook.
 * Partes ausentes (ex.: sem `x-request-id`) saem do manifesto, como manda a documentação do MP.
 */
@Component
class WebhookSignatureVerifier(private val properties: MercadoPagoProperties) {

    private val logger = LoggerFactory.getLogger(WebhookSignatureVerifier::class.java)

    fun isValid(signatureHeader: String?, requestId: String?, dataId: String?): Boolean {
        if (properties.webhookSecret.isBlank()) {
            logger.warn("MP_WEBHOOK_SECRET não configurado: webhook recusado")
            return false
        }
        if (signatureHeader.isNullOrBlank()) return false

        val parts = signatureHeader.split(",")
            .mapNotNull { part ->
                val (key, value) = part.split("=", limit = 2).takeIf { it.size == 2 } ?: return@mapNotNull null
                key.trim() to value.trim()
            }
            .toMap()
        val ts = parts["ts"] ?: return false
        val received = parts["v1"] ?: return false

        val manifest = buildString {
            if (!dataId.isNullOrBlank()) append("id:${dataId.lowercase()};")
            if (!requestId.isNullOrBlank()) append("request-id:$requestId;")
            append("ts:$ts;")
        }

        val expected = hmacSha256Hex(properties.webhookSecret, manifest)
        return MessageDigest.isEqual(expected.toByteArray(), received.lowercase().toByteArray())
    }

    companion object {
        fun hmacSha256Hex(secret: String, message: String): String {
            val mac = Mac.getInstance("HmacSHA256")
            mac.init(SecretKeySpec(secret.toByteArray(), "HmacSHA256"))
            return mac.doFinal(message.toByteArray()).joinToString("") { "%02x".format(it) }
        }
    }
}

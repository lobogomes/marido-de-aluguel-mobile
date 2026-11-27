package com.maridodealuguel.payment

import com.fasterxml.jackson.annotation.JsonProperty
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Component
import org.springframework.web.client.HttpClientErrorException
import org.springframework.web.client.RestClient
import java.math.BigDecimal

/** Resposta de `GET /v1/payments/{id}` (só os campos usados). */
data class MercadoPagoPayment(
    val status: String? = null,
    @param:JsonProperty("transaction_amount")
    val transactionAmount: BigDecimal? = null
)

@Component
@EnableConfigurationProperties(MercadoPagoProperties::class)
class MercadoPagoGateway(
    private val properties: MercadoPagoProperties,
    restClientBuilder: RestClient.Builder = RestClient.builder()
) : PaymentGateway {

    private val restClient = restClientBuilder.baseUrl(properties.apiUrl).build()

    override fun fetchPayment(externalId: String): GatewayPayment? {
        val payment = try {
            restClient.get()
                .uri("/v1/payments/{id}", externalId)
                .header("Authorization", "Bearer ${properties.accessToken}")
                .retrieve()
                .body(MercadoPagoPayment::class.java)
        } catch (e: HttpClientErrorException) {
            if (e.statusCode == HttpStatus.NOT_FOUND) return null
            throw e
        } ?: return null

        return GatewayPayment(status = toPaymentStatus(payment.status), amount = payment.transactionAmount)
    }

    companion object {
        /** Status do Mercado Pago → status interno. Desconhecido fica pendente (nunca aprova por engano). */
        fun toPaymentStatus(mpStatus: String?): PaymentStatus = when (mpStatus) {
            "approved" -> PaymentStatus.APPROVED
            "rejected", "cancelled" -> PaymentStatus.REJECTED
            "refunded", "charged_back" -> PaymentStatus.REFUNDED
            else -> PaymentStatus.PENDING
        }
    }
}

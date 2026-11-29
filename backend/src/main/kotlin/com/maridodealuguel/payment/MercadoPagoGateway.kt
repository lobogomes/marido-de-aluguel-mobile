package com.maridodealuguel.payment

import com.fasterxml.jackson.annotation.JsonProperty
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.stereotype.Component
import org.springframework.util.LinkedMultiValueMap
import org.springframework.web.client.HttpClientErrorException
import org.springframework.web.client.RestClient
import java.math.BigDecimal
import java.time.format.DateTimeFormatter
import java.util.UUID

/** Resposta de `GET /v1/payments/{id}` e `POST /v1/payments` (só os campos usados). */
data class MercadoPagoPayment(
    val id: Long? = null,
    val status: String? = null,
    @param:JsonProperty("transaction_amount")
    val transactionAmount: BigDecimal? = null,
    @param:JsonProperty("external_reference")
    val externalReference: String? = null,
    @param:JsonProperty("point_of_interaction")
    val pointOfInteraction: PointOfInteraction? = null
) {
    data class PointOfInteraction(
        @param:JsonProperty("transaction_data")
        val transactionData: TransactionData? = null
    )

    data class TransactionData(
        @param:JsonProperty("qr_code")
        val qrCode: String? = null,
        @param:JsonProperty("qr_code_base64")
        val qrCodeBase64: String? = null
    )
}

/** Resposta de `POST /checkout/preferences`. */
data class MercadoPagoPreference(
    val id: String? = null,
    @param:JsonProperty("init_point")
    val initPoint: String? = null,
    @param:JsonProperty("sandbox_init_point")
    val sandboxInitPoint: String? = null
)

/** Resposta de `POST /oauth/token`. */
data class MercadoPagoOAuthToken(
    @param:JsonProperty("access_token")
    val accessToken: String? = null,
    @param:JsonProperty("refresh_token")
    val refreshToken: String? = null,
    @param:JsonProperty("user_id")
    val userId: Long? = null,
    @param:JsonProperty("expires_in")
    val expiresIn: Long? = null,
    @param:JsonProperty("live_mode")
    val liveMode: Boolean? = null
)

class MercadoPagoException(message: String) : RuntimeException(message)

@Component
@EnableConfigurationProperties(MercadoPagoProperties::class)
class MercadoPagoGateway(
    private val properties: MercadoPagoProperties,
    restClientBuilder: RestClient.Builder = RestClient.builder()
) : PaymentGateway, SellerOAuthGateway {

    private val restClient = restClientBuilder.baseUrl(properties.apiUrl).build()

    override fun fetchPayment(externalId: String, sellerAccessToken: String): GatewayPayment? {
        val payment = try {
            restClient.get()
                .uri("/v1/payments/{id}", externalId)
                .header("Authorization", "Bearer $sellerAccessToken")
                .retrieve()
                .body(MercadoPagoPayment::class.java)
        } catch (e: HttpClientErrorException) {
            if (e.statusCode == HttpStatus.NOT_FOUND) return null
            throw e
        } ?: return null

        return GatewayPayment(
            status = toPaymentStatus(payment.status),
            amount = payment.transactionAmount,
            externalReference = payment.externalReference
        )
    }

    /** Pix com split: `application_fee` vai para o marketplace, o resto para o prestador. */
    override fun createPix(request: ChargeRequest, sellerAccessToken: String): PixCharge {
        val body = mapOf(
            "transaction_amount" to request.amount,
            "description" to request.description,
            "payment_method_id" to "pix",
            "payer" to mapOf("email" to request.payerEmail),
            "application_fee" to request.platformFee,
            "external_reference" to request.reference,
            "notification_url" to request.notificationUrl,
            "date_of_expiration" to request.expiresAt.format(MP_DATE)
        )
        val payment = restClient.post()
            .uri("/v1/payments")
            .header("Authorization", "Bearer $sellerAccessToken")
            .header("X-Idempotency-Key", UUID.randomUUID().toString())
            .contentType(MediaType.APPLICATION_JSON)
            .body(body)
            .retrieve()
            .body(MercadoPagoPayment::class.java)
            ?: throw MercadoPagoException("Empty response creating Pix payment")

        val data = payment.pointOfInteraction?.transactionData
        return PixCharge(
            externalId = payment.id?.toString() ?: throw MercadoPagoException("Pix payment without id"),
            status = toPaymentStatus(payment.status),
            qrCode = data?.qrCode,
            qrCodeBase64 = data?.qrCodeBase64
        )
    }

    /** Checkout Pro com split: `marketplace_fee` vai para o marketplace. Boleto fica de fora. */
    override fun createCheckout(request: ChargeRequest, sellerAccessToken: String): CheckoutCharge {
        val returnUrl = properties.checkoutReturnUrl
        val body = mapOf(
            "items" to listOf(
                mapOf(
                    "id" to request.reference,
                    "title" to request.description,
                    "quantity" to 1,
                    "currency_id" to "BRL",
                    "unit_price" to request.amount
                )
            ),
            "payer" to mapOf("email" to request.payerEmail),
            "marketplace_fee" to request.platformFee,
            "external_reference" to request.reference,
            "notification_url" to request.notificationUrl,
            "back_urls" to mapOf(
                "success" to "$returnUrl?status=approved",
                "pending" to "$returnUrl?status=pending",
                "failure" to "$returnUrl?status=failure"
            ),
            "auto_return" to "approved",
            "payment_methods" to mapOf("excluded_payment_types" to listOf(mapOf("id" to "ticket"))),
            "expires" to true,
            "expiration_date_to" to request.expiresAt.format(MP_DATE)
        )
        val preference = restClient.post()
            .uri("/checkout/preferences")
            .header("Authorization", "Bearer $sellerAccessToken")
            .contentType(MediaType.APPLICATION_JSON)
            .body(body)
            .retrieve()
            .body(MercadoPagoPreference::class.java)
            ?: throw MercadoPagoException("Empty response creating checkout preference")

        val url = (if (properties.sandbox) preference.sandboxInitPoint else preference.initPoint)
            ?: preference.initPoint
            ?: throw MercadoPagoException("Checkout preference without init_point")
        return CheckoutCharge(
            preferenceId = preference.id ?: throw MercadoPagoException("Checkout preference without id"),
            checkoutUrl = url
        )
    }

    override fun cancelPayment(externalId: String, sellerAccessToken: String): PaymentStatus? = try {
        val payment = restClient.put()
            .uri("/v1/payments/{id}", externalId)
            .header("Authorization", "Bearer $sellerAccessToken")
            .contentType(MediaType.APPLICATION_JSON)
            .body(mapOf("status" to "cancelled"))
            .retrieve()
            .body(MercadoPagoPayment::class.java)
        toPaymentStatus(payment?.status)
    } catch (e: HttpClientErrorException) {
        // Ex.: já foi pago e não pode mais ser cancelado; o status real decide.
        fetchPayment(externalId, sellerAccessToken)?.status
    }

    override fun exchangeCode(code: String, redirectUri: String): SellerTokens = requestToken(
        "grant_type" to "authorization_code",
        "code" to code,
        "redirect_uri" to redirectUri
    )

    override fun refresh(refreshToken: String): SellerTokens = requestToken(
        "grant_type" to "refresh_token",
        "refresh_token" to refreshToken
    )

    private fun requestToken(vararg params: Pair<String, String>): SellerTokens {
        val form = LinkedMultiValueMap<String, String>().apply {
            add("client_id", properties.clientId)
            add("client_secret", properties.clientSecret)
            params.forEach { (k, v) -> add(k, v) }
        }
        val token = restClient.post()
            .uri("/oauth/token")
            .contentType(MediaType.APPLICATION_FORM_URLENCODED)
            .body(form)
            .retrieve()
            .body(MercadoPagoOAuthToken::class.java)
            ?: throw MercadoPagoException("Empty OAuth token response")

        return SellerTokens(
            accessToken = token.accessToken ?: throw MercadoPagoException("OAuth response without access_token"),
            refreshToken = token.refreshToken ?: throw MercadoPagoException("OAuth response without refresh_token"),
            userId = token.userId?.toString() ?: throw MercadoPagoException("OAuth response without user_id"),
            expiresInSeconds = token.expiresIn ?: DEFAULT_TOKEN_TTL_SECONDS,
            liveMode = token.liveMode ?: false
        )
    }

    companion object {
        /** O MP exige data com milissegundos e fuso, ex.: `2026-12-01T14:30:00.000-03:00`. */
        private val MP_DATE: DateTimeFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSSXXX")

        /** Tokens de vendedor valem 180 dias quando o MP não informa. */
        private const val DEFAULT_TOKEN_TTL_SECONDS = 15_552_000L

        /** Status do Mercado Pago → status interno. Desconhecido fica pendente (nunca aprova por engano). */
        fun toPaymentStatus(mpStatus: String?): PaymentStatus = when (mpStatus) {
            "approved" -> PaymentStatus.APPROVED
            "rejected", "cancelled" -> PaymentStatus.REJECTED
            "refunded", "charged_back" -> PaymentStatus.REFUNDED
            else -> PaymentStatus.PENDING
        }
    }
}

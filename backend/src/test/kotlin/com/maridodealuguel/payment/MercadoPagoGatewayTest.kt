package com.maridodealuguel.payment

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.test.web.client.MockRestServiceServer
import org.springframework.test.web.client.match.MockRestRequestMatchers.content
import org.springframework.test.web.client.match.MockRestRequestMatchers.header
import org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath
import org.springframework.test.web.client.match.MockRestRequestMatchers.method
import org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo
import org.springframework.test.web.client.response.MockRestResponseCreators.withStatus
import org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess
import org.springframework.web.client.RestClient
import java.math.BigDecimal
import java.time.OffsetDateTime
import org.hamcrest.Matchers.containsString
import org.hamcrest.Matchers.notNullValue

class MercadoPagoGatewayTest {

    private val builder = RestClient.builder()
    private val server = MockRestServiceServer.bindTo(builder).build()
    private val gateway = MercadoPagoGateway(
        MercadoPagoProperties(
            apiUrl = "https://mp.test",
            clientId = "APP_ID",
            clientSecret = "APP_SECRET",
            publicBaseUrl = "https://api.test",
            sandbox = true
        ),
        builder
    )

    private val charge = ChargeRequest(
        reference = "pay-1",
        description = "Trocar chuveiro",
        amount = BigDecimal("150.00"),
        platformFee = BigDecimal("7.50"),
        payerEmail = "cliente@email.com",
        notificationUrl = "https://api.test/api/payments/webhook?ref=pay-1",
        expiresAt = OffsetDateTime.parse("2026-12-01T12:30:00-03:00")
    )

    @Test
    fun `consulta o pagamento com o token do prestador e converte o status`() {
        server.expect(requestTo("https://mp.test/v1/payments/123"))
            .andExpect(method(HttpMethod.GET))
            .andExpect(header("Authorization", "Bearer SELLER"))
            .andRespond(
                withSuccess(
                    """{"id":123,"status":"approved","transaction_amount":150.5,"external_reference":"pay-1"}""",
                    MediaType.APPLICATION_JSON
                )
            )

        val result = gateway.fetchPayment("123", "SELLER")

        assertEquals(GatewayPayment(PaymentStatus.APPROVED, BigDecimal("150.5"), "pay-1"), result)
        server.verify()
    }

    @Test
    fun `pagamento inexistente devolve null`() {
        server.expect(requestTo("https://mp.test/v1/payments/999")).andRespond(withStatus(HttpStatus.NOT_FOUND))

        assertNull(gateway.fetchPayment("999", "SELLER"))
    }

    @Test
    fun `pix vai com application_fee, referencia e expiracao e devolve o QR`() {
        server.expect(requestTo("https://mp.test/v1/payments"))
            .andExpect(method(HttpMethod.POST))
            .andExpect(header("Authorization", "Bearer SELLER"))
            .andExpect(header("X-Idempotency-Key", notNullValue()))
            .andExpect(jsonPath("$.payment_method_id").value("pix"))
            .andExpect(jsonPath("$.transaction_amount").value(150.00))
            .andExpect(jsonPath("$.application_fee").value(7.50))
            .andExpect(jsonPath("$.external_reference").value("pay-1"))
            .andExpect(jsonPath("$.payer.email").value("cliente@email.com"))
            .andExpect(jsonPath("$.date_of_expiration").value("2026-12-01T12:30:00.000-03:00"))
            .andRespond(
                withSuccess(
                    """{"id":555,"status":"pending","point_of_interaction":{"transaction_data":
                       {"qr_code":"00020126...","qr_code_base64":"iVBOR..."}}}""",
                    MediaType.APPLICATION_JSON
                )
            )

        val pix = gateway.createPix(charge, "SELLER")

        assertEquals(PixCharge("555", PaymentStatus.PENDING, "00020126...", "iVBOR..."), pix)
        server.verify()
    }

    @Test
    fun `checkout pro vai com marketplace_fee, sem boleto, e usa o link de sandbox`() {
        server.expect(requestTo("https://mp.test/checkout/preferences"))
            .andExpect(method(HttpMethod.POST))
            .andExpect(header("Authorization", "Bearer SELLER"))
            .andExpect(jsonPath("$.marketplace_fee").value(7.50))
            .andExpect(jsonPath("$.items[0].unit_price").value(150.00))
            .andExpect(jsonPath("$.items[0].currency_id").value("BRL"))
            .andExpect(jsonPath("$.external_reference").value("pay-1"))
            .andExpect(jsonPath("$.payment_methods.excluded_payment_types[0].id").value("ticket"))
            .andExpect(jsonPath("$.back_urls.success").value("https://api.test/api/public/mercadopago/return?status=approved"))
            .andRespond(
                withSuccess(
                    """{"id":"pref-1","init_point":"https://mp/prod","sandbox_init_point":"https://mp/sandbox"}""",
                    MediaType.APPLICATION_JSON
                )
            )

        val checkout = gateway.createCheckout(charge, "SELLER")

        assertEquals(CheckoutCharge("pref-1", "https://mp/sandbox"), checkout)
        server.verify()
    }

    @Test
    fun `cancelar pix ja pago devolve o status real`() {
        server.expect(requestTo("https://mp.test/v1/payments/555"))
            .andExpect(method(HttpMethod.PUT))
            .andRespond(withStatus(HttpStatus.BAD_REQUEST))
        server.expect(requestTo("https://mp.test/v1/payments/555"))
            .andExpect(method(HttpMethod.GET))
            .andRespond(withSuccess("""{"id":555,"status":"approved"}""", MediaType.APPLICATION_JSON))

        assertEquals(PaymentStatus.APPROVED, gateway.cancelPayment("555", "SELLER"))
    }

    @Test
    fun `troca o code do OAuth pelos tokens do prestador`() {
        server.expect(requestTo("https://mp.test/oauth/token"))
            .andExpect(method(HttpMethod.POST))
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_FORM_URLENCODED))
            .andExpect(content().string(containsString("grant_type=authorization_code")))
            .andExpect(content().string(containsString("client_secret=APP_SECRET")))
            .andExpect(content().string(containsString("code=TG-123")))
            .andRespond(
                withSuccess(
                    """{"access_token":"APP_USR-seller","refresh_token":"TG-refresh","user_id":42,
                       "expires_in":15552000,"live_mode":false}""",
                    MediaType.APPLICATION_JSON
                )
            )

        val tokens = gateway.exchangeCode("TG-123", "https://api.test/cb")

        assertEquals(SellerTokens("APP_USR-seller", "TG-refresh", "42", 15552000, false), tokens)
    }

    @Test
    fun `converte os status do Mercado Pago`() {
        assertEquals(PaymentStatus.APPROVED, MercadoPagoGateway.toPaymentStatus("approved"))
        assertEquals(PaymentStatus.REJECTED, MercadoPagoGateway.toPaymentStatus("rejected"))
        assertEquals(PaymentStatus.REJECTED, MercadoPagoGateway.toPaymentStatus("cancelled"))
        assertEquals(PaymentStatus.REFUNDED, MercadoPagoGateway.toPaymentStatus("refunded"))
        assertEquals(PaymentStatus.REFUNDED, MercadoPagoGateway.toPaymentStatus("charged_back"))
        assertEquals(PaymentStatus.PENDING, MercadoPagoGateway.toPaymentStatus("in_process"))
        assertEquals(PaymentStatus.PENDING, MercadoPagoGateway.toPaymentStatus(null))
    }
}

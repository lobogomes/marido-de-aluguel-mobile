package com.maridodealuguel.payment

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.test.web.client.MockRestServiceServer
import org.springframework.test.web.client.match.MockRestRequestMatchers.header
import org.springframework.test.web.client.match.MockRestRequestMatchers.method
import org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo
import org.springframework.test.web.client.response.MockRestResponseCreators.withStatus
import org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess
import org.springframework.web.client.RestClient
import java.math.BigDecimal

class MercadoPagoGatewayTest {

    private val builder = RestClient.builder()
    private val server = MockRestServiceServer.bindTo(builder).build()
    private val gateway = MercadoPagoGateway(
        MercadoPagoProperties(apiUrl = "https://mp.test", accessToken = "TOKEN"),
        builder
    )

    @Test
    fun `consulta o pagamento com o access token e converte o status`() {
        server.expect(requestTo("https://mp.test/v1/payments/123"))
            .andExpect(method(HttpMethod.GET))
            .andExpect(header("Authorization", "Bearer TOKEN"))
            .andRespond(
                withSuccess("""{"id":123,"status":"approved","transaction_amount":150.5}""", MediaType.APPLICATION_JSON)
            )

        val result = gateway.fetchPayment("123")

        assertEquals(GatewayPayment(PaymentStatus.APPROVED, BigDecimal("150.5")), result)
        server.verify()
    }

    @Test
    fun `pagamento inexistente devolve null`() {
        server.expect(requestTo("https://mp.test/v1/payments/999")).andRespond(withStatus(HttpStatus.NOT_FOUND))

        assertNull(gateway.fetchPayment("999"))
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

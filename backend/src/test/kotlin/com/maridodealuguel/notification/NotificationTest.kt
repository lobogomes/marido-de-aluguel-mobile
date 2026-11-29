package com.maridodealuguel.notification

import com.maridodealuguel.common.ApiException
import com.maridodealuguel.testing.Fixtures
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.test.web.client.MockRestServiceServer
import org.springframework.test.web.client.match.MockRestRequestMatchers.header
import org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath
import org.springframework.test.web.client.match.MockRestRequestMatchers.method
import org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo
import org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess
import org.springframework.web.client.RestClient
import org.thymeleaf.spring6.SpringTemplateEngine
import org.thymeleaf.templateresolver.ClassLoaderTemplateResolver
import java.math.BigDecimal
import java.time.Clock
import java.time.LocalDate
import java.time.LocalTime
import java.util.Optional

class NotificationMessagesTest {

    private val booking = NotificationMessages.BookingInfo(
        bookingId = "b1",
        service = "Trocar chuveiro",
        clientName = "Ana",
        providerName = "Carlos",
        date = LocalDate.of(2026, 12, 1),
        time = LocalTime.of(14, 30),
        finalPrice = BigDecimal("180.00")
    )

    @Test
    fun `novo pedido vai para os pedidos do prestador, com e-mail`() {
        val n = NotificationMessages.newBooking(booking)

        assertEquals("Novo pedido: Trocar chuveiro", n.push.title)
        assertTrue(n.push.body.contains("Ana pediu Trocar chuveiro para 01/12 às 14:30"))
        assertEquals(mapOf("type" to "NEW_BOOKING", "screen" to "pedidos", "bookingId" to "b1"), n.push.data)
        assertTrue(n.email != null)
    }

    @Test
    fun `concluido leva o cliente a pagar, com valor em reais`() {
        val n = NotificationMessages.statusForClient(booking, "COMPLETED")!!

        assertEquals("pagamento", n.push.data["screen"])
        assertTrue(n.push.body.contains("R$ 180,00"), n.push.body)
    }

    @Test
    fun `confirmacao so por push e pendente nao avisa`() {
        assertNull(NotificationMessages.statusForClient(booking, "CONFIRMED")!!.email)
        assertNull(NotificationMessages.statusForClient(booking, "PENDING"))
    }

    @Test
    fun `prestador ve quanto recebe descontada a taxa`() {
        val n = NotificationMessages.paymentReceivedForProvider(booking, BigDecimal("180.00"), BigDecimal("9.00"))

        assertTrue(n.push.body.contains("R$ 171,00"), n.push.body)
        assertEquals(listOf("Valor pago: R$ 180,00", "Taxa da plataforma: R$ 9,00", "Você recebe: R$ 171,00"), n.email!!.details)
    }

    @Test
    fun `agenda sem data fica a combinar`() {
        assertEquals("data a combinar", NotificationMessages.schedule(null, null))
        assertEquals("01/12, horário a combinar", NotificationMessages.schedule(LocalDate.of(2026, 12, 1), null))
    }

    @Test
    fun `avaliacao mostra as estrelas e corta comentario longo`() {
        val n = NotificationMessages.newReview("Pia", "Ana", 4, "x".repeat(300))

        assertEquals("Nova avaliação ★★★★☆", n.push.title)
        assertTrue(n.push.body.length < 140)
    }
}

class DeviceServiceTest {

    private val repository = mockk<DeviceTokenRepository>()
    private val service = DeviceService(repository, Clock.systemDefaultZone())
    private val token = "ExponentPushToken[abc123]"

    init {
        every { repository.save(any()) } answers { firstArg() }
    }

    @Test
    fun `registra token novo`() {
        val user = Fixtures.user()
        every { repository.findById(token) } returns Optional.empty()
        val saved = slot<DeviceToken>()
        every { repository.save(capture(saved)) } answers { firstArg() }

        service.register(user.id, token, "android")

        assertEquals(user.id, saved.captured.userId)
    }

    @Test
    fun `token de outra conta passa para quem entrou agora no aparelho`() {
        val before = Fixtures.user()
        val now = Fixtures.user()
        val device = DeviceToken(token = token, userId = before.id, platform = "ios")
        every { repository.findById(token) } returns Optional.of(device)

        service.register(now.id, token, "ios")

        assertEquals(now.id, device.userId)
    }

    @Test
    fun `token que nao e do Expo e recusado`() {
        assertThrows<ApiException> { service.register(Fixtures.user().id, "qualquer-coisa", "android") }
        assertTrue(DeviceService.isExpoToken("ExpoPushToken[x]"))
        assertFalse(DeviceService.isExpoToken("ExponentPushToken[]"))
    }

    @Test
    fun `nao apaga o aparelho de outra conta`() {
        val device = DeviceToken(token = token, userId = Fixtures.user().id, platform = "ios")
        every { repository.findById(token) } returns Optional.of(device)

        service.unregister(Fixtures.user().id, token)

        verify(exactly = 0) { repository.delete(any()) }
    }
}

class NotificationServiceTest {

    private val devices = mockk<DeviceService>(relaxed = true)
    private val push = mockk<PushGateway>()
    private val email = mockk<EmailSender>(relaxed = true)
    private val service = NotificationService(devices, push, email, NotificationProperties())
    private val user = Fixtures.user()
    private val message = Notification(PushMessage("t", "b"), EmailMessage("s", "t", "m"))

    @Test
    fun `envia push para todos os aparelhos e apaga os que nao existem mais`() {
        every { devices.tokensOf(user.id) } returns listOf("A", "B")
        every { push.send(listOf("A", "B"), message.push) } returns setOf("B")

        service.notify(user, message)

        verify { devices.removeInvalid(setOf("B")) }
        verify { email.send(user.email, user.name, message.email!!) }
    }

    @Test
    fun `falha no push nao impede o e-mail nem derruba a chamada`() {
        every { devices.tokensOf(user.id) } returns listOf("A")
        every { push.send(any(), any()) } throws RuntimeException("Expo fora do ar")

        service.notify(user, message)

        verify { email.send(any(), any(), any()) }
    }

    @Test
    fun `respeita as preferencias de push e e-mail`() {
        every { devices.tokensOf(user.id) } returns listOf("A")
        user.notifyPush = false
        user.notifyEmail = false

        service.notify(user, message)

        verify(exactly = 0) { push.send(any(), any()) }
        verify(exactly = 0) { email.send(any(), any(), any()) }
        user.notifyPush = true
        user.notifyEmail = true
    }

    @Test
    fun `sem aparelho registrado nao chama o Expo`() {
        every { devices.tokensOf(user.id) } returns emptyList()

        service.notify(user, message.copy(email = null))

        verify(exactly = 0) { push.send(any(), any()) }
    }
}

class ExpoPushGatewayTest {

    private val builder = RestClient.builder()
    private val server = MockRestServiceServer.bindTo(builder).build()
    private val gateway = ExpoPushGateway(
        NotificationProperties(push = NotificationProperties.Push(expoUrl = "https://expo.test/send", expoAccessToken = "EXPO")),
        builder
    )

    @Test
    fun `envia em lote e devolve os tokens nao registrados`() {
        server.expect(requestTo("https://expo.test/send"))
            .andExpect(method(HttpMethod.POST))
            .andExpect(header("Authorization", "Bearer EXPO"))
            .andExpect(jsonPath("$[0].to").value("ExponentPushToken[a]"))
            .andExpect(jsonPath("$[0].title").value("Pedido confirmado"))
            .andExpect(jsonPath("$[0].data.screen").value("agendamentos"))
            .andRespond(
                withSuccess(
                    """{"data":[{"status":"ok","id":"1"},
                       {"status":"error","message":"not registered","details":{"error":"DeviceNotRegistered"}}]}""",
                    MediaType.APPLICATION_JSON
                )
            )

        val invalid = gateway.send(
            listOf("ExponentPushToken[a]", "ExponentPushToken[b]"),
            PushMessage("Pedido confirmado", "ok", mapOf("screen" to "agendamentos"))
        )

        assertEquals(setOf("ExponentPushToken[b]"), invalid)
        server.verify()
    }
}

class SmtpEmailSenderTest {

    // O mesmo motor do app (SpEL); o TemplateEngine puro exigiria OGNL.
    private val engine = SpringTemplateEngine().apply {
        setTemplateResolver(ClassLoaderTemplateResolver().apply {
            prefix = "templates/"
            suffix = ".html"
            characterEncoding = "UTF-8"
        })
    }
    private val sender = SmtpEmailSender(mockk(), engine, NotificationProperties())

    @Test
    fun `template usa o primeiro nome e escapa o que o usuario digitou`() {
        val html = sender.render(
            "Ana Souza",
            EmailMessage("s", "Pagamento confirmado", "Serviço <script>alert(1)</script>", listOf("Valor: R$ 10,00"))
        )

        assertTrue(html.contains("Olá, <span>Ana</span>!"), html)
        assertTrue(html.contains("Pagamento confirmado"))
        assertTrue(html.contains("Valor: R$ 10,00"))
        assertFalse(html.contains("<script>"))
    }

    @Test
    fun `e-mail desligado nao chama o servidor SMTP`() {
        val mail = mockk<org.springframework.mail.javamail.JavaMailSender>()
        SmtpEmailSender(mail, engine, NotificationProperties()).send("a@b.com", "Ana", EmailMessage("s", "t", "m"))

        verify(exactly = 0) { mail.createMimeMessage() }
    }
}

package com.maridodealuguel.notification

import com.fasterxml.jackson.annotation.JsonProperty
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.http.MediaType
import org.springframework.stereotype.Component
import org.springframework.web.client.RestClient

/** Configuração das notificações (`app.notifications.*`). */
@ConfigurationProperties(prefix = "app.notifications")
data class NotificationProperties(
    val push: Push = Push(),
    val email: Email = Email()
) {
    data class Push(
        val enabled: Boolean = true,
        val expoUrl: String = "https://exp.host/--/api/v2/push/send",
        /** Opcional: só se o "Enhanced security for push" estiver ligado no projeto Expo. */
        val expoAccessToken: String = ""
    )

    data class Email(
        /** Sem SMTP configurado, fica desligado e o e-mail só vai para o log. */
        val enabled: Boolean = false,
        val from: String = "Marido de Aluguel <nao-responda@maridodealuguel.com.br>"
    )
}

/** Uma notificação push: o que aparece no aparelho e os dados para o app abrir a tela certa. */
data class PushMessage(
    val title: String,
    val body: String,
    val data: Map<String, String> = emptyMap()
)

/** Envio de push. Hoje a implementação é o Expo Push Service (entrega via FCM no Android e APNs no iOS). */
interface PushGateway {
    /** Devolve os tokens que não valem mais (app desinstalado etc.), para apagar. */
    fun send(tokens: List<String>, message: PushMessage): Set<String>
}

/** Resposta do Expo: um ticket por mensagem, na mesma ordem do envio. */
data class ExpoPushResponse(val data: List<ExpoTicket>? = null)

data class ExpoTicket(
    val status: String? = null,
    val message: String? = null,
    val details: Details? = null
) {
    data class Details(@param:JsonProperty("error") val error: String? = null)
}

@Component
@EnableConfigurationProperties(NotificationProperties::class)
class ExpoPushGateway(
    private val properties: NotificationProperties,
    restClientBuilder: RestClient.Builder = RestClient.builder()
) : PushGateway {

    private val restClient = restClientBuilder.build()

    override fun send(tokens: List<String>, message: PushMessage): Set<String> {
        if (tokens.isEmpty()) return emptySet()
        return tokens.chunked(MAX_PER_REQUEST).flatMap { batch -> sendBatch(batch, message) }.toSet()
    }

    private fun sendBatch(tokens: List<String>, message: PushMessage): List<String> {
        val body = tokens.map { token ->
            mapOf(
                "to" to token,
                "title" to message.title,
                "body" to message.body,
                "data" to message.data,
                "sound" to "default",
                "priority" to "high",
                "channelId" to "default"
            )
        }
        val response = restClient.post()
            .uri(properties.push.expoUrl)
            .contentType(MediaType.APPLICATION_JSON)
            .accept(MediaType.APPLICATION_JSON)
            .headers { h ->
                if (properties.push.expoAccessToken.isNotBlank()) h.setBearerAuth(properties.push.expoAccessToken)
            }
            .body(body)
            .retrieve()
            .body(ExpoPushResponse::class.java)

        return response?.data.orEmpty().mapIndexedNotNull { i, ticket ->
            tokens.getOrNull(i)?.takeIf { ticket.details?.error == "DeviceNotRegistered" }
        }
    }

    private companion object {
        const val MAX_PER_REQUEST = 100
    }
}

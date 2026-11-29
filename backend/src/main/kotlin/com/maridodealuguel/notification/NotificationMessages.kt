package com.maridodealuguel.notification

import java.math.BigDecimal
import java.text.NumberFormat
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Tela que o app abre ao tocar na notificação (o app só aceita estes valores). */
enum class NotificationScreen(val value: String) {
    AGENDAMENTOS("agendamentos"),
    PAGAMENTO("pagamento"),
    PEDIDOS("pedidos"),
    SERVICOS("servicos")
}

/** O que enviar a uma pessoa: push sempre; e-mail só nos avisos importantes. */
data class Notification(
    val push: PushMessage,
    val email: EmailMessage? = null
)

/**
 * Textos das notificações, em português. Funções puras: recebem os dados já carregados
 * e montam push + e-mail. O `data` do push leva `screen` e, quando houver, `bookingId`.
 */
object NotificationMessages {

    private val BRL: NumberFormat = NumberFormat.getCurrencyInstance(Locale.forLanguageTag("pt-BR"))
    private val DAY: DateTimeFormatter = DateTimeFormatter.ofPattern("dd/MM")
    private val HOUR: DateTimeFormatter = DateTimeFormatter.ofPattern("HH:mm")

    /** Dados de um agendamento usados nos textos. */
    data class BookingInfo(
        val bookingId: String,
        val service: String,
        val clientName: String,
        val providerName: String,
        val date: LocalDate?,
        val time: LocalTime?,
        val finalPrice: BigDecimal?
    )

    fun money(value: BigDecimal): String = BRL.format(value).replace(' ', ' ')

    fun schedule(date: LocalDate?, time: LocalTime?): String = when {
        date == null -> "data a combinar"
        time == null -> "${date.format(DAY)}, horário a combinar"
        else -> "${date.format(DAY)} às ${time.format(HOUR)}"
    }

    private fun data(screen: NotificationScreen, bookingId: String? = null, type: String) =
        buildMap {
            put("type", type)
            put("screen", screen.value)
            bookingId?.let { put("bookingId", it) }
        }

    /** Para o prestador: chegou pedido. */
    fun newBooking(b: BookingInfo): Notification {
        val text = "${b.clientName} pediu ${b.service} para ${schedule(b.date, b.time)}. Abra o app para aceitar ou recusar."
        return Notification(
            push = PushMessage("Novo pedido: ${b.service}", text, data(NotificationScreen.PEDIDOS, b.bookingId, "NEW_BOOKING")),
            email = EmailMessage("Novo pedido: ${b.service}", "Você recebeu um novo pedido", text)
        )
    }

    /** Para o cliente: o prestador aceitou, começou ou concluiu. `null` quando não há o que avisar. */
    fun statusForClient(b: BookingInfo, to: String): Notification? = when (to) {
        "CONFIRMED" -> Notification(
            PushMessage(
                "Pedido confirmado",
                "${b.providerName} confirmou ${b.service} para ${schedule(b.date, b.time)}.",
                data(NotificationScreen.AGENDAMENTOS, b.bookingId, "BOOKING_CONFIRMED")
            )
        )
        "IN_PROGRESS" -> Notification(
            PushMessage(
                "Serviço em andamento",
                "${b.providerName} começou ${b.service}.",
                data(NotificationScreen.AGENDAMENTOS, b.bookingId, "BOOKING_STARTED")
            )
        )
        "COMPLETED" -> {
            val price = b.finalPrice?.let { " Valor: ${money(it)}." } ?: ""
            val text = "${b.providerName} concluiu ${b.service}.$price Toque para pagar pelo app."
            Notification(
                push = PushMessage("Serviço concluído", text, data(NotificationScreen.PAGAMENTO, b.bookingId, "PAYMENT_DUE")),
                email = EmailMessage("Serviço concluído: ${b.service}", "Serviço concluído", text)
            )
        }
        "CANCELLED" -> {
            val text = "${b.providerName} não poderá atender ${b.service}. Que tal buscar outro profissional?"
            Notification(
                push = PushMessage("Pedido cancelado", text, data(NotificationScreen.AGENDAMENTOS, b.bookingId, "BOOKING_CANCELLED")),
                email = EmailMessage("Pedido cancelado: ${b.service}", "Seu pedido foi cancelado", text)
            )
        }
        else -> null
    }

    /** Para o prestador: o cliente cancelou. */
    fun cancelledByClient(b: BookingInfo): Notification {
        val text = "${b.clientName} cancelou ${b.service} (${schedule(b.date, b.time)})."
        return Notification(
            push = PushMessage("Pedido cancelado", text, data(NotificationScreen.PEDIDOS, b.bookingId, "BOOKING_CANCELLED")),
            email = EmailMessage("Pedido cancelado: ${b.service}", "Um cliente cancelou o pedido", text)
        )
    }

    fun paymentConfirmedForClient(b: BookingInfo, amount: BigDecimal): Notification {
        val text = "Recebemos ${money(amount)} por ${b.service}. Que tal avaliar ${b.providerName}?"
        return Notification(
            push = PushMessage("Pagamento confirmado", text, data(NotificationScreen.AGENDAMENTOS, b.bookingId, "PAYMENT_CONFIRMED")),
            email = EmailMessage(
                "Pagamento confirmado: ${b.service}",
                "Pagamento confirmado",
                text,
                listOf("Profissional: ${b.providerName}", "Valor: ${money(amount)}")
            )
        )
    }

    fun paymentReceivedForProvider(b: BookingInfo, amount: BigDecimal, fee: BigDecimal?): Notification {
        val net = fee?.let { amount.subtract(it) } ?: amount
        val text = "${b.clientName} pagou ${b.service}. Você recebe ${money(net)} na sua conta do Mercado Pago."
        val details = buildList {
            add("Valor pago: ${money(amount)}")
            fee?.let { add("Taxa da plataforma: ${money(it)}") }
            add("Você recebe: ${money(net)}")
        }
        return Notification(
            push = PushMessage("Pagamento recebido", text, data(NotificationScreen.PEDIDOS, b.bookingId, "PAYMENT_RECEIVED")),
            email = EmailMessage("Pagamento recebido: ${b.service}", "Você recebeu um pagamento", text, details)
        )
    }

    fun newReview(service: String, clientName: String, rating: Int, comment: String?): Notification {
        val stars = "★".repeat(rating) + "☆".repeat(5 - rating)
        val text = comment?.let { "$clientName: \"${it.take(120)}\"" } ?: "$clientName avaliou $service."
        return Notification(PushMessage("Nova avaliação $stars", text, data(NotificationScreen.SERVICOS, type = "NEW_REVIEW")))
    }

    /** Para o prestador que ainda não conectou o Mercado Pago (não aparece na busca). */
    fun connectMercadoPago(): Notification {
        val text = "Você ainda não aparece na busca dos clientes. Conecte sua conta do Mercado Pago em Serviços → Recebimentos para começar a receber pedidos."
        return Notification(
            push = PushMessage("Falta pouco para receber pedidos", text, data(NotificationScreen.SERVICOS, type = "CONNECT_MERCADO_PAGO")),
            email = EmailMessage("Conecte o Mercado Pago para receber pedidos", "Falta pouco para receber pedidos", text)
        )
    }
}

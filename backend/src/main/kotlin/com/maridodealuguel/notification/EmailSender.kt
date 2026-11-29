package com.maridodealuguel.notification

import org.slf4j.LoggerFactory
import org.springframework.mail.javamail.JavaMailSender
import org.springframework.mail.javamail.MimeMessageHelper
import org.springframework.stereotype.Component
import org.thymeleaf.TemplateEngine
import org.thymeleaf.context.Context
import java.util.Locale

/** Conteúdo de um e-mail transacional (o layout fica no template `email/notification.html`). */
data class EmailMessage(
    val subject: String,
    val title: String,
    val message: String,
    val details: List<String> = emptyList()
)

/** Envio de e-mail. Separado para poder trocar o provedor (SMTP hoje) sem mexer nas regras. */
interface EmailSender {
    fun send(to: String, name: String, email: EmailMessage)
}

@Component
class SmtpEmailSender(
    private val mailSender: JavaMailSender,
    private val templateEngine: TemplateEngine,
    private val properties: NotificationProperties
) : EmailSender {

    private val logger = LoggerFactory.getLogger(SmtpEmailSender::class.java)

    override fun send(to: String, name: String, email: EmailMessage) {
        if (!properties.email.enabled) {
            logger.info("E-mail desligado (MAIL_ENABLED=false); não enviado: [{}] para {}", email.subject, to)
            return
        }
        val html = render(name, email)
        val mime = mailSender.createMimeMessage()
        MimeMessageHelper(mime, false, "UTF-8").apply {
            setFrom(properties.email.from)
            setTo(to)
            setSubject(email.subject)
            setText(html, true)
        }
        mailSender.send(mime)
    }

    fun render(name: String, email: EmailMessage): String {
        val context = Context(Locale.forLanguageTag("pt-BR")).apply {
            setVariable("name", name.substringBefore(' '))
            setVariable("title", email.title)
            setVariable("message", email.message)
            setVariable("details", email.details)
        }
        return templateEngine.process("email/notification", context)
    }
}

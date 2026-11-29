package com.maridodealuguel.payment

import com.maridodealuguel.booking.BookingRepository
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.common.ApiException
import jakarta.validation.constraints.NotNull
import org.slf4j.LoggerFactory
import org.springframework.context.ApplicationEventPublisher
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.util.UriComponentsBuilder
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.Clock
import java.time.Duration
import java.time.LocalDateTime
import java.time.OffsetDateTime
import java.util.UUID

/** O valor não vem do app: é sempre o `finalPrice` do agendamento concluído. */
data class CreatePaymentRequest(
    @field:NotNull(message = "Informe o agendamento.")
    val bookingId: UUID,
    /** `PIX` gera QR no app; `CREDIT_CARD`/`DEBIT_CARD` abrem o Checkout Pro. */
    @field:NotNull(message = "Escolha a forma de pagamento.")
    val method: PaymentMethod
)

data class PaymentResponse(
    val id: String,
    val bookingId: String,
    val method: PaymentMethod,
    val status: PaymentStatus,
    val amount: Double,
    val platformFee: Double?,
    val mpPaymentId: String?,
    /** Pix copia e cola. */
    val mpQrCode: String?,
    /** Imagem PNG do QR Pix em Base64. */
    val mpQrCodeBase64: String?,
    /** Link do Checkout Pro (cartão). */
    val checkoutUrl: String?,
    val expiresAt: String?,
    val createdAt: String
)

data class WebhookPayload(
    val action: String? = null,
    val type: String? = null,
    val data: WebhookData? = null
)

data class WebhookData(
    val id: String? = null
)

/** Cabeçalhos e ids que chegam em cada notificação do Mercado Pago. */
data class WebhookRequest(
    val signature: String?,
    val requestId: String?,
    val dataId: String?,
    val type: String?,
    /** Id do nosso `Payment`, que colocamos na `notification_url` (`?ref=`). */
    val reference: String? = null
)

@Service
class PaymentService(
    private val paymentRepository: PaymentRepository,
    private val bookingRepository: BookingRepository,
    private val paymentGateway: PaymentGateway,
    private val signatureVerifier: WebhookSignatureVerifier,
    private val sellerAccounts: SellerAccountService,
    private val properties: MercadoPagoProperties,
    private val clock: Clock,
    private val events: ApplicationEventPublisher
) {

    private val logger = LoggerFactory.getLogger(PaymentService::class.java)

    /**
     * Inicia (ou retoma) o pagamento de um agendamento concluído, cobrando em nome do prestador.
     * Repetir com a mesma forma enquanto o QR/link vale devolve o mesmo pagamento.
     */
    @Transactional
    fun createPayment(userId: UUID, request: CreatePaymentRequest): PaymentResponse {
        val booking = bookingRepository.findById(request.bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Agendamento não encontrado.") }

        if (booking.client.id != userId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Só o cliente do agendamento pode pagar.")
        }

        // Pagamento só depois do serviço concluído (decisão de produto: paga depois).
        if (booking.status != BookingStatus.COMPLETED) {
            throw ApiException(HttpStatus.CONFLICT, "O pagamento só é liberado depois que o serviço for concluído.")
        }

        val amount = booking.finalPrice
            ?: throw ApiException(HttpStatus.CONFLICT, "O agendamento ainda não tem valor final.")

        if (request.method == PaymentMethod.BOLETO) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Forma de pagamento não aceita.")
        }

        val sellerToken = sellerAccounts.accessTokenFor(booking.provider.id)
            ?: throw ApiException(HttpStatus.CONFLICT, "Este profissional ainda não pode receber pagamentos.")

        val now = LocalDateTime.now(clock)
        val existing = paymentRepository.findByBookingId(booking.id)
        if (existing != null) {
            if (existing.status == PaymentStatus.APPROVED) {
                throw ApiException(HttpStatus.CONFLICT, "Este agendamento já está pago.")
            }
            if (existing.isReusable(request.method, now)) return existing.toResponse()
            if (existing.status == PaymentStatus.PENDING && closePendingPix(existing, sellerToken)) {
                throw ApiException(HttpStatus.CONFLICT, "Este agendamento já está pago.")
            }
        }

        val payment = (existing ?: Payment(booking = booking, method = request.method, amount = amount)).apply {
            method = request.method
            this.amount = amount
            status = PaymentStatus.PENDING
            platformFee = platformFeeOf(amount)
            mpPaymentId = null
            mpQrCode = null
            mpQrCodeBase64 = null
            mpPreferenceId = null
            checkoutUrl = null
            updatedAt = now
        }

        val charge = ChargeRequest(
            reference = payment.id.toString(),
            description = "${booking.service} - Marido de Aluguel",
            amount = amount,
            platformFee = payment.platformFee!!,
            payerEmail = booking.client.email,
            notificationUrl = notificationUrlFor(payment.id),
            expiresAt = OffsetDateTime.now(clock).plus(expirationOf(request.method))
        )

        if (request.method == PaymentMethod.PIX) {
            val pix = paymentGateway.createPix(charge, sellerToken)
            payment.mpPaymentId = pix.externalId
            payment.mpQrCode = pix.qrCode
            payment.mpQrCodeBase64 = pix.qrCodeBase64
            payment.status = pix.status
        } else {
            val checkout = paymentGateway.createCheckout(charge, sellerToken)
            payment.mpPreferenceId = checkout.preferenceId
            payment.checkoutUrl = checkout.checkoutUrl
        }
        payment.expiresAt = charge.expiresAt.toLocalDateTime()

        return paymentRepository.save(payment).toResponse()
    }

    /**
     * Notificação do Mercado Pago. Só confia no que consultar na API do MP (com o token do prestador):
     * o corpo do webhook serve apenas para saber qual pagamento mudou. Assinatura inválida → 401.
     */
    @Transactional
    fun processWebhook(request: WebhookRequest) {
        if (!signatureVerifier.isValid(request.signature, request.requestId, request.dataId)) {
            throw ApiException(HttpStatus.UNAUTHORIZED, "Assinatura do webhook inválida.")
        }

        if (request.type != null && request.type != "payment") return
        val mpPaymentId = request.dataId ?: return

        // Pix: já sabemos o id do MP. Checkout Pro: o id só nasce no pagamento; achamos pelo `ref`.
        val payment = paymentRepository.findByMpPaymentId(mpPaymentId)
            ?: request.reference?.toUuidOrNull()?.let { paymentRepository.findById(it).orElse(null) }
            ?: return

        val sellerToken = sellerAccounts.accessTokenFor(payment.booking.provider.id) ?: run {
            logger.warn("Webhook do pagamento {} sem conta do prestador conectada", payment.id)
            return
        }

        val remote = paymentGateway.fetchPayment(mpPaymentId, sellerToken) ?: run {
            logger.warn("Pagamento {} não encontrado no Mercado Pago", mpPaymentId)
            return
        }

        // O `ref` da URL não é assinado: a referência gravada no MP precisa bater com o nosso pagamento.
        if (remote.externalReference != payment.id.toString()) {
            logger.warn("Pagamento {} do MP não pertence ao pagamento {}", mpPaymentId, payment.id)
            return
        }

        if (remote.status == PaymentStatus.APPROVED &&
            (remote.amount == null || remote.amount.compareTo(payment.amount) != 0)
        ) {
            logger.error(
                "Valor divergente no pagamento {}: esperado {}, Mercado Pago {}",
                mpPaymentId, payment.amount, remote.amount
            )
            return
        }

        // Uma tentativa recusada no Checkout Pro não desfaz outra já aprovada.
        if (payment.status == PaymentStatus.APPROVED && payment.mpPaymentId != mpPaymentId) return

        // Aprovado por outra cobrança (ex.: link do Checkout Pro antigo) com um Pix ainda aberto: fecha o Pix.
        val openPix = payment.mpPaymentId?.takeIf { payment.method == PaymentMethod.PIX && it != mpPaymentId }
        if (remote.status == PaymentStatus.APPROVED && openPix != null) {
            paymentGateway.cancelPayment(openPix, sellerToken)
        }

        val newlyApproved = payment.status != PaymentStatus.APPROVED && remote.status == PaymentStatus.APPROVED
        // O agendamento já está COMPLETED; aprovar o pagamento não muda o status dele.
        payment.status = remote.status
        payment.mpPaymentId = mpPaymentId
        payment.updatedAt = LocalDateTime.now(clock)
        paymentRepository.save(payment)
        if (newlyApproved) events.publishEvent(PaymentApprovedEvent(payment.id))
    }

    fun getPaymentByBookingId(bookingId: UUID, userId: UUID): PaymentResponse {
        val payment = paymentRepository.findByBookingId(bookingId)
            ?: throw ApiException(HttpStatus.NOT_FOUND, "Pagamento não encontrado.")

        val booking = payment.booking
        if (booking.client.id != userId && booking.provider.user.id != userId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Você não tem permissão para fazer isso.")
        }

        return payment.toResponse()
    }

    /** Mesma forma, ainda pendente e dentro da validade: devolve o QR/link já gerado. */
    private fun Payment.isReusable(method: PaymentMethod, now: LocalDateTime) =
        status == PaymentStatus.PENDING &&
            sameCheckoutKind(this.method, method) &&
            (mpPaymentId != null || checkoutUrl != null) &&
            expiresAt?.isAfter(now) == true

    /**
     * Antes de gerar outro, cancela o Pix pendente para o cliente não pagar duas vezes.
     * Devolve `true` se ele já tinha sido pago (aí não gera outro).
     */
    private fun closePendingPix(payment: Payment, sellerToken: String): Boolean {
        val pixId = payment.mpPaymentId?.takeIf { payment.method == PaymentMethod.PIX } ?: return false
        val status = paymentGateway.cancelPayment(pixId, sellerToken)
        if (status == PaymentStatus.APPROVED) {
            // O webhook confirma o valor; aqui só evitamos gerar outra cobrança.
            logger.info("Pix {} já estava pago ao tentar gerar outro", pixId)
            return true
        }
        return false
    }

    private fun sameCheckoutKind(a: PaymentMethod, b: PaymentMethod) = (a == PaymentMethod.PIX) == (b == PaymentMethod.PIX)

    private fun expirationOf(method: PaymentMethod): Duration =
        if (method == PaymentMethod.PIX) Duration.ofMinutes(properties.pixExpirationMinutes)
        else Duration.ofHours(properties.checkoutExpirationHours)

    private fun platformFeeOf(amount: BigDecimal): BigDecimal =
        amount.multiply(properties.marketplaceFeePercent).divide(BigDecimal(100), 2, RoundingMode.HALF_UP)

    private fun notificationUrlFor(paymentId: UUID): String =
        UriComponentsBuilder.fromUriString(properties.notificationUrl)
            .queryParam("ref", paymentId)
            .build()
            .toUriString()

    private fun String.toUuidOrNull(): UUID? = runCatching { UUID.fromString(this) }.getOrNull()

    private fun Payment.toResponse() = PaymentResponse(
        id = id.toString(),
        bookingId = booking.id.toString(),
        method = method,
        status = status,
        amount = amount.toDouble(),
        platformFee = platformFee?.toDouble(),
        mpPaymentId = mpPaymentId,
        mpQrCode = mpQrCode,
        mpQrCodeBase64 = mpQrCodeBase64,
        checkoutUrl = checkoutUrl,
        // Com fuso (ex.: 2026-12-01T12:30-03:00) para o app não interpretar no horário errado.
        expiresAt = expiresAt?.atZone(clock.zone)?.toOffsetDateTime()?.toString(),
        createdAt = createdAt.toString()
    )
}

package com.maridodealuguel.review

import com.maridodealuguel.booking.BookingRepository
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.common.PageResponse
import com.maridodealuguel.payment.PaymentRepository
import com.maridodealuguel.payment.PaymentStatus
import com.maridodealuguel.provider.ProviderRepository
import com.maridodealuguel.user.UserRepository
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.context.ApplicationEventPublisher
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

data class CreateReviewRequest(
    @field:NotNull(message = "Informe o agendamento.")
    val bookingId: UUID? = null,
    @field:NotNull(message = "Escolha uma nota de 1 a 5.")
    @field:Min(1, message = "Escolha uma nota de 1 a 5.")
    @field:Max(5, message = "Escolha uma nota de 1 a 5.")
    val rating: Int? = null,
    @field:Size(max = 1000, message = "O comentário pode ter no máximo 1000 caracteres.")
    val comment: String? = null
)

data class ReviewResponse(
    val id: String,
    val bookingId: String,
    val clientId: String,
    val clientName: String,
    val providerId: String,
    val rating: Int,
    val comment: String?,
    val createdAt: String
)

@Service
class ReviewService(
    private val reviewRepository: ReviewRepository,
    private val bookingRepository: BookingRepository,
    private val userRepository: UserRepository,
    private val providerRepository: ProviderRepository,
    private val paymentRepository: PaymentRepository,
    private val events: ApplicationEventPublisher
) {

    /** Avaliação depois do serviço concluído **e pago** (o fluxo do app: conclui → paga → avalia). */
    @Transactional
    fun createReview(clientId: UUID, request: CreateReviewRequest): ReviewResponse {
        // `@Valid` já garante os dois; os `?:` só satisfazem o tipo.
        val bookingId = request.bookingId ?: throw ApiException(HttpStatus.BAD_REQUEST, "Informe o agendamento.")
        val rating = request.rating ?: throw ApiException(HttpStatus.BAD_REQUEST, "Escolha uma nota de 1 a 5.")

        val booking = bookingRepository.findById(bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Agendamento não encontrado.") }

        if (booking.client.id != clientId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Só o cliente do agendamento pode avaliar.")
        }

        if (booking.status != BookingStatus.COMPLETED) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Só é possível avaliar serviços concluídos.")
        }

        if (paymentRepository.findByBookingId(bookingId)?.status != PaymentStatus.APPROVED) {
            throw ApiException(HttpStatus.CONFLICT, "Você poderá avaliar depois de pagar o serviço.")
        }

        if (reviewRepository.findByBookingId(bookingId) != null) {
            throw ApiException(HttpStatus.CONFLICT, "Este agendamento já foi avaliado.")
        }

        val client = userRepository.findById(clientId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Cliente não encontrado.") }

        val review = Review(
            booking = booking,
            client = client,
            provider = booking.provider,
            rating = rating,
            comment = request.comment?.trim()?.ifEmpty { null }
        )

        val saved = reviewRepository.save(review)
        events.publishEvent(ReviewCreatedEvent(saved.id))
        return saved.toResponse()
    }

    fun getReviewsByProvider(providerId: UUID, page: Int, size: Int): PageResponse<ReviewResponse> {
        val pageable = PageRequest.of(page, size, Sort.by("createdAt").descending())
        val reviews = reviewRepository.findByProviderId(providerId, pageable)

        return PageResponse(
            content = reviews.content.map { it.toResponse() },
            page = reviews.number,
            size = reviews.size,
            totalElements = reviews.totalElements,
            totalPages = reviews.totalPages,
            last = reviews.isLast
        )
    }

    private fun Review.toResponse() = ReviewResponse(
        id = id.toString(),
        bookingId = booking.id.toString(),
        clientId = client.id.toString(),
        clientName = client.name,
        providerId = provider.id.toString(),
        rating = rating,
        comment = comment,
        createdAt = createdAt.toString()
    )
}

package com.maridodealuguel.booking

import com.maridodealuguel.category.ServiceCategoryRepository
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.common.PageResponse
import com.maridodealuguel.payment.PaymentRepository
import com.maridodealuguel.payment.PaymentStatus
import com.maridodealuguel.provider.PaymentReadiness
import com.maridodealuguel.provider.ProviderRepository
import com.maridodealuguel.review.ReviewRepository
import com.maridodealuguel.user.UserRepository
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import org.springframework.context.ApplicationEventPublisher
import org.springframework.data.domain.Page
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.math.BigDecimal
import java.time.LocalDate
import java.time.LocalTime
import java.util.UUID

data class CreateBookingRequest(
    @field:NotNull(message = "Informe o profissional.")
    val providerId: UUID,
    val categoryId: Int? = null,
    @field:NotBlank(message = "Informe o serviço.")
    val service: String,
    val urgency: UrgencyLevel = UrgencyLevel.NORMAL,
    val scheduledDate: LocalDate? = null,
    val scheduledTime: LocalTime? = null,
    val address: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null,
    val description: String? = null,
    val estimatedPrice: BigDecimal? = null
)

data class UpdateBookingStatusRequest(
    val status: BookingStatus,
    val finalPrice: BigDecimal? = null
)

data class BookingResponse(
    val id: String,
    val clientId: String,
    val clientName: String,
    val providerId: String,
    val providerName: String,
    val providerAvatarUrl: String?,
    val categoryId: Int?,
    val categoryName: String?,
    val service: String,
    val urgency: UrgencyLevel,
    val status: BookingStatus,
    val scheduledDate: String?,
    val scheduledTime: String?,
    val address: String?,
    val latitude: Double?,
    val longitude: Double?,
    val description: String?,
    val estimatedPrice: Double?,
    val finalPrice: Double?,
    /** `true` quando há pagamento aprovado para o agendamento. */
    val paid: Boolean,
    /** `true` quando o cliente já avaliou o serviço. */
    val reviewed: Boolean,
    val createdAt: String
)

@Service
class BookingService(
    private val bookingRepository: BookingRepository,
    private val userRepository: UserRepository,
    private val providerRepository: ProviderRepository,
    private val categoryRepository: ServiceCategoryRepository,
    private val paymentRepository: PaymentRepository,
    private val paymentReadiness: PaymentReadiness,
    private val reviewRepository: ReviewRepository,
    private val events: ApplicationEventPublisher
) {

    @Transactional
    fun createBooking(clientId: UUID, request: CreateBookingRequest): BookingResponse {
        val client = userRepository.findById(clientId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Cliente não encontrado.") }

        val provider = providerRepository.findById(request.providerId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Profissional não encontrado.") }

        if (provider.user.id == clientId) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Você não pode agendar o seu próprio serviço.")
        }

        // Sem conta Mercado Pago o prestador não teria como receber depois do serviço.
        if (!provider.available || !paymentReadiness.isReady(provider.id)) {
            throw ApiException(HttpStatus.CONFLICT, "Este profissional não está recebendo agendamentos no momento.")
        }

        val category = request.categoryId?.let {
            categoryRepository.findById(it).orElse(null)
        }

        val booking = Booking(
            client = client,
            provider = provider,
            category = category,
            service = request.service,
            urgency = request.urgency,
            scheduledDate = request.scheduledDate,
            scheduledTime = request.scheduledTime,
            address = request.address,
            latitude = request.latitude,
            longitude = request.longitude,
            description = request.description,
            estimatedPrice = request.estimatedPrice
        )

        val saved = bookingRepository.save(booking)
        events.publishEvent(BookingCreatedEvent(saved.id))
        return saved.toResponse(paid = false, reviewed = false)
    }

    fun getBookingById(bookingId: UUID, userId: UUID): BookingResponse {
        val booking = bookingRepository.findById(bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Agendamento não encontrado.") }

        if (booking.client.id != userId && booking.provider.user.id != userId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Você não tem permissão para fazer isso.")
        }

        return booking.toResponse(paid = isPaid(booking.id), reviewed = isReviewed(booking.id))
    }

    /** [statuses] vazio ou nulo lista todos os status. */
    fun getBookingsByClient(clientId: UUID, statuses: List<BookingStatus>?, page: Int, size: Int): PageResponse<BookingResponse> {
        val pageable = newestFirst(page, size)
        val bookings = if (statuses.isNullOrEmpty()) {
            bookingRepository.findByClientId(clientId, pageable)
        } else {
            bookingRepository.findByClientIdAndStatusIn(clientId, statuses, pageable)
        }
        return toPageResponse(bookings)
    }

    /** [providerUserId] é o id do usuário logado (claim `sub`), não o id da tabela `providers`. */
    fun getBookingsByProvider(providerUserId: UUID, statuses: List<BookingStatus>?, page: Int, size: Int): PageResponse<BookingResponse> {
        val providerId = providerRepository.findByUserId(providerUserId)?.id
            ?: throw ApiException(HttpStatus.NOT_FOUND, "Complete seu perfil de profissional primeiro.")
        val pageable = newestFirst(page, size)
        val bookings = if (statuses.isNullOrEmpty()) {
            bookingRepository.findByProviderId(providerId, pageable)
        } else {
            bookingRepository.findByProviderIdAndStatusIn(providerId, statuses, pageable)
        }
        return toPageResponse(bookings)
    }

    private fun newestFirst(page: Int, size: Int) = PageRequest.of(page, size, Sort.by("createdAt").descending())

    /** Uma consulta para pagamentos aprovados e outra para avaliações, por página (sem N+1). */
    private fun toPageResponse(bookings: Page<Booking>): PageResponse<BookingResponse> {
        val ids = bookings.content.map { it.id }
        val paidIds = if (ids.isEmpty()) emptySet() else
            paymentRepository.findByBookingIdInAndStatus(ids, PaymentStatus.APPROVED)
                .map { it.booking.id }
                .toSet()
        val reviewedIds = if (ids.isEmpty()) emptySet() else reviewRepository.findReviewedBookingIds(ids).toSet()

        return PageResponse(
            content = bookings.content.map { it.toResponse(paid = it.id in paidIds, reviewed = it.id in reviewedIds) },
            page = bookings.number,
            size = bookings.size,
            totalElements = bookings.totalElements,
            totalPages = bookings.totalPages,
            last = bookings.isLast
        )
    }

    private fun isReviewed(bookingId: UUID) = reviewRepository.findByBookingId(bookingId) != null

    private fun isPaid(bookingId: UUID) =
        paymentRepository.findByBookingId(bookingId)?.status == PaymentStatus.APPROVED

    @Transactional
    fun updateBookingStatus(bookingId: UUID, userId: UUID, request: UpdateBookingStatusRequest): BookingResponse {
        val booking = bookingRepository.findById(bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Agendamento não encontrado.") }

        val actor = when (userId) {
            booking.provider.user.id -> BookingActor.PROVIDER
            booking.client.id -> BookingActor.CLIENT
            else -> throw ApiException(HttpStatus.FORBIDDEN, "Você não tem permissão para fazer isso.")
        }

        if (!BookingStatusPolicy.isAllowed(booking.status, request.status, actor)) {
            throw ApiException(
                HttpStatus.CONFLICT,
                "Cannot change status from ${booking.status} to ${request.status}"
            )
        }

        if (request.status == BookingStatus.COMPLETED) {
            val finalPrice = request.finalPrice
            if (finalPrice == null || finalPrice <= BigDecimal.ZERO) {
                throw ApiException(HttpStatus.BAD_REQUEST, "Informe o valor final para concluir o serviço.")
            }
            booking.finalPrice = finalPrice
        } else if (request.finalPrice != null) {
            throw ApiException(HttpStatus.BAD_REQUEST, "O valor final só pode ser informado ao concluir o serviço.")
        }

        val previous = booking.status
        booking.status = request.status
        val saved = bookingRepository.save(booking)
        events.publishEvent(BookingStatusChangedEvent(saved.id, previous, saved.status, actor == BookingActor.PROVIDER))
        return saved.toResponse(paid = isPaid(saved.id), reviewed = isReviewed(saved.id))
    }

    private fun Booking.toResponse(paid: Boolean, reviewed: Boolean) = BookingResponse(
        id = id.toString(),
        clientId = client.id.toString(),
        clientName = client.name,
        providerId = provider.id.toString(),
        providerName = provider.user.name,
        providerAvatarUrl = provider.user.avatarUrl,
        categoryId = category?.id,
        categoryName = category?.name,
        service = service,
        urgency = urgency,
        status = status,
        scheduledDate = scheduledDate?.toString(),
        scheduledTime = scheduledTime?.toString(),
        address = address,
        latitude = latitude,
        longitude = longitude,
        description = description,
        estimatedPrice = estimatedPrice?.toDouble(),
        finalPrice = finalPrice?.toDouble(),
        paid = paid,
        reviewed = reviewed,
        createdAt = createdAt.toString()
    )
}

package com.maridodealuguel.booking

import com.maridodealuguel.category.ServiceCategoryRepository
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.common.PageResponse
import com.maridodealuguel.payment.PaymentRepository
import com.maridodealuguel.payment.PaymentStatus
import com.maridodealuguel.provider.ProviderRepository
import com.maridodealuguel.user.UserRepository
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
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
    @field:NotNull(message = "Provider ID is required")
    val providerId: UUID,
    val categoryId: Int? = null,
    @field:NotBlank(message = "Service description is required")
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
    val createdAt: String
)

@Service
class BookingService(
    private val bookingRepository: BookingRepository,
    private val userRepository: UserRepository,
    private val providerRepository: ProviderRepository,
    private val categoryRepository: ServiceCategoryRepository,
    private val paymentRepository: PaymentRepository
) {

    @Transactional
    fun createBooking(clientId: UUID, request: CreateBookingRequest): BookingResponse {
        val client = userRepository.findById(clientId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Client not found") }

        val provider = providerRepository.findById(request.providerId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Provider not found") }

        if (provider.user.id == clientId) {
            throw ApiException(HttpStatus.BAD_REQUEST, "You cannot book your own service")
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
        return saved.toResponse(paid = false)
    }

    fun getBookingById(bookingId: UUID, userId: UUID): BookingResponse {
        val booking = bookingRepository.findById(bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Booking not found") }

        if (booking.client.id != userId && booking.provider.user.id != userId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Access denied")
        }

        return booking.toResponse(paid = isPaid(booking.id))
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
            ?: throw ApiException(HttpStatus.NOT_FOUND, "Provider profile not found")
        val pageable = newestFirst(page, size)
        val bookings = if (statuses.isNullOrEmpty()) {
            bookingRepository.findByProviderId(providerId, pageable)
        } else {
            bookingRepository.findByProviderIdAndStatusIn(providerId, statuses, pageable)
        }
        return toPageResponse(bookings)
    }

    private fun newestFirst(page: Int, size: Int) = PageRequest.of(page, size, Sort.by("createdAt").descending())

    /** Uma consulta para saber quais agendamentos da página já têm pagamento aprovado. */
    private fun toPageResponse(bookings: Page<Booking>): PageResponse<BookingResponse> {
        val paidIds = if (bookings.isEmpty) emptySet() else
            paymentRepository.findByBookingIdInAndStatus(bookings.content.map { it.id }, PaymentStatus.APPROVED)
                .map { it.booking.id }
                .toSet()

        return PageResponse(
            content = bookings.content.map { it.toResponse(paid = it.id in paidIds) },
            page = bookings.number,
            size = bookings.size,
            totalElements = bookings.totalElements,
            totalPages = bookings.totalPages,
            last = bookings.isLast
        )
    }

    private fun isPaid(bookingId: UUID) =
        paymentRepository.findByBookingId(bookingId)?.status == PaymentStatus.APPROVED

    @Transactional
    fun updateBookingStatus(bookingId: UUID, userId: UUID, request: UpdateBookingStatusRequest): BookingResponse {
        val booking = bookingRepository.findById(bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Booking not found") }

        val actor = when (userId) {
            booking.provider.user.id -> BookingActor.PROVIDER
            booking.client.id -> BookingActor.CLIENT
            else -> throw ApiException(HttpStatus.FORBIDDEN, "Access denied")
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
                throw ApiException(HttpStatus.BAD_REQUEST, "Final price is required to complete the booking")
            }
            booking.finalPrice = finalPrice
        } else if (request.finalPrice != null) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Final price can only be set when completing the booking")
        }

        booking.status = request.status
        val saved = bookingRepository.save(booking)
        return saved.toResponse(paid = isPaid(saved.id))
    }

    private fun Booking.toResponse(paid: Boolean) = BookingResponse(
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
        createdAt = createdAt.toString()
    )
}

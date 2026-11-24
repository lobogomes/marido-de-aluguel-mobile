package com.maridodealuguel.booking

import com.maridodealuguel.category.ServiceCategoryRepository
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.common.PageResponse
import com.maridodealuguel.provider.ProviderRepository
import com.maridodealuguel.user.UserRepository
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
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
    val createdAt: String
)

@Service
class BookingService(
    private val bookingRepository: BookingRepository,
    private val userRepository: UserRepository,
    private val providerRepository: ProviderRepository,
    private val categoryRepository: ServiceCategoryRepository
) {

    @Transactional
    fun createBooking(clientId: UUID, request: CreateBookingRequest): BookingResponse {
        val client = userRepository.findById(clientId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Client not found") }

        val provider = providerRepository.findById(request.providerId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Provider not found") }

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
        return saved.toResponse()
    }

    fun getBookingById(bookingId: UUID, userId: UUID): BookingResponse {
        val booking = bookingRepository.findById(bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Booking not found") }

        if (booking.client.id != userId && booking.provider.user.id != userId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Access denied")
        }

        return booking.toResponse()
    }

    fun getBookingsByClient(clientId: UUID, status: BookingStatus?, page: Int, size: Int): PageResponse<BookingResponse> {
        val pageable = PageRequest.of(page, size, Sort.by("createdAt").descending())
        val bookings = if (status != null) {
            bookingRepository.findByClientIdAndStatus(clientId, status, pageable)
        } else {
            bookingRepository.findByClientId(clientId, pageable)
        }

        return PageResponse(
            content = bookings.content.map { it.toResponse() },
            page = bookings.number,
            size = bookings.size,
            totalElements = bookings.totalElements,
            totalPages = bookings.totalPages,
            last = bookings.isLast
        )
    }

    fun getBookingsByProvider(providerId: UUID, status: BookingStatus?, page: Int, size: Int): PageResponse<BookingResponse> {
        val pageable = PageRequest.of(page, size, Sort.by("createdAt").descending())
        val bookings = if (status != null) {
            bookingRepository.findByProviderIdAndStatus(providerId, status, pageable)
        } else {
            bookingRepository.findByProviderId(providerId, pageable)
        }

        return PageResponse(
            content = bookings.content.map { it.toResponse() },
            page = bookings.number,
            size = bookings.size,
            totalElements = bookings.totalElements,
            totalPages = bookings.totalPages,
            last = bookings.isLast
        )
    }

    @Transactional
    fun updateBookingStatus(bookingId: UUID, userId: UUID, request: UpdateBookingStatusRequest): BookingResponse {
        val booking = bookingRepository.findById(bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Booking not found") }

        if (booking.client.id != userId && booking.provider.user.id != userId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Access denied")
        }

        booking.status = request.status
        request.finalPrice?.let { booking.finalPrice = it }

        val saved = bookingRepository.save(booking)
        return saved.toResponse()
    }

    private fun Booking.toResponse() = BookingResponse(
        id = id.toString(),
        clientId = client.id.toString(),
        clientName = client.name,
        providerId = provider.id.toString(),
        providerName = provider.user.name,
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
        createdAt = createdAt.toString()
    )
}

package com.maridodealuguel.review

import com.maridodealuguel.booking.BookingRepository
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.common.PageResponse
import com.maridodealuguel.provider.ProviderRepository
import com.maridodealuguel.user.UserRepository
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotNull
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

data class CreateReviewRequest(
    @field:NotNull(message = "Booking ID is required")
    val bookingId: UUID,
    @field:Min(1) @field:Max(5)
    val rating: Int,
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
    private val providerRepository: ProviderRepository
) {

    @Transactional
    fun createReview(clientId: UUID, request: CreateReviewRequest): ReviewResponse {
        val booking = bookingRepository.findById(request.bookingId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Booking not found") }

        if (booking.client.id != clientId) {
            throw ApiException(HttpStatus.FORBIDDEN, "Only the client can review a booking")
        }

        if (booking.status != BookingStatus.COMPLETED) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Can only review completed bookings")
        }

        if (reviewRepository.findByBookingId(request.bookingId) != null) {
            throw ApiException(HttpStatus.CONFLICT, "Review already exists for this booking")
        }

        val client = userRepository.findById(clientId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Client not found") }

        val review = Review(
            booking = booking,
            client = client,
            provider = booking.provider,
            rating = request.rating,
            comment = request.comment
        )

        val saved = reviewRepository.save(review)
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

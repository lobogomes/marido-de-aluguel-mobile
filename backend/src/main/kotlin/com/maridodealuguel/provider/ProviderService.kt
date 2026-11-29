package com.maridodealuguel.provider

import com.maridodealuguel.common.ApiException
import com.maridodealuguel.common.PageResponse
import com.maridodealuguel.review.ReviewRepository
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import java.util.UUID

data class ProviderSummaryResponse(
    val id: String,
    val name: String,
    val avatarUrl: String?,
    val bio: String?,
    val responseTime: String?,
    val completedJobs: Int,
    val verified: Boolean,
    val available: Boolean,
    /** Disponível e com conta Mercado Pago conectada: só assim o cliente pode agendar (e depois pagar). */
    val acceptingBookings: Boolean,
    val rating: Double,
    val reviewCount: Long,
    val latitude: Double?,
    val longitude: Double?,
    val services: List<ProviderServiceResponse>
)

data class ProviderServiceResponse(
    val id: Int,
    val categoryId: Int,
    val categoryName: String,
    val serviceName: String,
    val priceMin: Double?,
    val priceMax: Double?
)

@Service
class ProviderService(
    private val providerRepository: ProviderRepository,
    private val providerServiceEntityRepository: ProviderServiceEntityRepository,
    private val reviewRepository: ReviewRepository,
    private val paymentReadiness: PaymentReadiness
) {

    fun searchProviders(
        latitude: Double?,
        longitude: Double?,
        radiusKm: Double?,
        categoryId: Int?,
        page: Int,
        size: Int
    ): PageResponse<ProviderSummaryResponse> {
        val pageable = PageRequest.of(page, size, Sort.by("completedJobs").descending())
        val providers = if (latitude != null && longitude != null && radiusKm != null) {
            providerRepository.findNearbyProviders(latitude, longitude, radiusKm, categoryId, pageable)
        } else {
            providerRepository.findAvailableProviders(categoryId, pageable)
        }

        val content = providers.content.map { it.toSummaryResponse() }

        return PageResponse(
            content = content,
            page = providers.number,
            size = providers.size,
            totalElements = providers.totalElements,
            totalPages = providers.totalPages,
            last = providers.isLast
        )
    }

    fun getProviderById(providerId: UUID): ProviderSummaryResponse {
        val provider = providerRepository.findById(providerId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Profissional não encontrado.") }
        return provider.toSummaryResponse()
    }

    /** Mesmo formato da vitrine pública; usado também pelo perfil do próprio prestador. */
    fun summaryOf(provider: Provider): ProviderSummaryResponse = provider.toSummaryResponse()

    private fun Provider.toSummaryResponse(): ProviderSummaryResponse {
        val services = providerServiceEntityRepository.findByProviderId(id)
        val avgRating = reviewRepository.findAverageRatingByProviderId(id) ?: 0.0
        val reviewCount = reviewRepository.countByProviderId(id)

        return ProviderSummaryResponse(
            id = id.toString(),
            name = user.name,
            avatarUrl = user.avatarUrl,
            bio = bio,
            responseTime = responseTime,
            completedJobs = completedJobs,
            verified = verified,
            available = available,
            acceptingBookings = available && paymentReadiness.isReady(id),
            rating = avgRating,
            reviewCount = reviewCount,
            latitude = latitude,
            longitude = longitude,
            services = services.map { it.toResponse() }
        )
    }
}

fun ProviderServiceEntity.toResponse() = ProviderServiceResponse(
    id = id,
    categoryId = category.id,
    categoryName = category.name,
    serviceName = serviceName,
    priceMin = priceMin?.toDouble(),
    priceMax = priceMax?.toDouble()
)

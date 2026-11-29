package com.maridodealuguel.provider

import com.maridodealuguel.category.ServiceCategoryRepository
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.user.UserRepository
import jakarta.validation.constraints.DecimalMax
import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.PositiveOrZero
import jakarta.validation.constraints.Size
import org.springframework.context.ApplicationEventPublisher
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.math.BigDecimal
import java.util.UUID

/** Corpo de `POST` e `PUT /providers/me`. */
data class ProviderProfileRequest(
    @field:Size(max = 1000, message = "A descrição pode ter no máximo 1000 caracteres.")
    val bio: String? = null,
    @field:Size(max = 50, message = "O tempo de resposta pode ter no máximo 50 caracteres.")
    val responseTime: String? = null,
    @field:DecimalMin("-90.0", message = "Latitude inválida.")
    @field:DecimalMax("90.0", message = "Latitude inválida.")
    val latitude: Double? = null,
    @field:DecimalMin("-180.0", message = "Longitude inválida.")
    @field:DecimalMax("180.0", message = "Longitude inválida.")
    val longitude: Double? = null,
    val available: Boolean = true
)

/** Corpo de `POST /providers/me/services` e `PUT /providers/me/services/{id}`. */
data class ProviderServiceRequest(
    @field:NotNull(message = "Escolha a categoria.")
    val categoryId: Int? = null,
    @field:NotBlank(message = "Informe o nome do serviço.")
    @field:Size(max = 255, message = "O nome do serviço pode ter no máximo 255 caracteres.")
    val serviceName: String? = null,
    @field:PositiveOrZero(message = "O preço não pode ser negativo.")
    val priceMin: BigDecimal? = null,
    @field:PositiveOrZero(message = "O preço não pode ser negativo.")
    val priceMax: BigDecimal? = null
)

/**
 * Perfil e serviços do prestador logado. [userId] é sempre o id do usuário (claim `sub`),
 * nunca o id da tabela `providers`: o prestador só mexe no próprio perfil.
 */
@Service
class ProviderProfileService(
    private val providerRepository: ProviderRepository,
    private val providerServiceEntityRepository: ProviderServiceEntityRepository,
    private val categoryRepository: ServiceCategoryRepository,
    private val userRepository: UserRepository,
    private val providerService: ProviderService,
    private val events: ApplicationEventPublisher
) {

    fun getMyProfile(userId: UUID): ProviderSummaryResponse = providerService.summaryOf(findOwn(userId))

    @Transactional
    fun createProfile(userId: UUID, request: ProviderProfileRequest): ProviderSummaryResponse {
        if (providerRepository.findByUserId(userId) != null) {
            throw ApiException(HttpStatus.CONFLICT, "Você já tem um perfil de profissional.")
        }
        validateCoordinates(request)
        val user = userRepository.findById(userId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Usuário não encontrado.") }

        val provider = Provider(user = user).apply { applyFrom(request) }
        val saved = providerRepository.save(provider)
        events.publishEvent(ProviderProfileCreatedEvent(saved.id))
        return providerService.summaryOf(saved)
    }

    @Transactional
    fun updateProfile(userId: UUID, request: ProviderProfileRequest): ProviderSummaryResponse {
        validateCoordinates(request)
        val provider = findOwn(userId).apply { applyFrom(request) }
        return providerService.summaryOf(providerRepository.save(provider))
    }

    @Transactional
    fun addService(userId: UUID, request: ProviderServiceRequest): ProviderServiceResponse {
        validatePrices(request)
        val provider = findOwn(userId)
        val entity = ProviderServiceEntity(
            provider = provider,
            category = findCategory(request.categoryId),
            serviceName = request.serviceName.orEmpty().trim(),
            priceMin = request.priceMin,
            priceMax = request.priceMax
        )
        return providerServiceEntityRepository.save(entity).toResponse()
    }

    @Transactional
    fun updateService(userId: UUID, serviceId: Int, request: ProviderServiceRequest): ProviderServiceResponse {
        validatePrices(request)
        val entity = findOwnService(userId, serviceId).apply {
            category = findCategory(request.categoryId)
            serviceName = request.serviceName.orEmpty().trim()
            priceMin = request.priceMin
            priceMax = request.priceMax
        }
        return providerServiceEntityRepository.save(entity).toResponse()
    }

    @Transactional
    fun removeService(userId: UUID, serviceId: Int) {
        providerServiceEntityRepository.delete(findOwnService(userId, serviceId))
    }

    private fun findOwn(userId: UUID): Provider =
        providerRepository.findByUserId(userId)
            ?: throw ApiException(HttpStatus.NOT_FOUND, "Complete seu perfil de profissional primeiro.")

    /** Serviço de outro prestador responde 404, como se não existisse. */
    private fun findOwnService(userId: UUID, serviceId: Int): ProviderServiceEntity {
        val provider = findOwn(userId)
        return providerServiceEntityRepository.findById(serviceId)
            .filter { it.provider.id == provider.id }
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Serviço não encontrado.") }
    }

    /** `@Valid` já garante a categoria; o `null` aqui só satisfaz o tipo. */
    private fun findCategory(categoryId: Int?) =
        categoryRepository.findById(categoryId ?: throw ApiException(HttpStatus.BAD_REQUEST, "Escolha a categoria."))
            .orElseThrow { ApiException(HttpStatus.BAD_REQUEST, "Categoria não encontrada.") }

    private fun validateCoordinates(request: ProviderProfileRequest) {
        if ((request.latitude == null) != (request.longitude == null)) {
            throw ApiException(HttpStatus.BAD_REQUEST, "Informe latitude e longitude juntas.")
        }
    }

    private fun validatePrices(request: ProviderServiceRequest) {
        val min = request.priceMin
        val max = request.priceMax
        if (min != null && max != null && min > max) {
            throw ApiException(HttpStatus.BAD_REQUEST, "O preço mínimo não pode ser maior que o máximo.")
        }
    }

    private fun Provider.applyFrom(request: ProviderProfileRequest) {
        bio = request.bio?.trim()?.ifEmpty { null }
        responseTime = request.responseTime?.trim()?.ifEmpty { null }
        latitude = request.latitude
        longitude = request.longitude
        available = request.available
    }
}

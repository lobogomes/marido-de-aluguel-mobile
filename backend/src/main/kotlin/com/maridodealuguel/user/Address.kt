package com.maridodealuguel.user

import com.maridodealuguel.auth.Access
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.common.userId
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.stereotype.Repository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.*
import java.time.LocalDateTime
import java.util.UUID

@Entity
@Table(name = "user_addresses")
class Address(
    @Id
    @Column(columnDefinition = "uuid", updatable = false)
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id", nullable = false, columnDefinition = "uuid", updatable = false)
    val userId: UUID,

    @Column(nullable = false, length = 50)
    var label: String,

    @Column(nullable = false)
    var street: String,

    @Column(length = 100)
    var complement: String? = null,

    @Column(length = 100)
    var district: String? = null,

    @Column(nullable = false, length = 100)
    var city: String,

    @Column(nullable = false, length = 2)
    var state: String,

    @Column(name = "zip_code", length = 9)
    var zipCode: String? = null,

    @Column(name = "is_default", nullable = false)
    var isDefault: Boolean = false,

    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: LocalDateTime = LocalDateTime.now()
)

@Repository
interface AddressRepository : JpaRepository<Address, UUID> {
    fun findByUserIdOrderByIsDefaultDescCreatedAtAsc(userId: UUID): List<Address>
    fun countByUserId(userId: UUID): Long
    fun deleteByUserId(userId: UUID)
}

data class AddressRequest(
    @field:NotBlank(message = "Dê um nome ao endereço, ex.: Casa.")
    @field:Size(max = 50, message = "O nome pode ter no máximo 50 caracteres.")
    val label: String? = null,
    @field:NotBlank(message = "Informe rua e número.")
    @field:Size(max = 255, message = "Rua e número podem ter no máximo 255 caracteres.")
    val street: String? = null,
    @field:Size(max = 100, message = "O complemento pode ter no máximo 100 caracteres.")
    val complement: String? = null,
    @field:Size(max = 100, message = "O bairro pode ter no máximo 100 caracteres.")
    val district: String? = null,
    @field:NotBlank(message = "Informe a cidade.")
    @field:Size(max = 100, message = "A cidade pode ter no máximo 100 caracteres.")
    val city: String? = null,
    @field:NotBlank(message = "Informe o estado.")
    @field:Pattern(regexp = "^[A-Za-z]{2}$", message = "Use a sigla do estado, ex.: SP.")
    val state: String? = null,
    @field:Pattern(regexp = """^(\d{5}-?\d{3})?$""", message = "CEP inválido.")
    val zipCode: String? = null,
    val isDefault: Boolean = false
)

data class AddressResponse(
    val id: String,
    val label: String,
    val street: String,
    val complement: String?,
    val district: String?,
    val city: String,
    val state: String,
    val zipCode: String?,
    val isDefault: Boolean
)

@Service
class AddressService(private val repository: AddressRepository) {

    fun list(userId: UUID): List<AddressResponse> =
        repository.findByUserIdOrderByIsDefaultDescCreatedAtAsc(userId).map { it.toResponse() }

    /** O primeiro endereço já vira o padrão. */
    @Transactional
    fun create(userId: UUID, request: AddressRequest): AddressResponse {
        val count = repository.countByUserId(userId)
        if (count >= MAX_ADDRESSES) {
            throw ApiException(HttpStatus.CONFLICT, "Você pode salvar até $MAX_ADDRESSES endereços.")
        }
        val address = Address(userId = userId, label = "", street = "", city = "", state = "").apply { applyFrom(request) }
        val makeDefault = request.isDefault || count == 0L
        if (makeDefault) clearDefault(userId)
        address.isDefault = makeDefault
        return repository.save(address).toResponse()
    }

    @Transactional
    fun update(userId: UUID, addressId: UUID, request: AddressRequest): AddressResponse {
        val address = findOwn(userId, addressId).apply { applyFrom(request) }
        if (request.isDefault && !address.isDefault) {
            clearDefault(userId)
            address.isDefault = true
        }
        return repository.save(address).toResponse()
    }

    /** Apagou o padrão: o mais antigo que sobrou vira o padrão. */
    @Transactional
    fun delete(userId: UUID, addressId: UUID) {
        val address = findOwn(userId, addressId)
        repository.delete(address)
        repository.flush()
        if (address.isDefault) {
            repository.findByUserIdOrderByIsDefaultDescCreatedAtAsc(userId).firstOrNull()
                ?.let { it.isDefault = true; repository.save(it) }
        }
    }

    private fun clearDefault(userId: UUID) {
        repository.findByUserIdOrderByIsDefaultDescCreatedAtAsc(userId)
            .filter { it.isDefault }
            .forEach { it.isDefault = false; repository.save(it) }
    }

    /** Endereço de outra pessoa responde 404, como se não existisse. */
    private fun findOwn(userId: UUID, addressId: UUID): Address =
        repository.findById(addressId).filter { it.userId == userId }
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Endereço não encontrado.") }

    private fun Address.applyFrom(r: AddressRequest) {
        label = r.label.orEmpty().trim()
        street = r.street.orEmpty().trim()
        complement = r.complement?.trim()?.ifEmpty { null }
        district = r.district?.trim()?.ifEmpty { null }
        city = r.city.orEmpty().trim()
        state = r.state.orEmpty().trim().uppercase()
        zipCode = r.zipCode?.filter(Char::isDigit)?.ifEmpty { null }?.let { "${it.take(5)}-${it.drop(5)}" }
    }

    private fun Address.toResponse() = AddressResponse(
        id = id.toString(),
        label = label,
        street = street,
        complement = complement,
        district = district,
        city = city,
        state = state,
        zipCode = zipCode,
        isDefault = isDefault
    )

    companion object {
        const val MAX_ADDRESSES = 10
    }
}

@RestController
@RequestMapping("/api/users/me/addresses")
class AddressController(private val service: AddressService) {

    @PreAuthorize(Access.PROFILE_READ)
    @GetMapping
    fun list(authentication: Authentication): ResponseEntity<List<AddressResponse>> =
        ResponseEntity.ok(service.list(authentication.userId()))

    @PreAuthorize(Access.PROFILE_WRITE)
    @PostMapping
    fun create(authentication: Authentication, @Valid @RequestBody request: AddressRequest): ResponseEntity<AddressResponse> =
        ResponseEntity.status(HttpStatus.CREATED).body(service.create(authentication.userId(), request))

    @PreAuthorize(Access.PROFILE_WRITE)
    @PutMapping("/{id}")
    fun update(
        authentication: Authentication,
        @PathVariable id: UUID,
        @Valid @RequestBody request: AddressRequest
    ): ResponseEntity<AddressResponse> = ResponseEntity.ok(service.update(authentication.userId(), id, request))

    @PreAuthorize(Access.PROFILE_WRITE)
    @DeleteMapping("/{id}")
    fun delete(authentication: Authentication, @PathVariable id: UUID): ResponseEntity<Void> {
        service.delete(authentication.userId(), id)
        return ResponseEntity.noContent().build()
    }
}

/** Conta excluída: os endereços são dados pessoais e saem junto. */
@org.springframework.stereotype.Component
class AddressAccountCleanup(private val repository: AddressRepository) {
    @org.springframework.context.event.EventListener
    fun onAccountDeleted(event: AccountDeletedEvent) {
        repository.deleteByUserId(event.userId)
    }
}

package com.maridodealuguel.provider

import com.maridodealuguel.auth.Access
import com.maridodealuguel.common.userId
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

/**
 * Perfil do prestador logado. Separado do [ProviderController], que é a vitrine pública.
 * O `SecurityConfig` exige token em `/api/providers/me` (e subcaminhos) antes de liberar a vitrine pública.
 */
@RestController
@RequestMapping("/api/providers/me")
class ProviderProfileController(
    private val profileService: ProviderProfileService
) {

    @PreAuthorize("${Access.PROVIDER} and ${Access.PROFILE_READ}")
    @GetMapping
    fun getMyProfile(authentication: Authentication): ResponseEntity<ProviderSummaryResponse> =
        ResponseEntity.ok(profileService.getMyProfile(authentication.userId()))

    @PreAuthorize("${Access.PROVIDER} and ${Access.PROFILE_WRITE}")
    @PostMapping
    fun createProfile(
        authentication: Authentication,
        @Valid @RequestBody request: ProviderProfileRequest
    ): ResponseEntity<ProviderSummaryResponse> =
        ResponseEntity.status(HttpStatus.CREATED).body(profileService.createProfile(authentication.userId(), request))

    @PreAuthorize("${Access.PROVIDER} and ${Access.PROFILE_WRITE}")
    @PutMapping
    fun updateProfile(
        authentication: Authentication,
        @Valid @RequestBody request: ProviderProfileRequest
    ): ResponseEntity<ProviderSummaryResponse> =
        ResponseEntity.ok(profileService.updateProfile(authentication.userId(), request))

    @PreAuthorize("${Access.PROVIDER} and ${Access.PROFILE_WRITE}")
    @PostMapping("/services")
    fun addService(
        authentication: Authentication,
        @Valid @RequestBody request: ProviderServiceRequest
    ): ResponseEntity<ProviderServiceResponse> =
        ResponseEntity.status(HttpStatus.CREATED).body(profileService.addService(authentication.userId(), request))

    @PreAuthorize("${Access.PROVIDER} and ${Access.PROFILE_WRITE}")
    @PutMapping("/services/{serviceId}")
    fun updateService(
        authentication: Authentication,
        @PathVariable serviceId: Int,
        @Valid @RequestBody request: ProviderServiceRequest
    ): ResponseEntity<ProviderServiceResponse> =
        ResponseEntity.ok(profileService.updateService(authentication.userId(), serviceId, request))

    @PreAuthorize("${Access.PROVIDER} and ${Access.PROFILE_WRITE}")
    @DeleteMapping("/services/{serviceId}")
    fun removeService(authentication: Authentication, @PathVariable serviceId: Int): ResponseEntity<Void> {
        profileService.removeService(authentication.userId(), serviceId)
        return ResponseEntity.noContent().build()
    }
}

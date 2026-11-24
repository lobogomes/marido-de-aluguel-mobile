package com.maridodealuguel.provider

import com.maridodealuguel.common.PageResponse
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api/providers")
class ProviderController(
    private val providerService: ProviderService
) {

    @GetMapping
    fun searchProviders(
        @RequestParam(required = false) latitude: Double?,
        @RequestParam(required = false) longitude: Double?,
        @RequestParam(required = false, defaultValue = "50.0") radiusKm: Double?,
        @RequestParam(required = false) categoryId: Int?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): ResponseEntity<PageResponse<ProviderSummaryResponse>> {
        val result = providerService.searchProviders(latitude, longitude, radiusKm, categoryId, page, size)
        return ResponseEntity.ok(result)
    }

    @GetMapping("/{id}")
    fun getProvider(@PathVariable id: UUID): ResponseEntity<ProviderSummaryResponse> {
        val provider = providerService.getProviderById(id)
        return ResponseEntity.ok(provider)
    }
}

package com.maridodealuguel.provider

import com.maridodealuguel.review.ReviewRepository
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable

class ProviderServiceTest {

    private val providerRepository = mockk<ProviderRepository>()
    private val service = ProviderService(providerRepository, mockk(), mockk<ReviewRepository>(), mockk<PaymentReadiness>())

    @Test
    fun `busca por distancia quando latitude, longitude e raio sao informados`() {
        every { providerRepository.findNearbyProviders(any(), any(), any(), any(), any()) } returns Page.empty()

        val result = service.searchProviders(-23.55, -46.63, 10.0, 1, 0, 20)

        verify { providerRepository.findNearbyProviders(-23.55, -46.63, 10.0, 1, any<Pageable>()) }
        verify(exactly = 0) { providerRepository.findAvailableProviders(any(), any()) }
        assertEquals(0, result.totalElements)
    }

    @Test
    fun `lista disponiveis sem filtro de distancia quando falta coordenada`() {
        every { providerRepository.findAvailableProviders(any(), any()) } returns Page.empty()

        service.searchProviders(null, -46.63, 10.0, null, 0, 20)

        verify { providerRepository.findAvailableProviders(null, any<Pageable>()) }
        verify(exactly = 0) { providerRepository.findNearbyProviders(any(), any(), any(), any(), any()) }
    }

    @Test
    fun `lista disponiveis quando o raio nao e informado`() {
        every { providerRepository.findAvailableProviders(any(), any()) } returns Page.empty()

        service.searchProviders(-23.55, -46.63, null, 2, 0, 20)

        verify { providerRepository.findAvailableProviders(2, any<Pageable>()) }
    }
}

package com.maridodealuguel.provider

import com.maridodealuguel.category.ServiceCategoryRepository
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.testing.Fixtures
import com.maridodealuguel.user.UserRepository
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.context.ApplicationEventPublisher
import org.springframework.http.HttpStatus
import java.math.BigDecimal
import java.util.Optional
import java.util.UUID

class ProviderProfileServiceTest {

    private val providerRepository = mockk<ProviderRepository>()
    private val serviceRepository = mockk<ProviderServiceEntityRepository>()
    private val categoryRepository = mockk<ServiceCategoryRepository>()
    private val userRepository = mockk<UserRepository>()
    private val providerService = mockk<ProviderService>()
    private val events = mockk<ApplicationEventPublisher>(relaxed = true)
    private val service = ProviderProfileService(
        providerRepository, serviceRepository, categoryRepository, userRepository, providerService, events
    )

    private val summary = mockk<ProviderSummaryResponse>()

    init {
        every { providerService.summaryOf(any()) } returns summary
        every { providerRepository.save(any()) } answers { firstArg() }
        every { serviceRepository.save(any()) } answers { firstArg() }
    }

    private fun givenProvider(): Provider {
        val provider = Fixtures.provider()
        every { providerRepository.findByUserId(provider.user.id) } returns provider
        return provider
    }

    @Test
    fun `cria o perfil do prestador com localizacao`() {
        val user = Fixtures.user(com.maridodealuguel.user.UserType.PROVIDER)
        every { providerRepository.findByUserId(user.id) } returns null
        every { userRepository.findById(user.id) } returns Optional.of(user)
        val saved = slot<Provider>()
        every { providerRepository.save(capture(saved)) } answers { firstArg() }

        service.createProfile(user.id, ProviderProfileRequest(bio = "  Eletricista  ", latitude = -23.5, longitude = -46.6))

        assertEquals(user.id, saved.captured.user.id)
        assertEquals("Eletricista", saved.captured.bio)
        assertEquals(-23.5, saved.captured.latitude)
        verify { events.publishEvent(ProviderProfileCreatedEvent(saved.captured.id)) }
    }

    @Test
    fun `nao cria um segundo perfil (409)`() {
        val provider = givenProvider()

        val ex = assertThrows<ApiException> { service.createProfile(provider.user.id, ProviderProfileRequest()) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
    }

    @Test
    fun `latitude sem longitude responde 400`() {
        val provider = givenProvider()

        val ex = assertThrows<ApiException> {
            service.updateProfile(provider.user.id, ProviderProfileRequest(latitude = -23.5))
        }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
    }

    @Test
    fun `atualizar troca bio vazia por nulo e muda a disponibilidade`() {
        val provider = givenProvider().apply { bio = "antiga" }

        service.updateProfile(provider.user.id, ProviderProfileRequest(bio = " ", available = false))

        assertNull(provider.bio)
        assertEquals(false, provider.available)
    }

    @Test
    fun `sem perfil responde 404`() {
        every { providerRepository.findByUserId(any()) } returns null

        val ex = assertThrows<ApiException> { service.getMyProfile(UUID.randomUUID()) }

        assertEquals(HttpStatus.NOT_FOUND, ex.status)
    }

    @Test
    fun `adiciona servico na categoria informada`() {
        val provider = givenProvider()
        every { categoryRepository.findById(1) } returns Optional.of(Fixtures.category(1))

        val result = service.addService(
            provider.user.id,
            ProviderServiceRequest(categoryId = 1, serviceName = " Tomadas ", priceMin = BigDecimal("80"), priceMax = BigDecimal("150"))
        )

        assertEquals("Tomadas", result.serviceName)
        assertEquals(1, result.categoryId)
        assertEquals(80.0, result.priceMin)
    }

    @Test
    fun `preco minimo maior que o maximo responde 400`() {
        val provider = givenProvider()

        val ex = assertThrows<ApiException> {
            service.addService(
                provider.user.id,
                ProviderServiceRequest(categoryId = 1, serviceName = "x", priceMin = BigDecimal("200"), priceMax = BigDecimal("100"))
            )
        }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
    }

    @Test
    fun `categoria inexistente responde 400`() {
        val provider = givenProvider()
        every { categoryRepository.findById(99) } returns Optional.empty()

        val ex = assertThrows<ApiException> {
            service.addService(provider.user.id, ProviderServiceRequest(categoryId = 99, serviceName = "x"))
        }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
    }

    @Test
    fun `edita o proprio servico`() {
        val provider = givenProvider()
        val entity = Fixtures.providerService(provider)
        every { serviceRepository.findById(entity.id) } returns Optional.of(entity)
        every { categoryRepository.findById(2) } returns Optional.of(Fixtures.category(2))

        service.updateService(provider.user.id, entity.id, ProviderServiceRequest(categoryId = 2, serviceName = "Chuveiro"))

        assertEquals("Chuveiro", entity.serviceName)
        assertEquals(2, entity.category.id)
    }

    @Test
    fun `nao mexe no servico de outro prestador (404)`() {
        val provider = givenProvider()
        val othersService = Fixtures.providerService(Fixtures.provider())
        every { serviceRepository.findById(othersService.id) } returns Optional.of(othersService)

        val ex = assertThrows<ApiException> { service.removeService(provider.user.id, othersService.id) }

        assertEquals(HttpStatus.NOT_FOUND, ex.status)
        verify(exactly = 0) { serviceRepository.delete(any()) }
    }

    @Test
    fun `remove o proprio servico`() {
        val provider = givenProvider()
        val entity = Fixtures.providerService(provider)
        every { serviceRepository.findById(entity.id) } returns Optional.of(entity)
        every { serviceRepository.delete(entity) } returns Unit

        service.removeService(provider.user.id, entity.id)

        verify { serviceRepository.delete(entity) }
    }
}

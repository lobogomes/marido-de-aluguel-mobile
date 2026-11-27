package com.maridodealuguel.provider

import com.maridodealuguel.auth.AuthProperties
import com.maridodealuguel.auth.RsaKeyProvider
import com.maridodealuguel.common.PageResponse
import com.maridodealuguel.config.SecurityConfig
import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.TestConfiguration
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Import
import org.springframework.core.env.Environment
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status

/** A busca de prestadores é pública; o resto da API continua exigindo token. */
@WebMvcTest(ProviderController::class)
@Import(SecurityConfig::class, ProviderControllerSecurityTest.Beans::class)
@ActiveProfiles("test")
class ProviderControllerSecurityTest {

    @TestConfiguration
    class Beans {
        @Bean fun providerService(): ProviderService = mockk(relaxed = true)
        @Bean fun authProperties() = AuthProperties()
        @Bean fun rsaKeyProvider(properties: AuthProperties, environment: Environment) =
            RsaKeyProvider(properties, environment)
    }

    @Autowired lateinit var mockMvc: MockMvc
    @Autowired lateinit var providerService: ProviderService

    @Test
    fun `busca de prestadores funciona sem token`() {
        every { providerService.searchProviders(any(), any(), any(), any(), any(), any()) } returns
            PageResponse(emptyList(), 0, 20, 0, 0, true)

        mockMvc.perform(get("/api/providers")).andExpect(status().isOk)
    }

    @Test
    fun `escrita em providers continua exigindo token`() {
        mockMvc.perform(post("/api/providers")).andExpect(status().isUnauthorized)
    }
}

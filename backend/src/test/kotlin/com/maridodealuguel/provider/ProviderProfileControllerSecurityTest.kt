package com.maridodealuguel.provider

import com.maridodealuguel.auth.AuthProperties
import com.maridodealuguel.auth.RsaKeyProvider
import com.maridodealuguel.config.SecurityConfig
import io.mockk.mockk
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.TestConfiguration
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Import
import org.springframework.core.env.Environment
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.util.UUID

/** `/providers/me` exige token mesmo no GET, apesar de a vitrine `GET /providers` ser pública. */
@WebMvcTest(ProviderProfileController::class, ProviderController::class)
@Import(SecurityConfig::class, ProviderProfileControllerSecurityTest.Beans::class)
@ActiveProfiles("test")
class ProviderProfileControllerSecurityTest {

    @TestConfiguration
    class Beans {
        @Bean fun providerProfileService(): ProviderProfileService = mockk(relaxed = true)
        @Bean fun providerService(): ProviderService = mockk(relaxed = true)
        @Bean fun authProperties() = AuthProperties()
        @Bean fun rsaKeyProvider(properties: AuthProperties, environment: Environment) =
            RsaKeyProvider(properties, environment)
    }

    @Autowired lateinit var mockMvc: MockMvc

    private fun token(role: String, vararg scopes: String) = jwt()
        .jwt { it.subject(UUID.randomUUID().toString()).claim("role", role) }
        .authorities(scopes.map { SimpleGrantedAuthority("SCOPE_$it") } + SimpleGrantedAuthority("ROLE_$role"))

    @Test
    fun `GET me sem token responde 401`() {
        mockMvc.perform(get("/api/providers/me")).andExpect(status().isUnauthorized)
    }

    @Test
    fun `cliente nao acessa o perfil de prestador (403)`() {
        mockMvc.perform(get("/api/providers/me").with(token("CLIENT", "profile:read")))
            .andExpect(status().isForbidden)
    }

    @Test
    fun `prestador le o proprio perfil`() {
        mockMvc.perform(get("/api/providers/me").with(token("PROVIDER", "profile:read")))
            .andExpect(status().isOk)
    }

    @Test
    fun `cadastrar servico exige profile-write`() {
        mockMvc.perform(
            post("/api/providers/me/services").with(token("PROVIDER", "profile:read"))
                .contentType("application/json")
                .content("""{"categoryId":1,"serviceName":"Tomadas"}""")
        ).andExpect(status().isForbidden)
    }

    @Test
    fun `servico sem nome responde 400`() {
        mockMvc.perform(
            post("/api/providers/me/services").with(token("PROVIDER", "profile:write"))
                .contentType("application/json")
                .content("""{"categoryId":1}""")
        ).andExpect(status().isBadRequest)
    }

    @Test
    fun `vitrine publica continua sem token`() {
        mockMvc.perform(get("/api/providers/${UUID.randomUUID()}")).andExpect(status().isOk)
    }
}

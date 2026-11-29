package com.maridodealuguel.notification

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
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.util.UUID

@WebMvcTest(DeviceController::class)
@Import(SecurityConfig::class, DeviceControllerSecurityTest.Beans::class)
@ActiveProfiles("test")
class DeviceControllerSecurityTest {

    @TestConfiguration
    class Beans {
        @Bean fun deviceService(): DeviceService = mockk(relaxed = true)
        @Bean fun authProperties() = AuthProperties()
        @Bean fun rsaKeyProvider(properties: AuthProperties, environment: Environment) =
            RsaKeyProvider(properties, environment)
    }

    @Autowired lateinit var mockMvc: MockMvc

    private fun token(role: String) = jwt()
        .jwt { it.subject(UUID.randomUUID().toString()).claim("role", role) }
        .authorities(SimpleGrantedAuthority("SCOPE_profile:write"), SimpleGrantedAuthority("ROLE_$role"))

    @Test
    fun `registrar aparelho exige token`() {
        mockMvc.perform(post("/api/users/me/devices").contentType("application/json").content("{}"))
            .andExpect(status().isUnauthorized)
    }

    @Test
    fun `cliente e prestador registram o aparelho`() {
        for (role in listOf("CLIENT", "PROVIDER")) {
            mockMvc.perform(
                post("/api/users/me/devices").with(token(role))
                    .contentType("application/json")
                    .content("""{"token":"ExponentPushToken[abc]","platform":"android"}""")
            ).andExpect(status().isNoContent)
        }
    }

    @Test
    fun `plataforma invalida responde 400 em portugues`() {
        mockMvc.perform(
            post("/api/users/me/devices").with(token("CLIENT"))
                .contentType("application/json")
                .content("""{"token":"ExponentPushToken[abc]","platform":"windows"}""")
        )
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.fieldErrors.platform").value("Plataforma do aparelho inválida."))
    }

    @Test
    fun `remover aparelho usa o token na query`() {
        mockMvc.perform(delete("/api/users/me/devices").param("token", "ExponentPushToken[abc]").with(token("CLIENT")))
            .andExpect(status().isNoContent)
    }
}

package com.maridodealuguel.payment

import com.maridodealuguel.auth.AuthProperties
import com.maridodealuguel.auth.RsaKeyProvider
import com.maridodealuguel.config.SecurityConfig
import io.mockk.mockk
import org.hamcrest.Matchers.containsString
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
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.content
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.util.UUID

/** Conectar a conta exige prestador logado; as páginas de retorno do Mercado Pago são públicas. */
@WebMvcTest(SellerAccountController::class, MercadoPagoPublicController::class)
@Import(SecurityConfig::class, SellerAccountControllerSecurityTest.Beans::class)
@ActiveProfiles("test")
class SellerAccountControllerSecurityTest {

    @TestConfiguration
    class Beans {
        @Bean fun sellerAccountService(): SellerAccountService = mockk(relaxed = true)
        @Bean fun authProperties() = AuthProperties()
        @Bean fun rsaKeyProvider(properties: AuthProperties, environment: Environment) =
            RsaKeyProvider(properties, environment)
    }

    @Autowired lateinit var mockMvc: MockMvc

    private fun token(role: String, vararg scopes: String) = jwt()
        .jwt { it.subject(UUID.randomUUID().toString()).claim("role", role) }
        .authorities(scopes.map { SimpleGrantedAuthority("SCOPE_$it") } + SimpleGrantedAuthority("ROLE_$role"))

    @Test
    fun `status da conta exige token`() {
        mockMvc.perform(get("/api/providers/me/mercadopago")).andExpect(status().isUnauthorized)
    }

    @Test
    fun `cliente nao conecta conta de recebimento (403)`() {
        mockMvc.perform(post("/api/providers/me/mercadopago/connect").with(token("CLIENT", "profile:write")))
            .andExpect(status().isForbidden)
    }

    @Test
    fun `prestador pede a url de conexao`() {
        mockMvc.perform(post("/api/providers/me/mercadopago/connect").with(token("PROVIDER", "profile:write")))
            .andExpect(status().isOk)
    }

    @Test
    fun `volta do OAuth e publica e responde uma pagina`() {
        mockMvc.perform(get("/api/public/mercadopago/oauth/callback").param("code", "x").param("state", "y"))
            .andExpect(status().isOk)
            .andExpect(content().string(containsString("Conta conectada")))
    }

    @Test
    fun `retorno do checkout e publico e nao ecoa parametros`() {
        mockMvc.perform(get("/api/public/mercadopago/return").param("status", "<script>"))
            .andExpect(status().isOk)
            .andExpect(content().string(org.hamcrest.Matchers.not(containsString("<script>"))))
    }
}

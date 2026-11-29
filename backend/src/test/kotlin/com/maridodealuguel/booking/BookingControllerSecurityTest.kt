package com.maridodealuguel.booking

import com.maridodealuguel.auth.AuthProperties
import com.maridodealuguel.auth.RsaKeyProvider
import com.maridodealuguel.config.SecurityConfig
import com.maridodealuguel.common.PageResponse
import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.TestConfiguration
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Import
import org.springframework.core.env.Environment
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.util.UUID

/** Prova a autorização por role e scope na API (cadeia do Resource Server), sem banco de dados. */
@WebMvcTest(BookingController::class)
@Import(SecurityConfig::class, BookingControllerSecurityTest.Beans::class)
@ActiveProfiles("test")
class BookingControllerSecurityTest {

    @TestConfiguration
    class Beans {
        @Bean fun bookingService(): BookingService = mockk(relaxed = true)
        @Bean fun authProperties() = AuthProperties()
        @Bean fun rsaKeyProvider(properties: AuthProperties, environment: Environment) =
            RsaKeyProvider(properties, environment)
    }

    @Autowired lateinit var mockMvc: MockMvc
    @Autowired lateinit var bookingService: BookingService

    private fun token(role: String, vararg scopes: String) = jwt()
        .jwt { it.subject(UUID.randomUUID().toString()).claim("role", role) }
        .authorities(
            (scopes.map { org.springframework.security.core.authority.SimpleGrantedAuthority("SCOPE_$it") } +
                org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_$role"))
        )

    @Test
    fun `sem token responde 401`() {
        mockMvc.perform(get("/api/bookings/client")).andExpect(status().isUnauthorized)
    }

    @Test
    fun `cliente com scope lista seus agendamentos`() {
        every { bookingService.getBookingsByClient(any(), any(), any(), any()) } returns
            PageResponse(emptyList(), 0, 20, 0, 0, true)

        mockMvc.perform(get("/api/bookings/client").with(token("CLIENT", "booking:read")))
            .andExpect(status().isOk)
    }

    @Test
    fun `status aceita varios valores separados por virgula`() {
        every { bookingService.getBookingsByClient(any(), any(), any(), any()) } returns
            PageResponse(emptyList(), 0, 20, 0, 0, true)

        mockMvc.perform(
            get("/api/bookings/client").param("status", "PENDING,CONFIRMED").with(token("CLIENT", "booking:read"))
        ).andExpect(status().isOk)

        io.mockk.verify {
            bookingService.getBookingsByClient(any(), listOf(BookingStatus.PENDING, BookingStatus.CONFIRMED), 0, 20)
        }
    }

    @Test
    fun `prestador nao acessa a lista de agendamentos de cliente (403)`() {
        mockMvc.perform(get("/api/bookings/client").with(token("PROVIDER", "booking:read")))
            .andExpect(status().isForbidden)
    }

    @Test
    fun `cliente sem o scope booking-read recebe 403`() {
        mockMvc.perform(get("/api/bookings/client").with(token("CLIENT", "profile:read")))
            .andExpect(status().isForbidden)
    }

    @Test
    fun `prestador nao cria agendamento (403)`() {
        mockMvc.perform(
            post("/api/bookings").with(token("PROVIDER", "booking:write"))
                .contentType("application/json")
                .content("""{"providerId":"${UUID.randomUUID()}","service":"Trocar chuveiro"}""")
        ).andExpect(status().isForbidden)
    }
}

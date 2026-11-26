package com.maridodealuguel.auth

import com.maridodealuguel.common.ApiException
import com.maridodealuguel.user.User
import com.maridodealuguel.user.UserRepository
import com.maridodealuguel.user.UserType
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder

class AuthServiceTest {

    private val userRepository = mockk<UserRepository>()
    private val passwordEncoder = BCryptPasswordEncoder()
    private val service = AuthService(userRepository, passwordEncoder)

    private val request = RegisterRequest(
        name = "Maria Silva",
        email = "maria@email.com",
        phone = "11999999999",
        password = "segredo123",
        type = UserType.PROVIDER
    )

    @Test
    fun `cadastro salva o usuario com a senha em hash e nao devolve token`() {
        val saved = slot<User>()
        every { userRepository.findByEmail(request.email) } returns null
        every { userRepository.save(capture(saved)) } answers { saved.captured }

        val response = service.register(request)

        assertNotEquals(request.password, saved.captured.passwordHash)
        assertEquals(true, passwordEncoder.matches(request.password, saved.captured.passwordHash))
        assertEquals(saved.captured.id.toString(), response.userId)
        assertEquals(UserType.PROVIDER, response.userType)
        assertEquals(request.email, response.email)
    }

    @Test
    fun `cadastro com e-mail ja existente responde 409`() {
        every { userRepository.findByEmail(request.email) } returns mockk<User>()

        val ex = assertThrows(ApiException::class.java) { service.register(request) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
        verify(exactly = 0) { userRepository.save(any()) }
    }
}

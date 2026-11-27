package com.maridodealuguel.auth

import com.maridodealuguel.user.User
import com.maridodealuguel.user.UserRepository
import com.maridodealuguel.user.UserType
import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.springframework.security.core.userdetails.UsernameNotFoundException

class AppUserDetailsServiceTest {

    private val userRepository = mockk<UserRepository>()
    private val service = AppUserDetailsService(userRepository)

    @Test
    fun `carrega usuario por e-mail com hash e role do tipo`() {
        every { userRepository.findByEmail("joao@email.com") } returns User(
            name = "Joao",
            email = "joao@email.com",
            phone = "11999999999",
            passwordHash = "hash-bcrypt",
            type = UserType.PROVIDER
        )

        val details = service.loadUserByUsername("joao@email.com")

        assertEquals("joao@email.com", details.username)
        assertEquals("hash-bcrypt", details.password)
        assertEquals(listOf("ROLE_PROVIDER"), details.authorities.map { it.authority })
    }

    @Test
    fun `e-mail desconhecido lanca UsernameNotFoundException`() {
        every { userRepository.findByEmail("x@email.com") } returns null

        assertThrows(UsernameNotFoundException::class.java) { service.loadUserByUsername("x@email.com") }
    }
}

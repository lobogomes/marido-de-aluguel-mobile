package com.maridodealuguel.auth

import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.security.web.csrf.DefaultCsrfToken

class LoginPageControllerTest {

    private val controller = LoginPageController()
    private val csrf = DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "abc123")

    @Test
    fun `pagina em portugues com o token csrf`() {
        val body = controller.loginPage(null, null, csrf).body!!

        assertTrue(body.contains("lang=\"pt-BR\""))
        assertTrue(body.contains("name=\"_csrf\" value=\"abc123\""))
        assertTrue(body.contains("name=\"username\""))
        assertFalse(body.contains("incorretos"))
    }

    @Test
    fun `senha errada mostra o erro em portugues`() {
        val body = controller.loginPage("", null, csrf).body!!

        assertTrue(body.contains("E-mail ou senha incorretos."))
    }
}

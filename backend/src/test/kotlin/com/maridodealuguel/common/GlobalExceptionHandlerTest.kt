package com.maridodealuguel.common

import io.mockk.mockk
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.security.access.AccessDeniedException

/** O app mostra `message` direto ao usuário: tem de estar em português e sem detalhe técnico. */
class GlobalExceptionHandlerTest {

    private val handler = GlobalExceptionHandler()

    @Test
    fun `erro inesperado nao vaza a mensagem da excecao`() {
        val response = handler.handleGenericException(IllegalStateException("could not execute statement; SQL [insert...]"))

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.statusCode)
        assertFalse(response.body!!.message.contains("SQL"))
        assertEquals("Algo deu errado do nosso lado. Tente novamente em instantes.", response.body!!.message)
    }

    @Test
    fun `corpo invalido vira 400 em portugues`() {
        val response = handler.handleUnreadable(HttpMessageNotReadableException("JSON parse error", mockk()))

        assertEquals(HttpStatus.BAD_REQUEST, response.statusCode)
        assertEquals("Dados inválidos. Confira as informações e tente de novo.", response.body!!.message)
    }

    @Test
    fun `acesso negado em portugues`() {
        val response = handler.handleAccessDenied(AccessDeniedException("Access Denied"))

        assertEquals(HttpStatus.FORBIDDEN, response.statusCode)
        assertEquals("Você não tem permissão para fazer isso.", response.body!!.message)
    }

    @Test
    fun `ApiException repassa a mensagem do servico`() {
        val response = handler.handleApiException(ApiException(HttpStatus.CONFLICT, "Este agendamento já está pago."))

        assertEquals("Este agendamento já está pago.", response.body!!.message)
    }
}

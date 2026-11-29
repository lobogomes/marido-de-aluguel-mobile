package com.maridodealuguel.auth

import com.maridodealuguel.user.UserType
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class RegisterRequest(
    @field:NotBlank(message = "Informe o nome.")
    @field:Size(min = 2, max = 255, message = "O nome deve ter entre 2 e 255 caracteres.")
    val name: String,

    @field:NotBlank(message = "Informe o e-mail.")
    @field:Email(message = "E-mail inválido.")
    val email: String,

    @field:NotBlank(message = "Informe o telefone.")
    val phone: String,

    @field:NotBlank(message = "Informe a senha.")
    @field:Size(min = 6, max = 100, message = "A senha deve ter entre 6 e 100 caracteres.")
    val password: String,

    val type: UserType = UserType.CLIENT
)

/** Cadastro só cria a conta; o login segue o fluxo OAuth2 (authorization_code + PKCE). */
data class RegisterResponse(
    val userId: String,
    val name: String,
    val email: String,
    val userType: UserType
)

package com.maridodealuguel.auth

import com.maridodealuguel.user.UserType
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class RegisterRequest(
    @field:NotBlank(message = "Name is required")
    @field:Size(min = 2, max = 255, message = "Name must be between 2 and 255 characters")
    val name: String,

    @field:NotBlank(message = "Email is required")
    @field:Email(message = "Invalid email format")
    val email: String,

    @field:NotBlank(message = "Phone is required")
    val phone: String,

    @field:NotBlank(message = "Password is required")
    @field:Size(min = 6, max = 100, message = "Password must be between 6 and 100 characters")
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

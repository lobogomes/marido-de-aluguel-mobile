package com.maridodealuguel.auth

import com.maridodealuguel.common.ApiException
import com.maridodealuguel.user.User
import com.maridodealuguel.user.UserRepository
import org.springframework.http.HttpStatus
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
class AuthService(
    private val userRepository: UserRepository,
    private val passwordEncoder: PasswordEncoder
) {

    @Transactional
    fun register(request: RegisterRequest): RegisterResponse {
        if (userRepository.findByEmail(request.email) != null) {
            throw ApiException(HttpStatus.CONFLICT, "Este e-mail já está cadastrado.")
        }

        val user = userRepository.save(
            User(
                name = request.name,
                email = request.email,
                phone = request.phone,
                passwordHash = checkNotNull(passwordEncoder.encode(request.password)),
                type = request.type
            )
        )

        return RegisterResponse(
            userId = user.id.toString(),
            name = user.name,
            email = user.email,
            userType = user.type
        )
    }
}

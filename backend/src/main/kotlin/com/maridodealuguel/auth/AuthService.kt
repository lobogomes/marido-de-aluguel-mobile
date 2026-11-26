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
    private val passwordEncoder: PasswordEncoder,
    private val jwtUtil: JwtUtil
) {

    @Transactional
    fun register(request: RegisterRequest): AuthResponse {
        if (userRepository.findByEmail(request.email) != null) {
            throw ApiException(HttpStatus.CONFLICT, "Email already registered")
        }

        val user = User(
            name = request.name,
            email = request.email,
            phone = request.phone,
            passwordHash = checkNotNull(passwordEncoder.encode(request.password)),
            type = request.type
        )

        val savedUser = userRepository.save(user)

        val accessToken = jwtUtil.generateAccessToken(savedUser.id.toString(), savedUser.email)
        val refreshToken = jwtUtil.generateRefreshToken(savedUser.id.toString(), savedUser.email)

        return AuthResponse(
            accessToken = accessToken,
            refreshToken = refreshToken,
            userId = savedUser.id.toString(),
            name = savedUser.name,
            email = savedUser.email,
            userType = savedUser.type
        )
    }

    fun login(request: LoginRequest): AuthResponse {
        val user = userRepository.findByEmail(request.email)
            ?: throw ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password")

        if (!passwordEncoder.matches(request.password, user.passwordHash)) {
            throw ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password")
        }

        val accessToken = jwtUtil.generateAccessToken(user.id.toString(), user.email)
        val refreshToken = jwtUtil.generateRefreshToken(user.id.toString(), user.email)

        return AuthResponse(
            accessToken = accessToken,
            refreshToken = refreshToken,
            userId = user.id.toString(),
            name = user.name,
            email = user.email,
            userType = user.type
        )
    }

    fun refreshToken(request: RefreshTokenRequest): AuthResponse {
        if (!jwtUtil.validateToken(request.refreshToken)) {
            throw ApiException(HttpStatus.UNAUTHORIZED, "Invalid or expired refresh token")
        }

        val userId = jwtUtil.getUserIdFromToken(request.refreshToken)
        val email = jwtUtil.getEmailFromToken(request.refreshToken)

        val user = userRepository.findByEmail(email)
            ?: throw ApiException(HttpStatus.UNAUTHORIZED, "User not found")

        val accessToken = jwtUtil.generateAccessToken(userId, email)
        val newRefreshToken = jwtUtil.generateRefreshToken(userId, email)

        return AuthResponse(
            accessToken = accessToken,
            refreshToken = newRefreshToken,
            userId = user.id.toString(),
            name = user.name,
            email = user.email,
            userType = user.type
        )
    }
}

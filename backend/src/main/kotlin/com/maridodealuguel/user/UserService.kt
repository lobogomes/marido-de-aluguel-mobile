package com.maridodealuguel.user

import com.maridodealuguel.common.ApiException
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

data class UserProfileResponse(
    val id: String,
    val name: String,
    val email: String,
    val phone: String,
    val type: UserType,
    val avatarUrl: String?,
    val createdAt: String
)

data class UpdateUserRequest(
    val name: String?,
    val phone: String?,
    val avatarUrl: String?
)

@Service
class UserService(
    private val userRepository: UserRepository
) {

    fun getUserById(userId: UUID): User {
        return userRepository.findById(userId)
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Usuário não encontrado.") }
    }

    fun getUserProfile(userId: UUID): UserProfileResponse {
        val user = getUserById(userId)
        return user.toProfileResponse()
    }

    @Transactional
    fun updateUser(userId: UUID, request: UpdateUserRequest): UserProfileResponse {
        val user = getUserById(userId)

        request.name?.let { user.name = it }
        request.phone?.let { user.phone = it }
        request.avatarUrl?.let { user.avatarUrl = it }

        val saved = userRepository.save(user)
        return saved.toProfileResponse()
    }

    private fun User.toProfileResponse() = UserProfileResponse(
        id = id.toString(),
        name = name,
        email = email,
        phone = phone,
        type = type,
        avatarUrl = avatarUrl,
        createdAt = createdAt.toString()
    )
}

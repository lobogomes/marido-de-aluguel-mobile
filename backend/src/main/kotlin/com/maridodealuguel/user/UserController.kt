package com.maridodealuguel.user

import org.springframework.http.ResponseEntity
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api/users")
class UserController(
    private val userService: UserService
) {

    @GetMapping("/me")
    fun getCurrentUser(authentication: Authentication): ResponseEntity<UserProfileResponse> {
        val userId = UUID.fromString(authentication.principal as String)
        val profile = userService.getUserProfile(userId)
        return ResponseEntity.ok(profile)
    }

    @PutMapping("/me")
    fun updateCurrentUser(
        authentication: Authentication,
        @RequestBody request: UpdateUserRequest
    ): ResponseEntity<UserProfileResponse> {
        val userId = UUID.fromString(authentication.principal as String)
        val profile = userService.updateUser(userId, request)
        return ResponseEntity.ok(profile)
    }
}

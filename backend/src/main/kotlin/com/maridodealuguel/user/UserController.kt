package com.maridodealuguel.user

import com.maridodealuguel.auth.Access
import com.maridodealuguel.common.userId
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.http.ResponseEntity
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api/users")
class UserController(
    private val userService: UserService
) {

    @PreAuthorize(Access.PROFILE_READ)
    @GetMapping("/me")
    fun getCurrentUser(authentication: Authentication): ResponseEntity<UserProfileResponse> {
        val userId = authentication.userId()
        val profile = userService.getUserProfile(userId)
        return ResponseEntity.ok(profile)
    }

    @PreAuthorize(Access.PROFILE_WRITE)
    @PutMapping("/me")
    fun updateCurrentUser(
        authentication: Authentication,
        @RequestBody request: UpdateUserRequest
    ): ResponseEntity<UserProfileResponse> {
        val userId = authentication.userId()
        val profile = userService.updateUser(userId, request)
        return ResponseEntity.ok(profile)
    }
}

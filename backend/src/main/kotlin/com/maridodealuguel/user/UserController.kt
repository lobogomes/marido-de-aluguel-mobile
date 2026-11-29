package com.maridodealuguel.user

import com.maridodealuguel.auth.Access
import com.maridodealuguel.common.userId
import jakarta.validation.Valid
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*
import org.springframework.web.multipart.MultipartFile

@RestController
@RequestMapping("/api/users/me")
class UserController(
    private val userService: UserService,
    private val avatarService: AvatarService
) {

    @PreAuthorize(Access.PROFILE_READ)
    @GetMapping
    fun getCurrentUser(authentication: Authentication): ResponseEntity<UserProfileResponse> =
        ResponseEntity.ok(userService.getUserProfile(authentication.userId()))

    @PreAuthorize(Access.PROFILE_WRITE)
    @PutMapping
    fun updateCurrentUser(
        authentication: Authentication,
        @Valid @RequestBody request: UpdateUserRequest
    ): ResponseEntity<UserProfileResponse> =
        ResponseEntity.ok(userService.updateUser(authentication.userId(), request))

    @PreAuthorize(Access.PROFILE_WRITE)
    @PutMapping("/preferences")
    fun updatePreferences(
        authentication: Authentication,
        @Valid @RequestBody request: UpdatePreferencesRequest
    ): ResponseEntity<UserProfileResponse> =
        ResponseEntity.ok(userService.updatePreferences(authentication.userId(), request))

    @PreAuthorize(Access.PROFILE_WRITE)
    @PostMapping("/password")
    fun changePassword(authentication: Authentication, @Valid @RequestBody request: ChangePasswordRequest): ResponseEntity<Void> {
        userService.changePassword(authentication.userId(), request)
        return ResponseEntity.noContent().build()
    }

    /** Exclui a conta (confirmação com a senha no corpo). */
    @PreAuthorize(Access.PROFILE_WRITE)
    @PostMapping("/delete")
    fun deleteAccount(authentication: Authentication, @Valid @RequestBody request: DeleteAccountRequest): ResponseEntity<Void> {
        userService.deleteAccount(authentication.userId(), request)
        return ResponseEntity.noContent().build()
    }

    /** Foto de perfil: JPEG ou PNG até 5 MB; o servidor reduz para 512 px e remove metadados. */
    @PreAuthorize(Access.PROFILE_WRITE)
    @PostMapping("/avatar", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    fun uploadAvatar(authentication: Authentication, @RequestParam("file") file: MultipartFile): ResponseEntity<UserProfileResponse> {
        avatarService.replace(authentication.userId(), file.bytes)
        return ResponseEntity.ok(userService.getUserProfile(authentication.userId()))
    }

    @PreAuthorize(Access.PROFILE_WRITE)
    @DeleteMapping("/avatar")
    fun removeAvatar(authentication: Authentication): ResponseEntity<UserProfileResponse> {
        avatarService.remove(authentication.userId())
        return ResponseEntity.ok(userService.getUserProfile(authentication.userId()))
    }
}

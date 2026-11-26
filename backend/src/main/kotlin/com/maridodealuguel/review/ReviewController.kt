package com.maridodealuguel.review

import com.maridodealuguel.auth.Access
import com.maridodealuguel.common.userId
import org.springframework.security.access.prepost.PreAuthorize
import com.maridodealuguel.common.PageResponse
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api")
class ReviewController(
    private val reviewService: ReviewService
) {

    @PreAuthorize("${Access.CLIENT} and ${Access.REVIEW_WRITE}")
    @PostMapping("/reviews")
    fun createReview(
        authentication: Authentication,
        @Valid @RequestBody request: CreateReviewRequest
    ): ResponseEntity<ReviewResponse> {
        val userId = authentication.userId()
        val review = reviewService.createReview(userId, request)
        return ResponseEntity.status(HttpStatus.CREATED).body(review)
    }

    @GetMapping("/providers/{providerId}/reviews")
    fun getProviderReviews(
        @PathVariable providerId: UUID,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): ResponseEntity<PageResponse<ReviewResponse>> {
        val reviews = reviewService.getReviewsByProvider(providerId, page, size)
        return ResponseEntity.ok(reviews)
    }
}

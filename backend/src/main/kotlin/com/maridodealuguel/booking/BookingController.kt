package com.maridodealuguel.booking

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
@RequestMapping("/api/bookings")
class BookingController(
    private val bookingService: BookingService
) {

    @PreAuthorize("${Access.CLIENT} and ${Access.BOOKING_WRITE}")
    @PostMapping
    fun createBooking(
        authentication: Authentication,
        @Valid @RequestBody request: CreateBookingRequest
    ): ResponseEntity<BookingResponse> {
        val userId = authentication.userId()
        val booking = bookingService.createBooking(userId, request)
        return ResponseEntity.status(HttpStatus.CREATED).body(booking)
    }

    @PreAuthorize(Access.BOOKING_READ)
    @GetMapping("/{id}")
    fun getBooking(
        authentication: Authentication,
        @PathVariable id: UUID
    ): ResponseEntity<BookingResponse> {
        val userId = authentication.userId()
        val booking = bookingService.getBookingById(id, userId)
        return ResponseEntity.ok(booking)
    }

    /** `status` aceita vários valores: `?status=PENDING,CONFIRMED` ou `?status=PENDING&status=CONFIRMED`. */
    @PreAuthorize("${Access.CLIENT} and ${Access.BOOKING_READ}")
    @GetMapping("/client")
    fun getClientBookings(
        authentication: Authentication,
        @RequestParam(required = false) status: List<BookingStatus>?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): ResponseEntity<PageResponse<BookingResponse>> {
        val userId = authentication.userId()
        val bookings = bookingService.getBookingsByClient(userId, status, page, size)
        return ResponseEntity.ok(bookings)
    }

    @PreAuthorize("${Access.PROVIDER} and ${Access.BOOKING_READ}")
    @GetMapping("/provider")
    fun getProviderBookings(
        authentication: Authentication,
        @RequestParam(required = false) status: List<BookingStatus>?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): ResponseEntity<PageResponse<BookingResponse>> {
        val userId = authentication.userId()
        val bookings = bookingService.getBookingsByProvider(userId, status, page, size)
        return ResponseEntity.ok(bookings)
    }

    @PreAuthorize(Access.BOOKING_WRITE)
    @PatchMapping("/{id}/status")
    fun updateBookingStatus(
        authentication: Authentication,
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateBookingStatusRequest
    ): ResponseEntity<BookingResponse> {
        val userId = authentication.userId()
        val booking = bookingService.updateBookingStatus(id, userId, request)
        return ResponseEntity.ok(booking)
    }
}

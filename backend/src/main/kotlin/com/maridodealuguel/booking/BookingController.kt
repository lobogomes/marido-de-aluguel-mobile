package com.maridodealuguel.booking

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

    @PostMapping
    fun createBooking(
        authentication: Authentication,
        @Valid @RequestBody request: CreateBookingRequest
    ): ResponseEntity<BookingResponse> {
        val userId = UUID.fromString(authentication.principal as String)
        val booking = bookingService.createBooking(userId, request)
        return ResponseEntity.status(HttpStatus.CREATED).body(booking)
    }

    @GetMapping("/{id}")
    fun getBooking(
        authentication: Authentication,
        @PathVariable id: UUID
    ): ResponseEntity<BookingResponse> {
        val userId = UUID.fromString(authentication.principal as String)
        val booking = bookingService.getBookingById(id, userId)
        return ResponseEntity.ok(booking)
    }

    @GetMapping("/client")
    fun getClientBookings(
        authentication: Authentication,
        @RequestParam(required = false) status: BookingStatus?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): ResponseEntity<PageResponse<BookingResponse>> {
        val userId = UUID.fromString(authentication.principal as String)
        val bookings = bookingService.getBookingsByClient(userId, status, page, size)
        return ResponseEntity.ok(bookings)
    }

    @GetMapping("/provider")
    fun getProviderBookings(
        authentication: Authentication,
        @RequestParam(required = false) status: BookingStatus?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): ResponseEntity<PageResponse<BookingResponse>> {
        val userId = UUID.fromString(authentication.principal as String)
        val bookings = bookingService.getBookingsByProvider(userId, status, page, size)
        return ResponseEntity.ok(bookings)
    }

    @PatchMapping("/{id}/status")
    fun updateBookingStatus(
        authentication: Authentication,
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateBookingStatusRequest
    ): ResponseEntity<BookingResponse> {
        val userId = UUID.fromString(authentication.principal as String)
        val booking = bookingService.updateBookingStatus(id, userId, request)
        return ResponseEntity.ok(booking)
    }
}

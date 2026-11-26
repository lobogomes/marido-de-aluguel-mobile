package com.maridodealuguel.auth

/** Scopes OAuth2 da API. No `@PreAuthorize` viram `hasAuthority('SCOPE_<nome>')`. */
object OAuthScopes {
    const val PROFILE_READ = "profile:read"
    const val PROFILE_WRITE = "profile:write"
    const val BOOKING_READ = "booking:read"
    const val BOOKING_WRITE = "booking:write"
    const val PAYMENT_WRITE = "payment:write"
    const val REVIEW_WRITE = "review:write"

    val ALL = listOf(PROFILE_READ, PROFILE_WRITE, BOOKING_READ, BOOKING_WRITE, PAYMENT_WRITE, REVIEW_WRITE)
}

/** Expressões de autorização reutilizáveis nos controllers (`@PreAuthorize`). */
object Access {
    const val CLIENT = "hasRole('CLIENT')"
    const val PROVIDER = "hasRole('PROVIDER')"

    const val PROFILE_READ = "hasAuthority('SCOPE_profile:read')"
    const val PROFILE_WRITE = "hasAuthority('SCOPE_profile:write')"
    const val BOOKING_READ = "hasAuthority('SCOPE_booking:read')"
    const val BOOKING_WRITE = "hasAuthority('SCOPE_booking:write')"
    const val PAYMENT_WRITE = "hasAuthority('SCOPE_payment:write')"
    const val REVIEW_WRITE = "hasAuthority('SCOPE_review:write')"
}

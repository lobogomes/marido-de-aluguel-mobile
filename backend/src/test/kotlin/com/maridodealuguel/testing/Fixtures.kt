package com.maridodealuguel.testing

import com.maridodealuguel.booking.Booking
import com.maridodealuguel.booking.BookingStatus
import com.maridodealuguel.category.ServiceCategory
import com.maridodealuguel.payment.Payment
import com.maridodealuguel.payment.PaymentMethod
import com.maridodealuguel.provider.Provider
import com.maridodealuguel.provider.ProviderServiceEntity
import com.maridodealuguel.user.User
import com.maridodealuguel.user.UserType
import java.math.BigDecimal

/** Entidades prontas para testes unitários (sem banco). */
object Fixtures {

    fun user(type: UserType = UserType.CLIENT) = User(
        name = "Fulano",
        email = "${java.util.UUID.randomUUID()}@email.com",
        phone = "11999999999",
        passwordHash = "hash",
        type = type
    )

    fun provider(user: User = user(UserType.PROVIDER)) = Provider(user = user)

    fun category(id: Int = 1) = ServiceCategory(id = id, name = "Elétrica", icon = "flash", color = "#F39C12")

    fun providerService(provider: Provider = provider(), id: Int = 10) =
        ProviderServiceEntity(id = id, provider = provider, category = category(), serviceName = "Tomadas")

    fun booking(
        client: User = user(),
        provider: Provider = provider(),
        status: BookingStatus = BookingStatus.PENDING,
        finalPrice: BigDecimal? = null
    ) = Booking(client = client, provider = provider, service = "Trocar chuveiro", status = status)
        .apply { this.finalPrice = finalPrice }

    fun payment(
        booking: Booking = booking(status = BookingStatus.COMPLETED, finalPrice = BigDecimal("150.00")),
        mpPaymentId: String? = "123456"
    ) = Payment(booking = booking, method = PaymentMethod.PIX, amount = booking.finalPrice ?: BigDecimal.TEN)
        .apply { this.mpPaymentId = mpPaymentId }
}

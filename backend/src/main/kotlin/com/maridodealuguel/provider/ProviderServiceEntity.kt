package com.maridodealuguel.provider

import com.maridodealuguel.category.ServiceCategory
import jakarta.persistence.*
import java.math.BigDecimal

@Entity
@Table(name = "provider_services")
class ProviderServiceEntity(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Int = 0,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id", nullable = false)
    val provider: Provider,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    val category: ServiceCategory,

    @Column(name = "service_name", nullable = false)
    var serviceName: String,

    @Column(name = "price_min", precision = 10, scale = 2)
    var priceMin: BigDecimal? = null,

    @Column(name = "price_max", precision = 10, scale = 2)
    var priceMax: BigDecimal? = null
)

package com.maridodealuguel.provider

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface ProviderServiceEntityRepository : JpaRepository<ProviderServiceEntity, Int> {
    fun findByProviderId(providerId: UUID): List<ProviderServiceEntity>
    fun findByProviderIdAndCategoryId(providerId: UUID, categoryId: Int): List<ProviderServiceEntity>
}

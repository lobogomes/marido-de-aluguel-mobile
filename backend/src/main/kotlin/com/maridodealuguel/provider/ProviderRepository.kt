package com.maridodealuguel.provider

import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository
import java.util.UUID

// A busca só traz quem pode receber: disponível e com conta Mercado Pago conectada (SellerAccount).
@Repository
interface ProviderRepository : JpaRepository<Provider, UUID> {

    fun findByUserId(userId: UUID): Provider?

    @Query("""
        SELECT p FROM Provider p
        JOIN FETCH p.user u
        WHERE p.available = true
        AND (:categoryId IS NULL OR EXISTS (
            SELECT ps FROM ProviderServiceEntity ps
            WHERE ps.provider = p AND ps.category.id = :categoryId
        ))
        AND EXISTS (SELECT sa FROM SellerAccount sa WHERE sa.providerId = p.id)
    """,
    countQuery = """
        SELECT COUNT(p) FROM Provider p
        WHERE p.available = true
        AND (:categoryId IS NULL OR EXISTS (
            SELECT ps FROM ProviderServiceEntity ps
            WHERE ps.provider = p AND ps.category.id = :categoryId
        ))
        AND EXISTS (SELECT sa FROM SellerAccount sa WHERE sa.providerId = p.id)
    """)
    fun findAvailableProviders(
        @Param("categoryId") categoryId: Int?,
        pageable: Pageable
    ): Page<Provider>

    // Coordenadas não-nulas: o Hibernate 7 envia Double nulo como bytea,
    // que o PostgreSQL não aceita em radians(). Sem localização, use findAvailableProviders.
    @Query("""
        SELECT p FROM Provider p
        JOIN FETCH p.user u
        WHERE p.available = true
        AND (:categoryId IS NULL OR EXISTS (
            SELECT ps FROM ProviderServiceEntity ps
            WHERE ps.provider = p AND ps.category.id = :categoryId
        ))
        AND EXISTS (SELECT sa FROM SellerAccount sa WHERE sa.providerId = p.id)
        AND (
            6371 * acos(
                cos(radians(:latitude)) * cos(radians(p.latitude))
                * cos(radians(p.longitude) - radians(:longitude))
                + sin(radians(:latitude)) * sin(radians(p.latitude))
            )
        ) <= :radiusKm
    """,
    countQuery = """
        SELECT COUNT(p) FROM Provider p
        WHERE p.available = true
        AND (:categoryId IS NULL OR EXISTS (
            SELECT ps FROM ProviderServiceEntity ps
            WHERE ps.provider = p AND ps.category.id = :categoryId
        ))
        AND EXISTS (SELECT sa FROM SellerAccount sa WHERE sa.providerId = p.id)
        AND (
            6371 * acos(
                cos(radians(:latitude)) * cos(radians(p.latitude))
                * cos(radians(p.longitude) - radians(:longitude))
                + sin(radians(:latitude)) * sin(radians(p.latitude))
            )
        ) <= :radiusKm
    """)
    fun findNearbyProviders(
        @Param("latitude") latitude: Double,
        @Param("longitude") longitude: Double,
        @Param("radiusKm") radiusKm: Double,
        @Param("categoryId") categoryId: Int?,
        pageable: Pageable
    ): Page<Provider>
}

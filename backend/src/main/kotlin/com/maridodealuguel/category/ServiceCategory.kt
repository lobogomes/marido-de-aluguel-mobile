package com.maridodealuguel.category

import jakarta.persistence.*

@Entity
@Table(name = "service_categories")
class ServiceCategory(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Int = 0,

    @Column(nullable = false, length = 100)
    val name: String,

    @Column(nullable = false, length = 50)
    val icon: String,

    @Column(nullable = false, length = 7)
    val color: String,

    @Column(length = 255)
    val description: String? = null
)

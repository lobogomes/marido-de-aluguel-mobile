package com.maridodealuguel.provider

import com.maridodealuguel.user.User
import jakarta.persistence.*
import java.util.UUID

@Entity
@Table(name = "providers")
class Provider(
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(columnDefinition = "uuid", updatable = false)
    val id: UUID = UUID.randomUUID(),

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    val user: User,

    @Column(columnDefinition = "TEXT")
    var bio: String? = null,

    @Column(name = "response_time", length = 50)
    var responseTime: String? = null,

    @Column(name = "completed_jobs")
    var completedJobs: Int = 0,

    @Column
    var verified: Boolean = false,

    @Column
    var available: Boolean = true,

    @Column
    var latitude: Double? = null,

    @Column
    var longitude: Double? = null
)

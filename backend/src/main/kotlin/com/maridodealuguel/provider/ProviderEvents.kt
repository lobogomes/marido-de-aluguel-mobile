package com.maridodealuguel.provider

import java.util.UUID

/** Publicado ao criar o perfil de prestador (lembra de conectar o Mercado Pago, se faltar). */
data class ProviderProfileCreatedEvent(val providerId: UUID)

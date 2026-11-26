package com.maridodealuguel.common

import org.springframework.security.core.Authentication
import java.util.UUID

/** Id do usuário logado: é o claim `sub` do access token. */
fun Authentication.userId(): UUID = UUID.fromString(name)

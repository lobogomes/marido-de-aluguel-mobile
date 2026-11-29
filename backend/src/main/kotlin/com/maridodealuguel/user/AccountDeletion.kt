package com.maridodealuguel.user

import java.util.UUID

/**
 * Impede excluir a conta enquanto houver pendência (ex.: serviço em andamento, pagamento em aberto).
 * Cada pacote implementa a sua; o `user` não precisa conhecer agendamentos nem pagamentos.
 */
interface AccountDeletionCheck {
    /** Motivo, em português, para mostrar ao usuário; `null` se pode excluir. */
    fun blockingReason(userId: UUID): String?
}

/**
 * Publicado **dentro** da transação da exclusão: quem guarda dados da pessoa (aparelhos, conta do
 * Mercado Pago, sessões OAuth, perfil de prestador) limpa na mesma transação.
 * [email] é o e-mail antes da anonimização (nome do usuário nas sessões OAuth).
 */
data class AccountDeletedEvent(val userId: UUID, val email: String)

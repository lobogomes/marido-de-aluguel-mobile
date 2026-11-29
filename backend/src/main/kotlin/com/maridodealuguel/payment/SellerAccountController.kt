package com.maridodealuguel.payment

import com.maridodealuguel.auth.Access
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.common.userId
import org.slf4j.LoggerFactory
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.*

/** Conta Mercado Pago do prestador logado (para receber pelos serviços). */
@RestController
@RequestMapping("/api/providers/me/mercadopago")
class SellerAccountController(private val service: SellerAccountService) {

    @PreAuthorize("${Access.PROVIDER} and ${Access.PROFILE_READ}")
    @GetMapping
    fun status(authentication: Authentication): ResponseEntity<SellerAccountStatus> =
        ResponseEntity.ok(service.status(authentication.userId()))

    /** Devolve a URL que o app abre no navegador para o prestador autorizar a plataforma. */
    @PreAuthorize("${Access.PROVIDER} and ${Access.PROFILE_WRITE}")
    @PostMapping("/connect")
    fun connect(authentication: Authentication): ResponseEntity<ConnectUrlResponse> =
        ResponseEntity.ok(service.authorizationUrl(authentication.userId()))

    @PreAuthorize("${Access.PROVIDER} and ${Access.PROFILE_WRITE}")
    @DeleteMapping
    fun disconnect(authentication: Authentication): ResponseEntity<Void> {
        service.disconnect(authentication.userId())
        return ResponseEntity.noContent().build()
    }
}

/**
 * Páginas públicas para onde o Mercado Pago manda o navegador: volta do OAuth do prestador e
 * retorno do Checkout Pro. Só mostram uma mensagem; o app confere o resultado pela API
 * (o pagamento só é aprovado pelo webhook assinado).
 */
@RestController
@RequestMapping("/api/public/mercadopago")
class MercadoPagoPublicController(private val service: SellerAccountService) {

    private val logger = LoggerFactory.getLogger(MercadoPagoPublicController::class.java)

    @GetMapping("/oauth/callback", produces = [MediaType.TEXT_HTML_VALUE])
    fun oauthCallback(
        @RequestParam(required = false) code: String?,
        @RequestParam(required = false) state: String?,
        @RequestParam(required = false) error: String?
    ): ResponseEntity<String> {
        if (error != null) return page("Conexão cancelada", "A conta do Mercado Pago não foi conectada. Volte ao app para tentar de novo.")
        return try {
            service.handleCallback(code, state)
            page("Conta conectada!", "Sua conta do Mercado Pago foi conectada. Volte ao app para continuar.")
        } catch (e: ApiException) {
            page("Link inválido ou expirado", "Volte ao app e toque em \"Conectar Mercado Pago\" de novo.")
        } catch (e: Exception) {
            logger.error("Falha ao conectar a conta do Mercado Pago", e)
            page("Não foi possível conectar", "O Mercado Pago não respondeu como esperado. Volte ao app e tente de novo.")
        }
    }

    @GetMapping("/return", produces = [MediaType.TEXT_HTML_VALUE])
    fun checkoutReturn(@RequestParam(required = false) status: String?): ResponseEntity<String> = when (status) {
        "approved" -> page("Pagamento enviado!", "Volte ao app: a confirmação aparece em instantes.")
        "pending" -> page("Pagamento em análise", "Volte ao app: avisaremos quando o Mercado Pago confirmar.")
        else -> page("Pagamento não concluído", "Volte ao app para tentar de novo ou escolher outra forma de pagamento.")
    }

    /** Mensagens fixas (nada vindo da requisição entra no HTML). */
    private fun page(title: String, message: String): ResponseEntity<String> = ResponseEntity.ok()
        .contentType(MediaType.TEXT_HTML)
        .body(
            """
            <!doctype html>
            <html lang="pt-BR"><head><meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>$title</title>
            <style>body{font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;
            justify-content:center;margin:0;background:#F5F6FA;color:#1A1A2E}main{max-width:420px;padding:32px;
            text-align:center}h1{font-size:22px}p{color:#6B7280;line-height:1.5}</style></head>
            <body><main><h1>$title</h1><p>$message</p></main></body></html>
            """.trimIndent()
        )
}

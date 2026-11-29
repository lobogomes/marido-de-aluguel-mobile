package com.maridodealuguel.auth

import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.web.csrf.CsrfToken
import org.springframework.stereotype.Controller
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.util.HtmlUtils

/**
 * Tela de login do fluxo OAuth2 (aberta pelo app no navegador do sistema), em português.
 * Substitui a página padrão do Spring, que é em inglês. O envio do formulário (`POST /login`)
 * continua sendo tratado pelo Spring Security.
 */
@Controller
class LoginPageController {

    @GetMapping("/login", produces = [MediaType.TEXT_HTML_VALUE])
    fun loginPage(
        @RequestParam(required = false) error: String?,
        @RequestParam(required = false) logout: String?,
        csrf: CsrfToken?
    ): ResponseEntity<String> {
        val notice = when {
            error != null -> """<p class="error" role="alert">E-mail ou senha incorretos.</p>"""
            logout != null -> """<p class="info">Você saiu da sua conta.</p>"""
            else -> ""
        }
        val csrfInput = csrf?.let {
            """<input type="hidden" name="${HtmlUtils.htmlEscape(it.parameterName)}" value="${HtmlUtils.htmlEscape(it.token)}">"""
        } ?: ""

        return ResponseEntity.ok().contentType(MediaType.TEXT_HTML).body(
            """
            <!doctype html>
            <html lang="pt-BR"><head><meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>Entrar · Marido de Aluguel</title>
            <style>
              body{font-family:system-ui,sans-serif;margin:0;min-height:100vh;display:flex;align-items:center;
                justify-content:center;background:#F5F6FA;color:#1A1A2E}
              main{width:100%;max-width:380px;padding:32px 24px;box-sizing:border-box}
              h1{font-size:24px;margin:0 0 4px}p.sub{color:#6B7280;margin:0 0 24px}
              label{display:block;font-weight:600;font-size:14px;margin:16px 0 6px}
              input[type=email],input[type=password]{width:100%;box-sizing:border-box;padding:14px;border:1px solid #E8ECF0;
                border-radius:12px;font-size:16px;background:#fff}
              button{width:100%;margin-top:24px;padding:16px;border:0;border-radius:14px;background:#FF6B35;color:#fff;
                font-size:16px;font-weight:700}
              .error{background:#FFF0F0;color:#E74C3C;padding:12px;border-radius:12px;font-weight:600}
              .info{background:#E8F8F1;color:#27AE60;padding:12px;border-radius:12px}
            </style></head>
            <body><main>
              <h1>Entrar</h1>
              <p class="sub">Use o e-mail e a senha da sua conta.</p>
              $notice
              <form method="post" action="/login">
                <label for="username">E-mail</label>
                <input id="username" name="username" type="email" autocomplete="username" required autofocus>
                <label for="password">Senha</label>
                <input id="password" name="password" type="password" autocomplete="current-password" required>
                $csrfInput
                <button type="submit">Entrar</button>
              </form>
            </main></body></html>
            """.trimIndent()
        )
    }
}

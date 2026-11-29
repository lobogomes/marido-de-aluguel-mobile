package com.maridodealuguel.common

import org.slf4j.LoggerFactory
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.security.access.AccessDeniedException
import org.springframework.validation.FieldError
import org.springframework.web.HttpMediaTypeNotSupportedException
import org.springframework.web.HttpRequestMethodNotSupportedException
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.MissingServletRequestParameterException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException
import org.springframework.web.multipart.MaxUploadSizeExceededException
import org.springframework.web.multipart.MultipartException
import org.springframework.web.multipart.support.MissingServletRequestPartException
import org.springframework.web.servlet.resource.NoResourceFoundException
import java.time.LocalDateTime

data class ErrorResponse(
    val timestamp: LocalDateTime = LocalDateTime.now(),
    val status: Int,
    val error: String,
    /** Texto em português, pronto para o app mostrar ao usuário. */
    val message: String,
    val fieldErrors: Map<String, String>? = null
)

/**
 * Toda resposta de erro tem `message` em português (o app exibe direto).
 * Detalhes técnicos vão para o log, nunca para a resposta.
 */
@RestControllerAdvice
class GlobalExceptionHandler {

    private val logger = LoggerFactory.getLogger(GlobalExceptionHandler::class.java)

    @ExceptionHandler(ApiException::class)
    fun handleApiException(ex: ApiException): ResponseEntity<ErrorResponse> = respond(ex.status, ex.message)

    @ExceptionHandler(MethodArgumentNotValidException::class)
    fun handleValidationException(ex: MethodArgumentNotValidException): ResponseEntity<ErrorResponse> {
        val fieldErrors = ex.bindingResult.allErrors.associate { error ->
            val fieldName = (error as? FieldError)?.field ?: error.objectName
            fieldName to (error.defaultMessage ?: "Valor inválido.")
        }
        return respond(HttpStatus.BAD_REQUEST, "Confira os campos destacados.", fieldErrors)
    }

    /** JSON malformado ou campo obrigatório ausente/no formato errado. */
    @ExceptionHandler(HttpMessageNotReadableException::class)
    fun handleUnreadable(ex: HttpMessageNotReadableException): ResponseEntity<ErrorResponse> {
        logger.debug("Corpo da requisição inválido: {}", ex.message)
        return respond(HttpStatus.BAD_REQUEST, "Dados inválidos. Confira as informações e tente de novo.")
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException::class, MissingServletRequestParameterException::class)
    fun handleBadParameter(ex: Exception): ResponseEntity<ErrorResponse> {
        logger.debug("Parâmetro inválido: {}", ex.message)
        return respond(HttpStatus.BAD_REQUEST, "Requisição inválida.")
    }

    @ExceptionHandler(MaxUploadSizeExceededException::class)
    fun handleTooLarge(ex: MaxUploadSizeExceededException): ResponseEntity<ErrorResponse> =
        respond(HttpStatus.PAYLOAD_TOO_LARGE, "A foto pode ter no máximo 5 MB.")

    @ExceptionHandler(MissingServletRequestPartException::class, MultipartException::class)
    fun handleMissingFile(ex: Exception): ResponseEntity<ErrorResponse> =
        respond(HttpStatus.BAD_REQUEST, "Envie uma foto em JPEG ou PNG.")

    @ExceptionHandler(NoResourceFoundException::class)
    fun handleNotFound(ex: NoResourceFoundException): ResponseEntity<ErrorResponse> =
        respond(HttpStatus.NOT_FOUND, "Não encontrado.")

    @ExceptionHandler(HttpRequestMethodNotSupportedException::class)
    fun handleMethodNotAllowed(ex: HttpRequestMethodNotSupportedException): ResponseEntity<ErrorResponse> =
        respond(HttpStatus.METHOD_NOT_ALLOWED, "Operação não permitida.")

    @ExceptionHandler(HttpMediaTypeNotSupportedException::class)
    fun handleMediaType(ex: HttpMediaTypeNotSupportedException): ResponseEntity<ErrorResponse> =
        respond(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Formato de dados não suportado.")

    /** Sem ele, o handler genérico abaixo transformaria o 403 do `@PreAuthorize` em 500. */
    @ExceptionHandler(AccessDeniedException::class)
    fun handleAccessDenied(ex: AccessDeniedException): ResponseEntity<ErrorResponse> =
        respond(HttpStatus.FORBIDDEN, "Você não tem permissão para fazer isso.")

    @ExceptionHandler(Exception::class)
    fun handleGenericException(ex: Exception): ResponseEntity<ErrorResponse> {
        logger.error("Erro não tratado", ex)
        return respond(HttpStatus.INTERNAL_SERVER_ERROR, "Algo deu errado do nosso lado. Tente novamente em instantes.")
    }

    private fun respond(
        status: HttpStatus,
        message: String,
        fieldErrors: Map<String, String>? = null
    ): ResponseEntity<ErrorResponse> = ResponseEntity.status(status).body(
        ErrorResponse(status = status.value(), error = status.reasonPhrase, message = message, fieldErrors = fieldErrors)
    )
}

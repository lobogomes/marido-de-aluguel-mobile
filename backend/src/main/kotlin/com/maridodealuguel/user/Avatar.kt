package com.maridodealuguel.user

import com.google.auth.oauth2.GoogleCredentials
import com.google.cloud.storage.BlobId
import com.google.cloud.storage.BlobInfo
import com.google.cloud.storage.Storage
import com.google.cloud.storage.StorageOptions
import com.maridodealuguel.common.ApiException
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.http.CacheControl
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.stereotype.Component
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.awt.RenderingHints
import java.awt.image.BufferedImage
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.net.URLDecoder
import java.net.URLEncoder
import java.nio.file.Files
import java.nio.file.Path
import java.util.UUID
import java.util.concurrent.TimeUnit
import javax.imageio.IIOImage
import javax.imageio.ImageIO
import javax.imageio.ImageWriteParam

/** Onde ficam as fotos (`app.storage.*`). */
@ConfigurationProperties(prefix = "app.storage")
data class StorageProperties(
    /** `local` (dev: disco do servidor) ou `firebase` (produção: Firebase Storage). */
    val provider: String = "local",
    /** URL pública do backend, usada para montar o link das fotos guardadas em disco. */
    val publicBaseUrl: String = "http://localhost:8080",
    val localDir: String = "./uploads/avatars",
    /** Bucket do Firebase Storage, ex.: `meu-projeto.appspot.com`. */
    val firebaseBucket: String = "",
    /** JSON da conta de serviço do Firebase (conteúdo, não caminho). Vazio usa as credenciais padrão do Google. */
    val firebaseCredentialsJson: String = ""
)

/** Guarda a foto já tratada (JPEG) e devolve a URL pública. */
interface AvatarStorage {
    fun store(userId: UUID, jpeg: ByteArray): String
    /** Apaga uma foto guardada por este mesmo storage; URL de outro lugar é ignorada. */
    fun delete(url: String)
}

/**
 * Valida e normaliza a foto: só JPEG/PNG de verdade (lido pelo conteúdo, não pela extensão),
 * reduzida para no máximo 512 px e regravada em JPEG. Regravar remove EXIF (inclusive a localização
 * em que a foto foi tirada) e qualquer conteúdo escondido no arquivo.
 */
object ImageSanitizer {
    const val MAX_BYTES = 5 * 1024 * 1024
    const val OUTPUT_SIZE = 512
    private const val MAX_PIXELS = 40_000_000L

    fun toAvatarJpeg(bytes: ByteArray): ByteArray {
        if (bytes.isEmpty()) throw invalid()
        if (bytes.size > MAX_BYTES) throw ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "A foto pode ter no máximo 5 MB.")
        if (!isJpeg(bytes) && !isPng(bytes)) throw invalid()

        val image = decode(bytes) ?: throw invalid()
        val scale = minOf(1.0, OUTPUT_SIZE.toDouble() / maxOf(image.width, image.height))
        val width = maxOf(1, (image.width * scale).toInt())
        val height = maxOf(1, (image.height * scale).toInt())

        // RGB sem transparência (JPEG não tem canal alfa): fundo branco.
        val output = BufferedImage(width, height, BufferedImage.TYPE_INT_RGB)
        output.createGraphics().apply {
            setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR)
            setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY)
            color = java.awt.Color.WHITE
            fillRect(0, 0, width, height)
            drawImage(image, 0, 0, width, height, null)
            dispose()
        }
        return encodeJpeg(output)
    }

    /** Confere as dimensões antes de decodificar (evita "bomba" de descompressão). */
    private fun decode(bytes: ByteArray): BufferedImage? {
        ImageIO.createImageInputStream(ByteArrayInputStream(bytes)).use { input ->
            val reader = ImageIO.getImageReaders(input).asSequence().firstOrNull() ?: return null
            try {
                reader.input = input
                // Cabeçalho válido com conteúdo corrompido: o leitor lança IIOException; trata como foto inválida.
                val pixels = runCatching { reader.getWidth(0).toLong() * reader.getHeight(0) }.getOrNull() ?: return null
                if (pixels <= 0 || pixels > MAX_PIXELS) {
                    throw ApiException(HttpStatus.BAD_REQUEST, "A foto é grande demais. Use uma imagem menor.")
                }
                return runCatching { reader.read(0) }.getOrNull()
            } finally {
                reader.dispose()
            }
        }
    }

    private fun encodeJpeg(image: BufferedImage): ByteArray {
        val writer = ImageIO.getImageWritersByFormatName("jpeg").next()
        val out = ByteArrayOutputStream()
        ImageIO.createImageOutputStream(out).use { stream ->
            writer.output = stream
            val params = writer.defaultWriteParam.apply {
                compressionMode = ImageWriteParam.MODE_EXPLICIT
                compressionQuality = 0.85f
            }
            writer.write(null, IIOImage(image, null, null), params)
            writer.dispose()
        }
        return out.toByteArray()
    }

    private fun isJpeg(b: ByteArray) = b.size > 3 && b[0] == 0xFF.toByte() && b[1] == 0xD8.toByte() && b[2] == 0xFF.toByte()

    private fun isPng(b: ByteArray) = b.size > 8 &&
        b.copyOfRange(0, 8).contentEquals(byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A))

    private fun invalid() = ApiException(HttpStatus.BAD_REQUEST, "Envie uma foto em JPEG ou PNG.")
}

@Service
class AvatarService(
    private val userRepository: UserRepository,
    private val storage: AvatarStorage
) {
    private val logger = LoggerFactory.getLogger(AvatarService::class.java)

    @Transactional
    fun replace(userId: UUID, bytes: ByteArray) {
        val user = userRepository.findById(userId).filter { it.deletedAt == null }
            .orElseThrow { ApiException(HttpStatus.NOT_FOUND, "Usuário não encontrado.") }
        val jpeg = ImageSanitizer.toAvatarJpeg(bytes)
        val previous = user.avatarUrl
        user.avatarUrl = storage.store(userId, jpeg)
        userRepository.save(user)
        previous?.let { deleteQuietly(it) }
    }

    @Transactional
    fun remove(userId: UUID) {
        val user = userRepository.findById(userId).orElse(null) ?: return
        val previous = user.avatarUrl ?: return
        user.avatarUrl = null
        userRepository.save(user)
        deleteQuietly(previous)
    }

    /** Apagar a foto antiga é faxina: se falhar, não desfaz a troca. */
    private fun deleteQuietly(url: String) {
        runCatching { storage.delete(url) }.onFailure { logger.warn("Não apagou a foto antiga {}: {}", url, it.message) }
    }
}

/** Dev: guarda em disco e serve em `/api/public/avatars/{arquivo}`. */
@Component
@EnableConfigurationProperties(StorageProperties::class)
@ConditionalOnProperty(prefix = "app.storage", name = ["provider"], havingValue = "local", matchIfMissing = true)
class LocalAvatarStorage(private val properties: StorageProperties) : AvatarStorage {

    private val dir: Path get() = Path.of(properties.localDir)

    override fun store(userId: UUID, jpeg: ByteArray): String {
        Files.createDirectories(dir)
        val name = "${UUID.randomUUID()}.jpg"
        Files.write(dir.resolve(name), jpeg)
        return "${properties.publicBaseUrl.trimEnd('/')}/api/public/avatars/$name"
    }

    override fun delete(url: String) {
        val name = url.substringAfterLast("/api/public/avatars/", "")
        if (FILE_NAME.matches(name)) Files.deleteIfExists(dir.resolve(name))
    }

    fun read(name: String): ByteArray? {
        if (!FILE_NAME.matches(name)) return null
        val file = dir.resolve(name)
        return if (Files.isRegularFile(file)) Files.readAllBytes(file) else null
    }

    companion object {
        /** Só nomes gerados por nós: impede `../` e qualquer outro arquivo do disco. */
        val FILE_NAME = Regex("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.jpg$")
    }
}

@RestController
@RequestMapping("/api/public/avatars")
@ConditionalOnProperty(prefix = "app.storage", name = ["provider"], havingValue = "local", matchIfMissing = true)
class LocalAvatarController(private val storage: LocalAvatarStorage) {

    @GetMapping("/{name}")
    fun get(@PathVariable name: String): ResponseEntity<ByteArray> {
        val bytes = storage.read(name) ?: throw ApiException(HttpStatus.NOT_FOUND, "Foto não encontrada.")
        return ResponseEntity.ok()
            .contentType(MediaType.IMAGE_JPEG)
            .cacheControl(CacheControl.maxAge(30, TimeUnit.DAYS).cachePublic())
            .body(bytes)
    }
}

/**
 * Produção: Firebase Storage. Cada foto ganha um token de download (como o SDK do Firebase faz),
 * então o bucket não precisa ser público.
 */
@Component
@EnableConfigurationProperties(StorageProperties::class)
@ConditionalOnProperty(prefix = "app.storage", name = ["provider"], havingValue = "firebase")
class FirebaseAvatarStorage(
    properties: StorageProperties,
    private val storage: Storage
) : AvatarStorage {

    @Autowired
    constructor(properties: StorageProperties) : this(properties, buildStorage(properties))

    private val bucket = properties.firebaseBucket.also {
        require(it.isNotBlank()) { "FIREBASE_STORAGE_BUCKET é obrigatório com STORAGE_PROVIDER=firebase" }
    }

    override fun store(userId: UUID, jpeg: ByteArray): String {
        val path = "avatars/$userId/${UUID.randomUUID()}.jpg"
        val token = UUID.randomUUID().toString()
        val info = BlobInfo.newBuilder(BlobId.of(bucket, path))
            .setContentType("image/jpeg")
            .setCacheControl("public, max-age=2592000")
            .setMetadata(mapOf("firebaseStorageDownloadTokens" to token))
            .build()
        storage.create(info, jpeg)
        return downloadUrl(bucket, path, token)
    }

    override fun delete(url: String) {
        pathOf(bucket, url)?.let { storage.delete(BlobId.of(bucket, it)) }
    }

    companion object {
        private const val BASE = "https://firebasestorage.googleapis.com/v0/b"

        private fun buildStorage(properties: StorageProperties): Storage = StorageOptions.newBuilder()
            .apply {
                if (properties.firebaseCredentialsJson.isNotBlank()) {
                    setCredentials(GoogleCredentials.fromStream(properties.firebaseCredentialsJson.byteInputStream()))
                }
            }
            .build()
            .service

        fun downloadUrl(bucket: String, path: String, token: String): String =
            "$BASE/$bucket/o/${URLEncoder.encode(path, Charsets.UTF_8)}?alt=media&token=$token"

        /** Caminho do objeto a partir da URL; `null` se a URL não for deste bucket ou não for uma foto de perfil. */
        fun pathOf(bucket: String, url: String): String? {
            val prefix = "$BASE/$bucket/o/"
            if (!url.startsWith(prefix)) return null
            val path = URLDecoder.decode(url.removePrefix(prefix).substringBefore('?'), Charsets.UTF_8)
            return path.takeIf { it.startsWith("avatars/") && !it.contains("..") }
        }
    }
}

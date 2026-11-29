package com.maridodealuguel.user

import com.google.cloud.storage.BlobInfo
import com.google.cloud.storage.Storage
import com.maridodealuguel.common.ApiException
import com.maridodealuguel.testing.Fixtures
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.junit.jupiter.api.io.TempDir
import org.springframework.context.ApplicationEventPublisher
import org.springframework.http.HttpStatus
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import java.awt.image.BufferedImage
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.nio.file.Files
import java.nio.file.Path
import java.time.Clock
import java.util.Optional
import java.util.UUID
import javax.imageio.ImageIO

class UserServiceTest {

    private val repository = mockk<UserRepository>()
    private val encoder = BCryptPasswordEncoder(4)
    private val events = mockk<ApplicationEventPublisher>(relaxed = true)
    private val check = mockk<AccountDeletionCheck>()
    private val service = UserService(repository, encoder, listOf(check), events, Clock.systemDefaultZone())

    private val user = Fixtures.user().apply { passwordHash = encoder.encode("senha123")!! }

    init {
        every { repository.findById(user.id) } returns Optional.of(user)
        every { repository.save(any()) } answers { firstArg() }
        every { check.blockingReason(any()) } returns null
    }

    @Test
    fun `edita nome e telefone sem espacos sobrando`() {
        val result = service.updateUser(user.id, UpdateUserRequest(name = "  Ana Souza ", phone = " (11) 91234-5678 "))

        assertEquals("Ana Souza", result.name)
        assertEquals("(11) 91234-5678", result.phone)
    }

    @Test
    fun `salva as preferencias de notificacao`() {
        val result = service.updatePreferences(user.id, UpdatePreferencesRequest(notifyPush = false, notifyEmail = true))

        assertFalse(result.notifyPush)
        assertTrue(result.notifyEmail)
    }

    @Test
    fun `troca a senha so com a senha atual certa`() {
        val ex = assertThrows<ApiException> {
            service.changePassword(user.id, ChangePasswordRequest("errada", "novaSenha1"))
        }
        assertEquals("Senha atual incorreta.", ex.message)

        service.changePassword(user.id, ChangePasswordRequest("senha123", "novaSenha1"))
        assertTrue(encoder.matches("novaSenha1", user.passwordHash))
    }

    @Test
    fun `nova senha igual a atual e recusada`() {
        assertThrows<ApiException> { service.changePassword(user.id, ChangePasswordRequest("senha123", "senha123")) }
    }

    @Test
    fun `excluir exige a senha`() {
        val ex = assertThrows<ApiException> { service.deleteAccount(user.id, DeleteAccountRequest("errada")) }

        assertEquals(HttpStatus.BAD_REQUEST, ex.status)
        assertNull(user.deletedAt)
    }

    @Test
    fun `pendencia impede excluir e explica o motivo`() {
        every { check.blockingReason(user.id) } returns "Você tem agendamentos em aberto."

        val ex = assertThrows<ApiException> { service.deleteAccount(user.id, DeleteAccountRequest("senha123")) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
        assertEquals("Você tem agendamentos em aberto.", ex.message)
        verify(exactly = 0) { events.publishEvent(any<Any>()) }
    }

    @Test
    fun `excluir anonimiza os dados e avisa os outros modulos com o e-mail original`() {
        val originalEmail = user.email

        service.deleteAccount(user.id, DeleteAccountRequest("senha123"))

        assertEquals("Conta excluída", user.name)
        assertTrue(user.email.endsWith("@invalid.local"))
        assertEquals("", user.phone)
        assertNotNull(user.deletedAt)
        assertFalse(encoder.matches("senha123", user.passwordHash))
        verify { events.publishEvent(AccountDeletedEvent(user.id, originalEmail)) }
    }

    @Test
    fun `conta excluida nao e encontrada`() {
        user.deletedAt = java.time.LocalDateTime.now()

        assertThrows<ApiException> { service.getUserProfile(user.id) }
    }
}

class AddressServiceTest {

    private val repository = mockk<AddressRepository>(relaxed = true)
    private val service = AddressService(repository)
    private val userId = UUID.randomUUID()

    private fun request(isDefault: Boolean = false) = AddressRequest(
        label = " Casa ", street = "Rua das Flores, 123", complement = " ", district = "Centro",
        city = "São Paulo", state = "sp", zipCode = "01310100", isDefault = isDefault
    )

    init {
        every { repository.save(any()) } answers { firstArg() }
    }

    @Test
    fun `primeiro endereco vira o padrao e e normalizado`() {
        every { repository.countByUserId(userId) } returns 0
        every { repository.findByUserIdOrderByIsDefaultDescCreatedAtAsc(userId) } returns emptyList()

        val result = service.create(userId, request())

        assertTrue(result.isDefault)
        assertEquals("Casa", result.label)
        assertEquals("SP", result.state)
        assertEquals("01310-100", result.zipCode)
        assertNull(result.complement)
    }

    @Test
    fun `novo padrao tira o padrao do anterior`() {
        val old = Address(userId = userId, label = "Trabalho", street = "x", city = "y", state = "SP", isDefault = true)
        every { repository.countByUserId(userId) } returns 1
        every { repository.findByUserIdOrderByIsDefaultDescCreatedAtAsc(userId) } returns listOf(old)

        val result = service.create(userId, request(isDefault = true))

        assertTrue(result.isDefault)
        assertFalse(old.isDefault)
    }

    @Test
    fun `limite de enderecos`() {
        every { repository.countByUserId(userId) } returns AddressService.MAX_ADDRESSES.toLong()

        val ex = assertThrows<ApiException> { service.create(userId, request()) }

        assertEquals(HttpStatus.CONFLICT, ex.status)
    }

    @Test
    fun `endereco de outra pessoa responde 404`() {
        val other = Address(userId = UUID.randomUUID(), label = "Casa", street = "x", city = "y", state = "SP")
        every { repository.findById(other.id) } returns Optional.of(other)

        val ex = assertThrows<ApiException> { service.delete(userId, other.id) }

        assertEquals(HttpStatus.NOT_FOUND, ex.status)
        verify(exactly = 0) { repository.delete(any()) }
    }

    @Test
    fun `apagar o padrao promove o proximo`() {
        val default = Address(userId = userId, label = "Casa", street = "x", city = "y", state = "SP", isDefault = true)
        val next = Address(userId = userId, label = "Trabalho", street = "x", city = "y", state = "SP")
        every { repository.findById(default.id) } returns Optional.of(default)
        every { repository.findByUserIdOrderByIsDefaultDescCreatedAtAsc(userId) } returns listOf(next)

        service.delete(userId, default.id)

        assertTrue(next.isDefault)
    }
}

class ImageSanitizerTest {

    private fun image(width: Int, height: Int, format: String): ByteArray {
        // JPEG não tem alfa: o ImageIO não grava ARGB como jpg.
        val img = BufferedImage(width, height, if (format == "png") BufferedImage.TYPE_INT_ARGB else BufferedImage.TYPE_INT_RGB)
        return ByteArrayOutputStream().also { ImageIO.write(img, format, it) }.toByteArray()
    }

    @Test
    fun `png grande vira jpeg de no maximo 512 px`() {
        val jpeg = ImageSanitizer.toAvatarJpeg(image(2000, 1000, "png"))

        val out = ImageIO.read(ByteArrayInputStream(jpeg))
        assertEquals(512, out.width)
        assertEquals(256, out.height)
        assertEquals(0xFF.toByte(), jpeg[0])
    }

    @Test
    fun `imagem pequena nao e ampliada`() {
        val out = ImageIO.read(ByteArrayInputStream(ImageSanitizer.toAvatarJpeg(image(100, 80, "jpg"))))

        assertEquals(100, out.width)
    }

    @Test
    fun `arquivo que nao e imagem e recusado mesmo com nome de foto`() {
        val ex = assertThrows<ApiException> { ImageSanitizer.toAvatarJpeg("<svg onload=alert(1)>".toByteArray()) }

        assertEquals("Envie uma foto em JPEG ou PNG.", ex.message)
    }

    @Test
    fun `cabecalho de png com conteudo quebrado e recusado`() {
        val fake = byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4)

        assertThrows<ApiException> { ImageSanitizer.toAvatarJpeg(fake) }
    }

    @Test
    fun `acima de 5 MB responde 413`() {
        val ex = assertThrows<ApiException> { ImageSanitizer.toAvatarJpeg(ByteArray(ImageSanitizer.MAX_BYTES + 1)) }

        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, ex.status)
    }
}

class AvatarStorageTest {

    @TempDir lateinit var dir: Path

    @Test
    fun `disco local salva, serve e apaga so arquivos gerados por ele`() {
        val storage = LocalAvatarStorage(StorageProperties(publicBaseUrl = "http://api.test", localDir = dir.toString()))

        val url = storage.store(UUID.randomUUID(), byteArrayOf(1, 2, 3))
        val name = url.substringAfterLast('/')

        assertTrue(url.startsWith("http://api.test/api/public/avatars/"))
        assertEquals(listOf<Byte>(1, 2, 3), storage.read(name)!!.toList())
        assertNull(storage.read("../application.yml"))
        storage.delete(url)
        assertFalse(Files.exists(dir.resolve(name)))
    }

    @Test
    fun `firebase grava com token de download e monta a url publica`() {
        val gcs = mockk<Storage>(relaxed = true)
        val info = slot<BlobInfo>()
        every { gcs.create(capture(info), any<ByteArray>()) } returns mockk()
        val storage = FirebaseAvatarStorage(StorageProperties(provider = "firebase", firebaseBucket = "proj.appspot.com"), gcs)
        val userId = UUID.randomUUID()

        val url = storage.store(userId, byteArrayOf(1))

        val token = info.captured.metadata!!["firebaseStorageDownloadTokens"]!!
        assertTrue(info.captured.name.startsWith("avatars/$userId/"))
        assertEquals("image/jpeg", info.captured.contentType)
        assertTrue(url.startsWith("https://firebasestorage.googleapis.com/v0/b/proj.appspot.com/o/avatars%2F"))
        assertTrue(url.endsWith("?alt=media&token=$token"))
        assertEquals(info.captured.name, FirebaseAvatarStorage.pathOf("proj.appspot.com", url))
    }

    @Test
    fun `firebase nao apaga url de outro bucket ou fora de avatars`() {
        assertNull(FirebaseAvatarStorage.pathOf("proj.appspot.com", "https://evil.test/x.jpg"))
        assertNull(
            FirebaseAvatarStorage.pathOf(
                "proj.appspot.com",
                "https://firebasestorage.googleapis.com/v0/b/proj.appspot.com/o/outros%2Fx.jpg?alt=media"
            )
        )
    }
}

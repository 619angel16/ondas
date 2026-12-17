package app.ondas.update

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.core.content.FileProvider
import app.ondas.BuildConfig
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

data class ReleaseInfo(
    val tag: String,
    val title: String,
    val notes: String,
    /** URL de la API del asset (necesaria para descargar de un repositorio privado). */
    val apkApiUrl: String,
    val apkSize: Long,
)

sealed interface UpdateState {
    data object Idle : UpdateState
    data object Checking : UpdateState
    data object UpToDate : UpdateState
    data object NotConfigured : UpdateState
    data class Available(val release: ReleaseInfo) : UpdateState
    data class Downloading(val release: ReleaseInfo, val progress: Float) : UpdateState
    data class ReadyToInstall(val release: ReleaseInfo, val apk: File) : UpdateState
    data class Error(val message: String) : UpdateState
}

/**
 * Comprueba la última versión publicada en GitHub Releases, descarga el APK y lanza el
 * instalador del sistema. El repositorio es privado, así que todas las peticiones a la API van
 * con el token de solo lectura que GitHub Actions inyecta en BuildConfig al compilar.
 */
class UpdateManager(private val context: Context) {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val _state = MutableStateFlow<UpdateState>(UpdateState.Idle)
    val state: StateFlow<UpdateState> = _state.asStateFlow()
    private var job: Job? = null
    private var checkedThisSession = false

    val currentVersion: String get() = BuildConfig.VERSION_NAME
    val isConfigured: Boolean get() = BuildConfig.UPDATE_TOKEN.isNotBlank()

    /** Comprobación automática: una vez por arranque de la app y sin molestar si falla. */
    fun checkOnLaunch() {
        if (checkedThisSession || !isConfigured) return
        checkedThisSession = true
        check(silent = true)
    }

    fun check(silent: Boolean = false) {
        if (job?.isActive == true) return
        if (!isConfigured) {
            _state.value = UpdateState.NotConfigured
            return
        }
        job = scope.launch {
            _state.value = UpdateState.Checking
            _state.value = try {
                val release = withContext(Dispatchers.IO) { fetchLatest() }
                when {
                    release == null -> if (silent) UpdateState.Idle else UpdateState.UpToDate
                    isNewer(release.tag, BuildConfig.VERSION_CODE) -> UpdateState.Available(release)
                    else -> if (silent) UpdateState.Idle else UpdateState.UpToDate
                }
            } catch (e: Exception) {
                if (silent) UpdateState.Idle else UpdateState.Error("No se pudo comprobar: ${e.message ?: e.javaClass.simpleName}")
            }
        }
    }

    fun download(release: ReleaseInfo) {
        if (job?.isActive == true) return
        job = scope.launch {
            _state.value = UpdateState.Downloading(release, 0f)
            _state.value = try {
                val apk = withContext(Dispatchers.IO) {
                    downloadApk(release) { p -> _state.value = UpdateState.Downloading(release, p) }
                }
                UpdateState.ReadyToInstall(release, apk)
            } catch (e: Exception) {
                UpdateState.Error("Error al descargar: ${e.message ?: e.javaClass.simpleName}")
            }
        }
    }

    /**
     * Abre el instalador de Android. Si la app aún no tiene permiso para instalar paquetes, abre
     * los ajustes para concederlo y devuelve false (el usuario vuelve y pulsa "Instalar" otra vez).
     */
    fun install(apk: File): Boolean {
        if (!context.packageManager.canRequestPackageInstalls()) {
            context.startActivity(
                Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
            return false
        }
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", apk)
        context.startActivity(
            Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        return true
    }

    fun dismiss() {
        if (job?.isActive != true) _state.value = UpdateState.Idle
    }

    private fun fetchLatest(): ReleaseInfo? {
        val conn = open("https://api.github.com/repos/${BuildConfig.UPDATE_REPO}/releases/latest", authorized = true).apply {
            setRequestProperty("Accept", "application/vnd.github+json")
        }
        try {
            when (val code = conn.responseCode) {
                HttpURLConnection.HTTP_OK -> Unit
                HttpURLConnection.HTTP_NOT_FOUND -> return null // Aún no hay ninguna versión publicada.
                HttpURLConnection.HTTP_UNAUTHORIZED, HttpURLConnection.HTTP_FORBIDDEN ->
                    error("token de actualizaciones no válido o caducado (HTTP $code)")
                else -> error("HTTP $code")
            }
            val json = JSONObject(conn.inputStream.bufferedReader().use { it.readText() })
            val assets = json.getJSONArray("assets")
            for (i in 0 until assets.length()) {
                val asset = assets.getJSONObject(i)
                if (asset.getString("name").endsWith(".apk")) {
                    return ReleaseInfo(
                        tag = json.getString("tag_name"),
                        title = json.optString("name").ifBlank { json.getString("tag_name") },
                        notes = json.optString("body"),
                        apkApiUrl = asset.getString("url"),
                        apkSize = asset.optLong("size"),
                    )
                }
            }
            return null
        } finally {
            conn.disconnect()
        }
    }

    private fun downloadApk(release: ReleaseInfo, onProgress: (Float) -> Unit): File {
        // La API responde con una redirección a una URL firmada temporal; esa segunda petición
        // debe ir SIN el token, así que seguimos la redirección a mano.
        var conn = open(release.apkApiUrl, authorized = true).apply {
            setRequestProperty("Accept", "application/octet-stream")
            instanceFollowRedirects = false
        }
        if (conn.responseCode in 300..399) {
            val location = conn.getHeaderField("Location") ?: error("redirección sin destino")
            conn.disconnect()
            conn = open(location, authorized = false)
        }
        try {
            if (conn.responseCode != HttpURLConnection.HTTP_OK) error("HTTP ${conn.responseCode}")
            val total = conn.contentLengthLong.takeIf { it > 0 } ?: release.apkSize
            val dir = File(context.cacheDir, "updates").apply {
                mkdirs()
                listFiles()?.forEach { it.delete() }
            }
            val file = File(dir, "Waves-${release.tag}.apk")
            conn.inputStream.use { input ->
                file.outputStream().use { output ->
                    val buffer = ByteArray(64 * 1024)
                    var read = 0L
                    var lastReported = 0f
                    while (true) {
                        val n = input.read(buffer)
                        if (n < 0) break
                        output.write(buffer, 0, n)
                        read += n
                        if (total > 0) {
                            val p = (read.toFloat() / total).coerceIn(0f, 1f)
                            if (p - lastReported >= 0.01f) {
                                lastReported = p
                                onProgress(p)
                            }
                        }
                    }
                }
            }
            return file
        } finally {
            conn.disconnect()
        }
    }

    private fun open(url: String, authorized: Boolean): HttpURLConnection =
        (URL(url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 15_000
            readTimeout = 30_000
            setRequestProperty("User-Agent", "Waves/${BuildConfig.VERSION_NAME}")
            if (authorized) {
                setRequestProperty("Authorization", "Bearer ${BuildConfig.UPDATE_TOKEN}")
                setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
            }
        }
}

/** Las versiones se publican como android-v1.0.<n>; n es el versionCode. */
internal fun isNewer(tag: String, currentCode: Int): Boolean {
    val n = Regex("(\\d+)$").find(tag)?.groupValues?.get(1)?.toIntOrNull() ?: return false
    return n > currentCode
}

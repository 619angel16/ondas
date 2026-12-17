package app.ondas

import android.Manifest
import android.content.ComponentName
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.media3.common.util.UnstableApi
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import app.ondas.playback.Conductor
import app.ondas.playback.PlaybackService
import app.ondas.ui.MainScreen
import app.ondas.ui.OndasTheme
import app.ondas.ui.QuoteScreen
import app.ondas.ui.SceneBackground
import app.ondas.ui.StatsSheet
import app.ondas.update.UpdateBanner
import app.ondas.update.UpdateManager
import com.google.common.util.concurrent.ListenableFuture

@UnstableApi
class MainActivity : ComponentActivity() {
    private var controller: ListenableFuture<MediaController>? = null
    private lateinit var updates: UpdateManager
    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val conductor = Conductor.get(this)
        updates = UpdateManager(applicationContext)
        setContent { OndasRoot(conductor, updates, ::requestNotifications) }
    }

    override fun onStart() {
        super.onStart()
        // Conectarse a la sesión crea el servicio, que mantiene la música en segundo plano.
        val token = SessionToken(this, ComponentName(this, PlaybackService::class.java))
        controller = MediaController.Builder(this, token).buildAsync()
        updates.checkOnLaunch()
    }

    override fun onStop() {
        controller?.let { MediaController.releaseFuture(it) }
        controller = null
        Conductor.get(this).stats.save()
        super.onStop()
    }

    private fun requestNotifications() {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
}

@UnstableApi
@Composable
internal fun OndasRoot(c: Conductor, updates: UpdateManager, requestNotifications: () -> Unit) {
    val settings by c.settings.collectAsStateWithLifecycle()
    val status by c.status.collectAsStateWithLifecycle()
    var immersive by rememberSaveable { mutableStateOf(false) }
    var showStats by rememberSaveable { mutableStateOf(false) }
    val track = c.activeTrack()
    val scene = if (settings.scene == "auto") c.catalog.autoScene[track.mode] ?: "none" else settings.scene

    OndasTheme(track.mode) {
        Box(Modifier.fillMaxSize()) {
            SceneBackground(scene, immersive)
            AnimatedVisibility(!immersive, enter = fadeIn(tween(400)), exit = fadeOut(tween(300))) {
                MainScreen(
                    c, settings, status,
                    onScene = scene != "none",
                    onOpenImmersive = { withQuotes ->
                        c.setShowQuotes(withQuotes)
                        immersive = true
                    },
                    onOpenStats = { c.stats.save(); showStats = true },
                    onTimerChosen = requestNotifications,
                    versionName = updates.currentVersion,
                    onCheckUpdates = { updates.check() },
                    banner = { UpdateBanner(updates) },
                )
            }
            AnimatedVisibility(immersive, enter = fadeIn(tween(500)), exit = fadeOut(tween(300))) {
                ImmersiveWindow()
                QuoteScreen(c, settings, status) { immersive = false }
            }
            if (immersive) BackHandler { immersive = false }
            if (showStats) StatsSheet(c) { showStats = false }
        }
    }
}

/** En la vista inmersiva: pantalla siempre encendida y sin barras del sistema. */
@Composable
private fun ImmersiveWindow() {
    val view = LocalView.current
    DisposableEffect(Unit) {
        val window = (view.context as? android.app.Activity)?.window
        view.keepScreenOn = true
        val ctrl = window?.let { WindowCompat.getInsetsController(it, view) }
        ctrl?.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        ctrl?.hide(WindowInsetsCompat.Type.systemBars())
        onDispose {
            view.keepScreenOn = false
            ctrl?.show(WindowInsetsCompat.Type.systemBars())
        }
    }
}

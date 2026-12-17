package app.ondas.ui

import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import android.util.Log
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.platform.LocalContext
import app.ondas.ui.scene.SvgScene
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.concurrent.ConcurrentHashMap

internal val sceneCache = ConcurrentHashMap<String, SvgScene>()

/**
 * Fondo de la app: la escena animada (o el degradado del modo) con un velo
 * para que la interfaz se lea bien. En la vista inmersiva el velo es más ligero.
 */
@Composable
fun SceneBackground(scene: String, immersive: Boolean, modifier: Modifier = Modifier) {
    Box(modifier.fillMaxSize().background(Bg)) {
        Crossfade(targetState = scene, animationSpec = tween(1200), label = "scene") { name ->
            if (name == "none") GradientBackdrop() else AnimatedScene(name)
        }
        val veil = if (scene == "none") {
            Brush.verticalGradient(listOf(Color.Transparent, Color.Transparent))
        } else if (immersive) {
            Brush.verticalGradient(listOf(Color(0x14080A16), Color(0x66080A16)))
        } else {
            Brush.verticalGradient(listOf(Color(0x4D080A16), Color(0x8C080A16)))
        }
        Box(Modifier.fillMaxSize().background(veil))
    }
}

@Composable
private fun AnimatedScene(name: String) {
    val context = LocalContext.current
    var failed by remember(name) { mutableStateOf(false) }
    val scene by produceState<SvgScene?>(sceneCache[name], name) {
        value = sceneCache[name] ?: try {
            withContext(Dispatchers.Default) {
                val svg = context.assets.open("scenes/$name.svg").bufferedReader().use { it.readText() }
                SvgScene.parse(svg).also { sceneCache[name] = it }
            }
        } catch (e: Exception) {
            Log.e("Waves", "No se pudo cargar la escena $name", e)
            failed = true
            null
        }
    }
    // Si una escena fallara, al menos se ve el degradado del modo.
    if (failed) { GradientBackdrop(); return }
    var time by remember { mutableFloatStateOf(0f) }
    LaunchedEffect(name) {
        val start = withFrameNanos { it }
        var last = 0L
        while (true) {
            withFrameNanos { now ->
                // Unos 30 fotogramas por segundo bastan para movimientos tan lentos.
                if (now - last >= 30_000_000L) {
                    last = now
                    time = (now - start) / 1e9f
                }
            }
        }
    }
    val s = scene ?: return
    Canvas(Modifier.fillMaxSize().testTag("scene-$name")) {
        val t = time
        drawIntoCanvas { s.draw(it.nativeCanvas, size.width, size.height, t) }
    }
}

/** Fondo sin escena: dos manchas de luz con los colores del modo. */
@Composable
private fun GradientBackdrop() {
    val accent = LocalAccent.current
    Canvas(Modifier.fillMaxSize()) {
        drawRect(
            Brush.radialGradient(
                listOf(accent.main.copy(alpha = 0.35f), Color.Transparent),
                center = Offset(size.width * 0.25f, size.height * 0.2f),
                radius = size.maxDimension * 0.45f,
            )
        )
        drawRect(
            Brush.radialGradient(
                listOf(accent.second.copy(alpha = 0.25f), Color.Transparent),
                center = Offset(size.width * 0.8f, size.height * 0.75f),
                radius = size.maxDimension * 0.5f,
            )
        )
    }
}

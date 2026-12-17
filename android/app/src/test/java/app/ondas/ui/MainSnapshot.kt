package app.ondas.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.media3.common.util.UnstableApi
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import app.ondas.playback.Conductor
import app.ondas.ui.scene.SvgScene
import org.junit.Rule
import org.junit.Test
import java.io.File

@UnstableApi
class MainSnapshot {
    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(screenHeight = 5200),
        theme = "android:Theme.Material.NoActionBar",
    )

    @Test
    fun main() {
        Conductor.withoutRenderers = true
        val c = Conductor.get(testContext())
        val scene = SvgScene.parse(File("src/main/assets/scenes/room.svg").readText())
        for (first in listOf(0, 5, 9, 14)) paparazzi.snapshot("from$first") {
            OndasTheme("focus") {
                Box(Modifier.fillMaxSize()) {
                    Canvas(Modifier.fillMaxSize()) { drawIntoCanvas { scene.draw(it.nativeCanvas, size.width, size.height, 3f) } }
                    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0x6B080A16), Color(0x9E080A16)))))
                    MainScreen(c, c.settings.value, c.status.value, onScene = true, onOpenImmersive = {}, onOpenStats = {}, onTimerChosen = {}, listState = androidx.compose.foundation.lazy.rememberLazyListState(first))
                }
            }
        }
    }

    @Test
    fun quotes() {
        Conductor.withoutRenderers = true
        val c = Conductor.get(testContext())
        val scene = SvgScene.parse(File("src/main/assets/scenes/waves.svg").readText())
        paparazzi.unsafeUpdateConfig(DeviceConfig.PIXEL_5)
        paparazzi.snapshot {
            OndasTheme("relax") {
                Box(Modifier.fillMaxSize()) {
                    Canvas(Modifier.fillMaxSize()) { drawIntoCanvas { scene.draw(it.nativeCanvas, size.width, size.height, 3f) } }
                    QuoteScreen(c, c.settings.value, c.status.value) {}
                }
            }
        }
    }
}



private fun MainSnapshot.testContext(): android.content.Context = object : android.content.ContextWrapper(paparazzi.context) {
    override fun getApplicationContext(): android.content.Context = this
    override fun getSystemService(name: String): Any? =
        if (name == AUDIO_SERVICE) null else try { super.getSystemService(name) } catch (_: Throwable) { null }
}

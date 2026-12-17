package app.ondas.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.media3.common.util.UnstableApi
import app.ondas.data.Quote
import app.ondas.playback.Conductor
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Pantallas en un móvil estrecho (360 dp) con letra normal y grande, para ver textos cortados. */
@UnstableApi
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w360dp-h780dp-xxhdpi")
class TextAudit {
    @get:Rule val rule = createComposeRule()

    private fun conductor(): Conductor {
        Conductor.withoutRenderers = true
        return Conductor.get(RuntimeEnvironment.getApplication())
    }

    private fun settle() {
        repeat(10) { rule.mainClock.advanceTimeBy(100); Thread.sleep(10) }
    }

    @Test
    fun screens() {
        val c = conductor()
        c.selectMode("relax")
        var fontScale by mutableStateOf(1f)
        var first by mutableIntStateOf(0)
        var screen by mutableStateOf("main")
        val longest = c.catalog.quotes.maxBy { it.text.length }
        // Hay animaciones infinitas (visualizador, escenas): el reloj se avanza a mano.
        rule.mainClock.autoAdvance = false
        rule.setContent {
            val d = LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(d.density, fontScale)) {
                OndasTheme("relax") {
                    Box(Modifier.fillMaxSize().background(Bg)) {
                        when (screen) {
                            "main" -> androidx.compose.runtime.key(first, fontScale) {
                                MainScreen(
                                    c, c.settings.value, c.status.value, onScene = true, onOpenImmersive = {}, onOpenStats = {},
                                    onTimerChosen = {}, listState = rememberLazyListState(first), versionName = "1.0.2",
                                )
                            }
                            "quote" -> {
                                QuoteScreen(c, c.settings.value.copy(showQuotes = true), c.status.value) {}
                                Box(Modifier.padding(top = 360.dp)) { QuoteBody(Quote(longest.text, longest.author, listOf())) }
                            }
                            "stats" -> Column { StatsContent(c, 0, {}, {}) }
                        }
                    }
                }
            }
        }
        for (fs in listOf(1f, 1.3f)) {
            fontScale = fs
            screen = "main"
            for (f in listOf(0, 3, 4, 6)) {
                first = f
                settle()
                rule.onRoot().captureRoboImage("build/shots/text-fs$fs-main$f.png")
            }
            screen = "quote"; settle()
            rule.onRoot().captureRoboImage("build/shots/text-fs$fs-quote.png")
            screen = "stats"; settle()
            rule.onRoot().captureRoboImage("build/shots/text-fs$fs-stats.png")
        }
    }
}

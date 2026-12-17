package app.ondas.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToIndex
import androidx.media3.common.util.UnstableApi
import app.ondas.OndasRoot
import app.ondas.playback.Conductor
import app.ondas.update.UpdateManager
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Cambiar el fondo desde los ajustes y desde la vista a pantalla completa, como lo haría una persona. */
@UnstableApi
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w360dp-h780dp-xxhdpi")
class UiTest {
    @get:Rule val rule = createComposeRule()

    private companion object {
        /** Posición de los ajustes en la lista de la pantalla principal (MainScreen). */
        const val SETTINGS_ITEM = 6
    }

    private fun conductor(): Conductor {
        Conductor.withoutRenderers = true
        return Conductor.get(RuntimeEnvironment.getApplication())
    }

    private fun settle(ms: Long = 1500) {
        repeat((ms / 100).toInt()) { rule.mainClock.advanceTimeBy(100); Thread.sleep(15) }
    }

    @Test
    fun backgrounds() {
        val c = conductor()
        rule.mainClock.autoAdvance = false
        rule.setContent { OndasRoot(c, UpdateManager(RuntimeEnvironment.getApplication())) {} }
        settle()
        rule.onRoot().captureRoboImage("build/shots/bg-1-auto.png")

        // Desde los ajustes de la pantalla principal. Las listas se desplazan por índice y el reloj se
        // avanza a mano: performScrollToNode espera a que la lista se mueva sola y con las animaciones
        // infinitas de la app (y el reloj parado) no termina nunca.
        rule.onNodeWithTag("main-list").performScrollToIndex(SETTINGS_ITEM)
        settle()
        rule.onNodeWithText("Sakura").performScrollTo()
        settle()
        rule.onNodeWithText("Sakura").performClick()
        settle(3000)
        assertEquals("sakura", c.settings.value.scene)
        rule.onNodeWithTag("scene-sakura", useUnmergedTree = true).assertExists()
        rule.onRoot().captureRoboImage("build/shots/bg-2-sakura.png")

        // Desde la vista a pantalla completa
        rule.onNodeWithTag("main-list").performScrollToIndex(0)
        settle()
        rule.onNodeWithContentDescription("Ver la escena").performClick()
        settle()
        rule.onNodeWithContentDescription("Cambiar el fondo").performClick()
        settle()
        rule.onNodeWithTag("scene-row").performScrollToIndex(c.catalog.sceneOrder.indexOf("waves"))
        settle()
        rule.onNodeWithText("Olas al atardecer").performClick()
        settle(3000)
        assertEquals("waves", c.settings.value.scene)
        rule.onNodeWithTag("scene-waves", useUnmergedTree = true).assertExists()
        rule.onRoot().captureRoboImage("build/shots/bg-3-waves.png")
    }
}

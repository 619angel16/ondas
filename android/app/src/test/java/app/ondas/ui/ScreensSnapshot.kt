package app.ondas.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.Image
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import app.ondas.data.Catalog
import app.ondas.ui.art.CoverArt
import app.ondas.ui.scene.SvgScene
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test
import java.io.File

class ScreensSnapshot {
    @get:Rule
    val paparazzi = Paparazzi(deviceConfig = DeviceConfig.PIXEL_5, theme = "android:Theme.Material.NoActionBar")

    private val catalog = Catalog.parse(JSONObject(File("src/main/assets/catalog.json").readText()))

    @Test
    fun scenes() {
        for (name in listOf("room", "waves", "sakura", "bamboo", "stars")) {
            val scene = SvgScene.parse(File("src/main/assets/scenes/$name.svg").readText())
            for (t in listOf(3f)) paparazzi.snapshot("$name-$t") {
                Box(Modifier.fillMaxSize()) {
                    Canvas(Modifier.fillMaxSize()) { drawIntoCanvas { scene.draw(it.nativeCanvas, size.width, size.height, t) } }
                }
            }
        }
    }

    @Test
    fun covers() {
        val ids = listOf("f01", "f02", "f03", "f08", "f10", "r01", "m03", "s04", "pd-gb01", "pd-rain-thunder", "r06", "s06")
        paparazzi.snapshot("covers") {
            Column(Modifier.padding(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                ids.chunked(3).forEach { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        row.forEach { Image(CoverArt.bitmap(catalog.track(it)!!, 256).asImageBitmap(), null, Modifier.size(120.dp)) }
                    }
                }
            }
        }
    }
}

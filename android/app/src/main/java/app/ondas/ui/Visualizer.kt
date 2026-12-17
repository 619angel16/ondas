package app.ondas.ui

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import app.ondas.audio.AudioHub
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.min
import kotlin.math.sin

/** Visualizador circular: anillos que respiran y una onda radial según el espectro. */
@Composable
fun Visualizer(playing: Boolean, modifier: Modifier = Modifier) {
    val accent = LocalAccent.current
    val energy = remember { FloatArray(16) }
    var phase by remember { mutableLongStateOf(0L) }
    LaunchedEffect(Unit) {
        while (true) withFrameNanos { phase++ }
    }
    Canvas(modifier) {
        val ph = phase * 0.012f
        val cx = size.width / 2
        val cy = size.height / 2
        val base = min(size.width, size.height) * 0.24f
        val fresh = System.currentTimeMillis() - AudioHub.lastAnalysis < 600

        val breath = (sin(ph * 0.6) * 0.5 + 0.5).toFloat()
        for (k in 3 downTo 1) {
            drawCircle(
                color = accent.main.copy(alpha = 0.07f + if (playing) 0.05f else 0f),
                radius = base * (1 + k * 0.28f + breath * 0.05f * k),
                center = Offset(cx, cy),
                style = Stroke(width = 1.5f * density),
            )
        }

        for (k in 0 until 16) {
            val target = if (playing && fresh) AudioHub.bands[k] else 0f
            energy[k] += (target - energy[k]) * 0.12f
        }
        val path = Path()
        val n = 180
        for (i in 0..n) {
            val a = i.toDouble() / n * PI * 2
            val pos = (0.5 - 0.5 * cos(a * 3 + ph * 0.1)) * 15
            val k0 = floor(pos).toInt()
            val f = (pos - k0).toFloat()
            val v = energy[k0] * (1 - f) + energy[min(15, k0 + 1)] * f
            val wobble = (sin(a * 6 + ph) * 0.015 + sin(a * 3 - ph * 0.7) * 0.015).toFloat()
            val r = base * (1.18f + v * 0.5f + wobble)
            val x = cx + cos(a).toFloat() * r
            val y = cy + sin(a).toFloat() * r
            if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
        }
        drawPath(
            path,
            brush = Brush.linearGradient(listOf(accent.main, accent.second), Offset.Zero, Offset(size.width, size.height)),
            alpha = if (playing) 0.9f else 0.4f,
            style = Stroke(width = 2.5f * density),
        )
    }
}

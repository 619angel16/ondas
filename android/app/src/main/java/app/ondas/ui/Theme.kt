package app.ondas.ui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

val Bg = Color(0xFF0D1020)
val Fg = Color(0xFFEEF0FA)
val Muted = Color(0xFF9AA0BD)
val Line = Color(0x1AFFFFFF)
val CardBg = Color(0x0FFFFFFF)
val CardOnScene = Color(0x940E1020)

@Immutable
data class Accent(val main: Color, val second: Color)

private val ACCENTS = mapOf(
    "focus" to Accent(Color(0xFF7C8CFF), Color(0xFF4FD1C5)),
    "relax" to Accent(Color(0xFFF59E8B), Color(0xFFF6C177)),
    "meditate" to Accent(Color(0xFFB48CFF), Color(0xFFFF8CC8)),
    "sleep" to Accent(Color(0xFF5B7CBF), Color(0xFF2E4A8A)),
)

fun accentFor(mode: String) = ACCENTS[mode] ?: ACCENTS.getValue("focus")

val LocalAccent = compositionLocalOf { accentFor("focus") }

/** Tema oscuro de Ondas; el color de acento sigue al modo con una transición suave. */
@Composable
fun OndasTheme(mode: String, content: @Composable () -> Unit) {
    val target = accentFor(mode)
    val main by animateColorAsState(target.main, tween(1000), label = "accent")
    val second by animateColorAsState(target.second, tween(1000), label = "accent2")
    val scheme = darkColorScheme(
        primary = main,
        secondary = second,
        background = Bg,
        surface = Bg,
        onBackground = Fg,
        onSurface = Fg,
        onPrimary = Bg,
    )
    MaterialTheme(colorScheme = scheme) {
        // Sin una Surface, Compose pinta el texto en negro por defecto: aquí el color base es claro.
        CompositionLocalProvider(
            LocalAccent provides Accent(main, second),
            androidx.compose.material3.LocalContentColor provides Fg,
            content = content,
        )
    }
}

package app.ondas.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.produceState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.ondas.data.Track
import app.ondas.ui.art.CoverArt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Portada generada de una pista (se dibuja en segundo plano y se cachea). */
@Composable
fun Cover(track: Track, size: Dp, modifier: Modifier = Modifier, corner: Dp = 12.dp) {
    val px = when {
        size <= 48.dp -> 128
        size <= 120.dp -> 256
        else -> 384
    }
    val bmp = produceState<ImageBitmap?>(null, track.id, px) {
        value = withContext(Dispatchers.Default) { CoverArt.bitmap(track, px).asImageBitmap() }
    }.value
    Box(modifier.size(size).clip(RoundedCornerShape(corner)).background(CardBg)) {
        if (bmp != null) Image(bmp, null, Modifier.size(size), contentScale = ContentScale.Crop)
    }
}

/** Chip seleccionable con el estilo de la web. */
@Composable
fun Chip(text: String, selected: Boolean, onScene: Boolean, onClick: () -> Unit) {
    val accent = LocalAccent.current
    val shape = RoundedCornerShape(999.dp)
    Box(
        Modifier
            .clip(shape)
            .background(if (selected) accent.main.copy(alpha = 0.22f) else if (onScene) Color(0x730E1020) else CardBg)
            .border(1.dp, if (selected) accent.main else Line, shape)
            .clickable(role = Role.RadioButton, onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 8.dp),
    ) {
        Text(text, fontSize = 13.sp, color = if (selected) Fg else Fg.copy(alpha = 0.85f))
    }
}

/** Botón con forma de píldora (Escena, Frases). */
@Composable
fun PillButton(text: String, icon: ImageVector, onScene: Boolean, active: Boolean = true, onClick: () -> Unit) {
    val shape = RoundedCornerShape(999.dp)
    Row(
        Modifier
            .clip(shape)
            .background(if (onScene) CardOnScene else CardBg)
            .border(1.dp, Line, shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        val alpha = if (active) 1f else 0.55f
        Icon(icon, null, Modifier.size(18.dp), tint = Fg.copy(alpha = alpha))
        Text(text, fontSize = 13.sp, fontWeight = FontWeight.Medium, color = Fg.copy(alpha = alpha))
    }
}

/** Botón de icono cuadrado con fondo de tarjeta. */
@Composable
fun IconSquare(icon: ImageVector, label: String, onScene: Boolean, tint: Color = Fg, size: Dp = 40.dp, onClick: () -> Unit) {
    val shape = RoundedCornerShape(12.dp)
    Box(
        Modifier
            .size(size)
            .clip(shape)
            .background(if (onScene) CardOnScene else CardBg)
            .border(1.dp, Line, shape)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, label, Modifier.size(20.dp), tint = tint)
    }
}

/** Botón redondo de reproducción con el degradado del modo. */
@Composable
fun PlayButton(playing: Boolean, size: Dp, onClick: () -> Unit) {
    val accent = LocalAccent.current
    Box(
        Modifier
            .size(size)
            .clip(CircleShape)
            .background(Brush.linearGradient(listOf(accent.main, accent.second)))
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            if (playing) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
            if (playing) "Pausar" else "Reproducir",
            Modifier.size(size * 0.4f),
            tint = Bg,
        )
    }
}

fun mmss(sec: Double): String {
    val s = sec.toInt().coerceAtLeast(0)
    return "${s / 60}:${(s % 60).toString().padStart(2, '0')}"
}

/** Formato del reloj: h:mm:ss o m:ss. */
fun clockFmt(secIn: Double): String {
    val sec = kotlin.math.ceil(secIn.coerceAtLeast(0.0)).toInt()
    val h = sec / 3600
    val m = (sec % 3600) / 60
    val s = sec % 60
    return (if (h > 0) "$h:" else "") + m.toString().padStart(if (h > 0) 2 else 1, '0') + ":" + s.toString().padStart(2, '0')
}

/**
 * Texto de una línea que reduce su tamaño hasta caber entero (en lugar de cortarse),
 * útil con pantallas estrechas o con la letra del sistema más grande. El tamaño se
 * calcula midiendo el texto antes de dibujarlo, así no hay parpadeos.
 */
@Composable
fun FitText(
    text: String,
    fontSize: androidx.compose.ui.unit.TextUnit,
    modifier: Modifier = Modifier,
    color: Color = Color.Unspecified,
    fontWeight: FontWeight? = null,
    minScale: Float = 0.55f,
    letterSpacing: androidx.compose.ui.unit.TextUnit = androidx.compose.ui.unit.TextUnit.Unspecified,
) {
    androidx.compose.foundation.layout.BoxWithConstraints(modifier) {
        val measurer = androidx.compose.ui.text.rememberTextMeasurer()
        val base = androidx.compose.material3.LocalTextStyle.current.merge(
            androidx.compose.ui.text.TextStyle(fontSize = fontSize, fontWeight = fontWeight, letterSpacing = letterSpacing)
        )
        val maxW = constraints.maxWidth
        val scale = androidx.compose.runtime.remember(text, maxW, base) {
            var sc = 1f
            if (maxW != androidx.compose.ui.unit.Constraints.Infinity) {
                while (sc > minScale &&
                    measurer.measure(text, base.copy(fontSize = fontSize * sc), maxLines = 1, softWrap = false).size.width > maxW
                ) sc -= 0.04f
            }
            sc.coerceAtLeast(minScale)
        }
        Text(
            text,
            fontSize = fontSize * scale,
            color = color,
            fontWeight = fontWeight,
            letterSpacing = letterSpacing,
            maxLines = 1,
            softWrap = false,
            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
        )
    }
}

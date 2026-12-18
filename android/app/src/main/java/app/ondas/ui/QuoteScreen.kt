package app.ondas.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.FormatQuote
import androidx.compose.material.icons.rounded.Landscape
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.animation.core.Animatable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.media3.common.util.UnstableApi
import app.ondas.data.Quote
import app.ondas.data.Settings
import app.ondas.playback.Conductor
import app.ondas.playback.Status

private const val QUOTE_SECONDS = 40

/** Vista inmersiva: la escena a pantalla completa, con frases que cambian cada 40 s. */
@UnstableApi
@Composable
fun QuoteScreen(c: Conductor, settings: Settings, status: Status, onClose: () -> Unit) {
    val accent = LocalAccent.current
    val t = c.activeTrack()
    val mode = t.mode
    var list by remember(mode) { mutableStateOf(c.catalog.quotesForMode(mode).shuffled()) }
    var index by remember(mode) { mutableIntStateOf(0) }
    var tick by remember { mutableIntStateOf(0) } // reinicia la cuenta atrás
    var showScenes by remember { mutableStateOf(false) }
    val bar = remember { Animatable(0f) }

    fun show(dir: Int) {
        if (list.isEmpty()) return
        index = (index + dir + list.size) % list.size
        tick++
    }

    LaunchedEffect(mode, tick, settings.showQuotes) {
        bar.snapTo(0f)
        if (!settings.showQuotes || list.isEmpty()) return@LaunchedEffect
        bar.animateTo(1f, tween(QUOTE_SECONDS * 1000, easing = LinearEasing))
        show(1)
    }

    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.safeDrawing).padding(20.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                FitText(
                    (if (status.phase == "rest") "Descanso" else c.catalog.mode(mode).name).uppercase(),
                    12.sp, letterSpacing = 1.4.sp, color = accent.main, modifier = Modifier.weight(1f),
                )
                IconSquare(Icons.Rounded.Landscape, "Cambiar el fondo", true, tint = if (showScenes) accent.main else Fg) {
                    showScenes = !showScenes
                }
                Spacer(Modifier.width(8.dp))
                PillButton("Frases", Icons.Rounded.FormatQuote, true, active = settings.showQuotes) {
                    c.setShowQuotes(!settings.showQuotes)
                    list = c.catalog.quotesForMode(mode).shuffled(); index = 0; tick++
                }
                Spacer(Modifier.width(8.dp))
                IconSquare(Icons.Rounded.Close, "Salir", true, onClick = onClose)
            }

            AnimatedVisibility(showScenes) {
                LazyRow(
                    Modifier.fillMaxWidth().padding(top = 14.dp).testTag("scene-row"),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    items(c.catalog.sceneOrder) { k ->
                        Chip(c.catalog.scenes[k] ?: k, settings.scene == k, true) { c.setScene(k) }
                    }
                }
            }

            Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                if (settings.showQuotes && list.isNotEmpty()) Box(Modifier.verticalScroll(rememberScrollState())) {
                    AnimatedContent(
                        targetState = list[index % list.size],
                        transitionSpec = { fadeIn(tween(700)) togetherWith fadeOut(tween(450)) },
                        label = "quote",
                    ) { q -> QuoteBody(q) }
                }
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
                Text(
                    "${clockText(status)} · ${t.name}", fontSize = 14.sp, color = Fg.copy(alpha = 0.85f),
                    textAlign = TextAlign.Center,
                    style = TextStyle(shadow = Shadow(Color(0x99000000), blurRadius = 12f)),
                )
                Spacer(Modifier.height(14.dp))
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(18.dp)) {
                    val showNav = settings.showQuotes
                    Box(Modifier.width(44.dp)) { if (showNav) IconSquare(Icons.Rounded.ChevronLeft, "Frase anterior", true, size = 44.dp) { show(-1) } }
                    PlayButton(status.playing, 64.dp) { c.togglePlay() }
                    Box(Modifier.width(44.dp)) { if (showNav) IconSquare(Icons.Rounded.ChevronRight, "Frase siguiente", true, size = 44.dp) { show(1) } }
                }
                Spacer(Modifier.height(16.dp))
                if (settings.showQuotes) {
                    Box(
                        Modifier.fillMaxWidth().widthIn(max = 420.dp).height(3.dp).clip(RoundedCornerShape(2.dp))
                            .background(Color(0x33FFFFFF))
                            .drawBehind { drawRect(accent.main, size = Size(size.width * bar.value, size.height)) },
                    )
                }
            }
        }
    }
}

@Composable
internal fun QuoteBody(q: Quote) {
    val shadow = Shadow(Color(0x8C000000), blurRadius = 24f)
    // Las frases largas se escriben algo más pequeñas para que quepan enteras.
    val size = when {
        q.text.length > 95 -> 22
        q.text.length > 60 -> 24
        else -> 27
    }
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.widthIn(max = 680.dp).padding(horizontal = 8.dp, vertical = 12.dp)) {
        Text(
            "“${q.text}”",
            style = TextStyle(
                fontFamily = FontFamily.Serif, fontSize = size.sp, lineHeight = (size * 1.38f).sp,
                fontStyle = FontStyle.Normal, textAlign = TextAlign.Center, color = Fg, shadow = shadow,
            ),
        )
        if (q.author != "Waves") {
            Spacer(Modifier.height(16.dp))
            Text("— ${q.author}", fontSize = 15.sp, color = Fg.copy(alpha = 0.8f), textAlign = TextAlign.Center, style = TextStyle(shadow = shadow))
        }
    }
}

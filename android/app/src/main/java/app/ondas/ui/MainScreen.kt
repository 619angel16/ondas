package app.ondas.ui

import android.content.Intent
import android.net.Uri
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.FormatQuote
import androidx.compose.material.icons.rounded.Landscape
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material3.Icon
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.media3.common.util.UnstableApi
import app.ondas.data.Settings
import app.ondas.data.Track
import app.ondas.playback.Conductor
import app.ondas.playback.Progress
import app.ondas.playback.Status
import kotlinx.coroutines.delay

private val WAVE_NAMES = mapOf("focus" to "Beta", "relax" to "Alfa", "meditate" to "Theta", "sleep" to "Delta")

@UnstableApi
@Composable
fun MainScreen(
    c: Conductor,
    settings: Settings,
    status: Status,
    onScene: Boolean,
    onOpenImmersive: (withQuotes: Boolean) -> Unit,
    onOpenStats: () -> Unit,
    onTimerChosen: () -> Unit,
    listState: LazyListState = rememberLazyListState(),
    versionName: String = "",
    onCheckUpdates: () -> Unit = {},
    banner: @Composable () -> Unit = {},
) {
    val active = c.activeTrack()
    val filtered = c.filteredTracks(settings)
    val all = c.catalog.tracksForMode(settings.mode)

    var progress by remember { mutableStateOf<Progress?>(null) }
    LaunchedEffect(status.playing, status.trackId) {
        while (true) {
            progress = c.progress()
            if (!status.playing) break
            delay(250)
        }
    }

    BoxWithConstraints(Modifier.fillMaxSize()) {
        val columns = maxOf(2, (maxWidth / 170.dp).toInt()).coerceAtMost(5)
        LazyColumn(
            Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.safeDrawing).testTag("main-list"),
            state = listState,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            item { Header(onScene, onOpenImmersive, onOpenStats) }
            item { Box(Modifier.widthIn(max = 860.dp)) { banner() } }
            item { Modes(c, settings.mode, onScene) }
            item { Stage(status.playing) { c.togglePlay() } }
            item { ClockBlock(c, settings, status) }
            item { NowPlaying(c, active, status, settings, progress, onScene) }
            item { SettingsPanel(c, settings, onScene, onTimerChosen, versionName, onCheckUpdates) }
            item {
                Section {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Bottom) {
                        Text("Pistas", fontSize = 20.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                        Text("${filtered.size} de ${all.size}", color = Muted, fontSize = 13.sp)
                    }
                }
            }
            item {
                val filters = listOf("all" to "Todas", "fav" to "♥ Favoritas", "recordings" to "Grabaciones") +
                    listOf("classical", "ambient", "piano", "electronic", "rain", "brown").map { it to (c.catalog.genres[it] ?: it) }
                LazyRow(
                    Modifier.fillMaxWidth().widthIn(max = 860.dp).padding(top = 10.dp, bottom = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 20.dp),
                ) {
                    items(filters) { (k, label) -> Chip(label, settings.filter == k, onScene) { c.setFilter(k) } }
                }
            }
            if (filtered.isEmpty()) item {
                Text(
                    "Aún no tienes favoritas en este modo. Pulsa ♥ en una pista para guardarla.",
                    color = Muted, textAlign = TextAlign.Center, modifier = Modifier.padding(24.dp),
                )
            }
            items(filtered.chunked(columns), key = { row -> row.joinToString { it.id } }) { row ->
                Row(
                    Modifier.fillMaxWidth().widthIn(max = 860.dp).padding(horizontal = 20.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    row.forEach { t ->
                        TrackTile(
                            c, t, current = t.id == active.id, playing = status.playing,
                            fav = t.id in settings.favorites, modifier = Modifier.weight(1f),
                        )
                    }
                    repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
            item { Spacer(Modifier.height(32.dp)) }
        }
    }
}

@Composable
private fun Section(content: @Composable () -> Unit) {
    Box(Modifier.fillMaxWidth().widthIn(max = 860.dp).padding(horizontal = 20.dp).padding(top = 22.dp)) { content() }
}

@Composable
private fun Header(onScene: Boolean, onOpenImmersive: (Boolean) -> Unit, onOpenStats: () -> Unit) {
    val accent = LocalAccent.current
    val fontScale = androidx.compose.ui.platform.LocalDensity.current.fontScale
    BoxWithConstraints(Modifier.fillMaxWidth().widthIn(max = 860.dp)) {
    // En pantallas estrechas (o con letra grande) los botones se quedan solo con el icono.
    val compact = maxWidth < 380.dp * fontScale.coerceAtLeast(1f)
    Row(
        Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Canvas(Modifier.size(30.dp)) {
            val s = size.width / 32f
            drawCircle(accent.main.copy(alpha = 0.35f), radius = 15 * s, style = Stroke(2 * s))
            val p = androidx.compose.ui.graphics.Path().apply {
                moveTo(5 * s, 16 * s)
                cubicTo(7.2f * s, 11 * s, 9.4f * s, 11 * s, 11.6f * s, 16 * s)
                cubicTo(13.8f * s, 21 * s, 16 * s, 21 * s, 18.2f * s, 16 * s)
                cubicTo(20.4f * s, 11 * s, 22.6f * s, 11 * s, 24.8f * s, 16 * s)
            }
            drawPath(p, accent.main, style = Stroke(2.4f * s, cap = StrokeCap.Round))
        }
        Spacer(Modifier.width(10.dp))
        FitText("Waves", 21.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
        if (compact) {
            IconSquare(Icons.Rounded.Landscape, "Ver la escena", onScene) { onOpenImmersive(false) }
            Spacer(Modifier.width(8.dp))
            IconSquare(Icons.Rounded.FormatQuote, "Modo frases", onScene) { onOpenImmersive(true) }
        } else {
            PillButton("Escena", Icons.Rounded.Landscape, onScene) { onOpenImmersive(false) }
            Spacer(Modifier.width(8.dp))
            PillButton("Frases", Icons.Rounded.FormatQuote, onScene) { onOpenImmersive(true) }
        }
        Spacer(Modifier.width(8.dp))
        IconSquare(Icons.Rounded.BarChart, "Ver estadísticas", onScene, onClick = onOpenStats)
    }
    }
}

@UnstableApi
@Composable
private fun Modes(c: Conductor, mode: String, onScene: Boolean) {
    val accent = LocalAccent.current
    val keys = c.catalog.modeOrder
    Column(Modifier.fillMaxWidth().widthIn(max = 860.dp).padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        keys.chunked(2).forEach { pair ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                pair.forEach { k ->
                    val m = c.catalog.mode(k)
                    val sel = k == mode
                    val shape = RoundedCornerShape(16.dp)
                    Column(
                        Modifier
                            .weight(1f)
                            .clip(shape)
                            .background(if (sel) accent.main.copy(alpha = 0.18f) else if (onScene) CardOnScene else CardBg)
                            .border(1.dp, if (sel) accent.main else Line, shape)
                            .clickable(role = Role.RadioButton) { c.selectMode(k) }
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                    ) {
                        FitText(m.name, 15.sp, fontWeight = FontWeight.SemiBold)
                        FitText("${WAVE_NAMES[k]} · ${m.amRate.toInt()} Hz", 12.sp, color = Muted)
                    }
                }
            }
        }
    }
}

@Composable
private fun Stage(playing: Boolean, onToggle: () -> Unit) {
    Box(Modifier.padding(top = 14.dp).size(300.dp), contentAlignment = Alignment.Center) {
        Visualizer(playing, Modifier.fillMaxSize())
        PlayButton(playing, 104.dp, onToggle)
    }
}

@UnstableApi
@Composable
private fun ClockBlock(c: Conductor, settings: Settings, status: Status) {
    val text = clockText(status)
    val phase = status.message ?: when {
        !status.playing -> if (status.elapsed > 0) "En pausa" else "Pulsa play para empezar"
        settings.timer == "pomodoro" -> if (status.phase == "rest") "Descanso · respira y estírate"
            else "Bloque de ${c.catalog.mode(settings.mode).name.lowercase()}"
        status.remaining != null -> "Tiempo restante"
        else -> "Tiempo de sesión"
    }
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(bottom = 8.dp)) {
        Text(text, fontSize = 40.sp, fontWeight = FontWeight.Light, letterSpacing = 1.sp)
        Text(phase, color = Muted, fontSize = 14.sp)
    }
}

fun clockText(status: Status): String =
    status.remaining?.let { clockFmt(it) } ?: if (status.elapsed > 0) clockFmt(status.elapsed) else "∞"

@UnstableApi
@Composable
private fun NowPlaying(c: Conductor, t: Track, status: Status, settings: Settings, progress: Progress?, onScene: Boolean) {
    val context = LocalContext.current
    val accent = LocalAccent.current
    val shape = RoundedCornerShape(18.dp)
    Column(
        Modifier
            .fillMaxWidth()
            .widthIn(max = 860.dp)
            .padding(horizontal = 20.dp, vertical = 8.dp)
            .clip(shape)
            .background(if (onScene) CardOnScene else CardBg)
            .border(1.dp, Line, shape)
            .padding(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Cover(t, 84.dp)
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                FitText("SONANDO AHORA", 11.sp, color = accent.main, letterSpacing = 1.2.sp, fontWeight = FontWeight.SemiBold)
                Text(t.name, fontSize = 17.sp, fontWeight = FontWeight.SemiBold, lineHeight = 21.sp)
                val rest = if (status.phase == "rest") "Descanso · " else ""
                val meta = if (t.isFile) {
                    val perf = if (t.performer.isNotBlank() && t.performer != "—") " · ${t.performer}" else ""
                    "$rest${t.composer}$perf"
                } else "$rest${c.catalog.genres[t.genre]} · ${t.mood} · ${c.catalog.mode(t.mode).name}"
                Text(meta, fontSize = 13.sp, color = Muted)
                if (t.isFile) {
                    Text(
                        "${t.license} · Ver en Wikimedia Commons",
                        fontSize = 12.sp, color = Muted, textDecoration = TextDecoration.Underline,
                        modifier = Modifier.padding(top = 2.dp).clickable {
                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(t.page)))
                        },
                    )
                }
            }
        }
        Row(Modifier.padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            ArrangementBar(c, t, progress, status.playing, Modifier.weight(1f))
            Spacer(Modifier.width(10.dp))
            IconSquare(Icons.Rounded.SkipPrevious, "Pista anterior", onScene) { c.step(-1) }
            Spacer(Modifier.width(6.dp))
            IconSquare(Icons.Rounded.SkipNext, "Pista siguiente", onScene) { c.step(1) }
            Spacer(Modifier.width(6.dp))
            val fav = t.id in settings.favorites
            IconSquare(
                if (fav) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder,
                if (fav) "Quitar de favoritas" else "Añadir a favoritas",
                onScene, tint = if (fav) Color(0xFFFF6B8B) else Fg,
            ) { c.toggleFavorite(t.id) }
        }
    }
}

/** Estructura de la pista: un segmento por sección, el actual con su progreso. */
@UnstableApi
@Composable
private fun ArrangementBar(c: Conductor, t: Track, progress: Progress?, playing: Boolean, modifier: Modifier) {
    val accent = LocalAccent.current
    Column(modifier) {
        val sec = progress?.section
        val label: String
        Row(Modifier.fillMaxWidth().height(6.dp), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
            if (!t.isFile) {
                val arr = c.catalog.arrangements.getValue(t.mode)
                val total = arr.totalCycles.toFloat()
                arr.sections.forEachIndexed { i, s ->
                    val fill = when {
                        sec == null -> 0f
                        i < sec.index -> 1f
                        i == sec.index -> if (playing || sec.cycle > 0 || sec.cycleFraction > 0) ((sec.cycle + sec.cycleFraction) / s.cycles).toFloat() else 0f
                        else -> 0f
                    }
                    Bar(fill, accent.main, Modifier.weight(s.cycles / total))
                }
            } else {
                val p = progress
                val f = if (p != null && p.durationSec > 0) (p.positionSec / p.durationSec).toFloat().coerceIn(0f, 1f) else 0f
                Bar(f, accent.main, Modifier.weight(1f))
            }
        }
        label = if (!t.isFile) {
            sec?.let { it.label + if (it.loop > 0) " · vuelta ${it.loop + 1}" else "" } ?: ""
        } else {
            val p = progress
            if (t.loop) "${mmss(p?.positionSec ?: 0.0)} · en bucle"
            else "${mmss(p?.positionSec ?: 0.0)} / ${mmss(p?.durationSec ?: t.duration.toDouble())}"
        }
        Text(label, fontSize = 12.sp, color = Muted, modifier = Modifier.padding(top = 6.dp))
    }
}

@Composable
private fun Bar(fill: Float, color: Color, modifier: Modifier) {
    Box(modifier.fillMaxSize().clip(RoundedCornerShape(3.dp)).background(Color(0x22FFFFFF))) {
        Box(Modifier.fillMaxWidth(fill).fillMaxSize().background(color))
    }
}

@UnstableApi
@Composable
private fun TrackTile(c: Conductor, t: Track, current: Boolean, playing: Boolean, fav: Boolean, modifier: Modifier) {
    val accent = LocalAccent.current
    Column(
        modifier
            .clip(RoundedCornerShape(14.dp))
            .clickable {
                if (current && playing) c.togglePlay() else c.playTrack(t.id)
            }
            .padding(4.dp),
    ) {
        Box(Modifier.fillMaxWidth().aspectRatio(1f)) {
            BoxWithConstraints(Modifier.fillMaxSize()) {
                Cover(t, maxWidth, corner = 12.dp, modifier = if (current) Modifier.border(2.dp, accent.main, RoundedCornerShape(12.dp)) else Modifier)
            }
            Box(
                Modifier.align(Alignment.BottomEnd).padding(8.dp).size(30.dp).clip(CircleShape).background(Color(0x99000000)),
                contentAlignment = Alignment.Center,
            ) {
                if (current && playing) EqIcon(accent.main) else Icon(Icons.Rounded.PlayArrow, null, Modifier.size(18.dp), tint = Fg)
            }
            if (fav) Text("♥", color = Color(0xFFFF6B8B), fontSize = 15.sp, modifier = Modifier.align(Alignment.TopEnd).padding(8.dp))
        }
        Text(
            t.name, fontSize = 14.sp, fontWeight = FontWeight.Medium, lineHeight = 18.sp,
            modifier = Modifier.padding(top = 6.dp), color = if (current) accent.main else Fg,
        )
        val meta = if (t.isFile) "${t.composer} · ${if (t.loop) "Bucle" else mmss(t.duration.toDouble())}"
            else "${c.catalog.genres[t.genre]} · ${t.mood}"
        Text(meta, fontSize = 12.sp, color = Muted, lineHeight = 15.sp)
    }
}

/** Ecualizador animado sobre la pista que suena. */
@Composable
private fun EqIcon(color: Color) {
    var t by remember { mutableStateOf(0f) }
    LaunchedEffect(Unit) {
        val start = androidx.compose.runtime.withFrameNanos { it }
        while (true) androidx.compose.runtime.withFrameNanos { t = (it - start) / 1e9f }
    }
    Canvas(Modifier.size(14.dp)) {
        val w = size.width / 5
        for (i in 0 until 3) {
            val h = size.height * (0.3f + 0.7f * (0.5f + 0.5f * kotlin.math.sin(t * 5f + i * 1.7f)))
            drawLine(color, Offset(w * (1 + i * 1.5f), size.height), Offset(w * (1 + i * 1.5f), size.height - h), strokeWidth = w, cap = StrokeCap.Round)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@UnstableApi
@Composable
private fun SettingsPanel(c: Conductor, s: Settings, onScene: Boolean, onTimerChosen: () -> Unit, versionName: String, onCheckUpdates: () -> Unit) {
    val accent = LocalAccent.current
    val shape = RoundedCornerShape(18.dp)
    Column(
        Modifier
            .fillMaxWidth()
            .widthIn(max = 860.dp)
            .padding(horizontal = 20.dp, vertical = 8.dp)
            .clip(shape)
            .background(if (onScene) CardOnScene else CardBg)
            .border(1.dp, Line, shape)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Field("Intensidad de modulación") {
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).border(1.dp, Line, RoundedCornerShape(12.dp)),
            ) {
                listOf("low" to "Baja", "medium" to "Media", "high" to "Alta").forEach { (k, label) ->
                    val sel = s.intensity == k
                    Box(
                        Modifier.weight(1f)
                            .background(if (sel) accent.main.copy(alpha = 0.25f) else Color.Transparent)
                            .clickable(role = Role.RadioButton) { c.setIntensity(k) }
                            .padding(vertical = 10.dp),
                        contentAlignment = Alignment.Center,
                    ) { Text(label, fontSize = 14.sp, fontWeight = if (sel) FontWeight.SemiBold else FontWeight.Normal) }
                }
            }
        }
        Field("Temporizador") {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("0" to "Sin límite", "pomodoro" to "Pomodoro 25/5", "30" to "30 min", "60" to "60 min", "90" to "90 min").forEach { (k, label) ->
                    Chip(label, s.timer == k, onScene) { c.setTimer(k); if (k != "0") onTimerChosen() }
                }
            }
        }
        Field("Fondo") {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                c.catalog.sceneOrder.forEach { k ->
                    Chip(c.catalog.scenes[k] ?: k, s.scene == k, onScene) { c.setScene(k) }
                }
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Cambiar de pista cada 10 minutos", fontSize = 14.sp, modifier = Modifier.weight(1f))
            Switch(
                s.autoNext, { c.setAutoNext(it) },
                colors = SwitchDefaults.colors(checkedTrackColor = accent.main, checkedThumbColor = Bg),
            )
        }
        Field("Volumen") {
            Slider(
                s.volume, { c.setVolume(it) },
                colors = SliderDefaults.colors(thumbColor = accent.main, activeTrackColor = accent.main),
            )
        }
        Text(
            "🎧 Mejor con auriculares. La música sigue sonando con la pantalla apagada y se controla desde la notificación.",
            fontSize = 12.sp, color = Muted,
        )
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Waves $versionName", fontSize = 13.sp, color = Muted, modifier = Modifier.weight(1f))
            androidx.compose.material3.TextButton(onClick = onCheckUpdates) {
                Text("Buscar actualizaciones", color = accent.main, fontSize = 13.sp, textAlign = TextAlign.End)
            }
        }
    }
}

@Composable
private fun Field(label: String, content: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(label, fontSize = 13.sp, color = Muted, fontWeight = FontWeight.Medium)
        content()
    }
}

@Composable
fun FadeIn(visible: Boolean, content: @Composable () -> Unit) {
    AnimatedVisibility(visible, enter = fadeIn(), exit = fadeOut()) { content() }
}

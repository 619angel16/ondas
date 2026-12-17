package app.ondas.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.media3.common.util.UnstableApi
import app.ondas.playback.Conductor
import java.time.LocalDate
import kotlin.math.roundToInt

private fun minLabel(sec: Double): String {
    val min = (sec / 60).roundToInt()
    return if (min >= 60) "%.1f h".format(min / 60.0) else "$min min"
}

@OptIn(ExperimentalMaterial3Api::class)
@UnstableApi
@Composable
fun StatsSheet(c: Conductor, onDismiss: () -> Unit) {
    val accent = LocalAccent.current
    var version by remember { mutableIntStateOf(0) }
    var confirm by remember { mutableStateOf(false) }
    val stats = c.stats

    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true), containerColor = Bg) {
        StatsContent(c, version, onReset = { confirm = true }, onDismiss = onDismiss)
    }

    if (confirm) {
        AlertDialog(
            onDismissRequest = { confirm = false },
            title = { Text("¿Borrar todo el historial de escucha?") },
            confirmButton = { TextButton({ stats.reset(); confirm = false; version++ }) { Text("Borrar") } },
            dismissButton = { TextButton({ confirm = false }) { Text("Cancelar") } },
            containerColor = Bg,
        )
    }
}

@UnstableApi
@Composable
fun StatsContent(c: Conductor, version: Int, onReset: () -> Unit, onDismiss: () -> Unit) {
    val accent = LocalAccent.current
    val stats = c.stats
        Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 22.dp).navigationBarsPadding()) {
            if (version < 0) return@Column // se vuelve a leer tras borrar
            Text("Tu progreso", fontSize = 22.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(16.dp))
            val today = LocalDate.now()
            val week = (0 until 7).sumOf { stats.daySum(today.minusDays(it.toLong())) }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatBox("${(stats.daySum(today) / 60).roundToInt()}", "min hoy", Modifier.weight(1f))
                StatBox("${(week / 60).roundToInt()}", "min esta semana", Modifier.weight(1f))
                StatBox("${stats.streak()}", "días seguidos", Modifier.weight(1f))
            }

            Spacer(Modifier.height(22.dp))
            Text("Por modo (total)", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(10.dp))
            val totals = stats.modeTotals()
            val max = maxOf(1.0, totals.values.maxOrNull() ?: 1.0)
            c.catalog.modeOrder.forEach { m ->
                val v = totals[m] ?: 0.0
                Column(Modifier.padding(vertical = 6.dp)) {
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text(c.catalog.mode(m).name, fontSize = 14.sp, modifier = Modifier.weight(1f))
                        Text(minLabel(v), fontSize = 13.sp, color = Muted)
                    }
                    Spacer(Modifier.height(6.dp))
                    Box(Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)).background(CardBg)) {
                        Box(Modifier.fillMaxWidth((v / max).toFloat()).height(8.dp).background(accent.main))
                    }
                }
            }

            Spacer(Modifier.height(22.dp))
            Text("Tus pistas más escuchadas", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(10.dp))
            val top = stats.tracks.entries
                .filter { c.catalog.track(it.key) != null && it.value >= 30 }
                .sortedByDescending { it.value }
                .take(5)
            if (top.isEmpty()) Text("Todavía no hay datos.", color = Muted, fontSize = 14.sp)
            top.forEach { (id, s) ->
                val t = c.catalog.track(id)!!
                Row(Modifier.padding(vertical = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                    Cover(t, 38.dp, corner = 8.dp)
                    Spacer(Modifier.width(12.dp))
                    Text(t.name, fontSize = 14.sp, modifier = Modifier.weight(1f).padding(end = 10.dp))
                    Text(minLabel(s), fontSize = 13.sp, color = Muted)
                }
            }

            Row(Modifier.fillMaxWidth().padding(vertical = 18.dp), horizontalArrangement = Arrangement.End) {
                TextButton(onClick = onReset) { Text("Borrar datos", color = Muted) }
                TextButton(onClick = onDismiss) { Text("Cerrar", color = accent.main) }
            }
        }
}

@Composable
private fun StatBox(value: String, label: String, modifier: Modifier) {
    Column(
        modifier.clip(RoundedCornerShape(14.dp)).background(CardBg).padding(vertical = 14.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        FitText(value, 26.sp, fontWeight = FontWeight.SemiBold)
        Text(label, fontSize = 12.sp, color = Muted, textAlign = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.padding(horizontal = 6.dp))
    }
}

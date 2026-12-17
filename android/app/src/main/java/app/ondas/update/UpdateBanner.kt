package app.ondas.update

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.SystemUpdate
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle

/** Tarjeta en la pantalla principal que muestra el estado de las actualizaciones. */
@Composable
fun UpdateBanner(manager: UpdateManager, modifier: Modifier = Modifier) {
    val state by manager.state.collectAsStateWithLifecycle()
    var showNotes by remember { mutableStateOf(false) }
    var needsPermission by remember { mutableStateOf(false) }

    val visible = state !is UpdateState.Idle && state !is UpdateState.Checking
    AnimatedVisibility(visible = visible, modifier = modifier) {
        Card(
            colors = CardDefaults.cardColors(containerColor = androidx.compose.ui.graphics.Color(0xF0161A33), contentColor = app.ondas.ui.Fg),
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp),
        ) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.SystemUpdate, contentDescription = null)
                    Spacer(Modifier.width(12.dp))
                    Text(
                        when (val s = state) {
                            is UpdateState.Available -> "Nueva versión disponible: ${s.release.tag}"
                            is UpdateState.Downloading -> "Descargando ${s.release.tag}… ${(s.progress * 100).toInt()} %"
                            is UpdateState.ReadyToInstall ->
                                if (needsPermission) "Permite instalar apps desde Waves y vuelve a pulsar Instalar"
                                else "${s.release.tag} lista para instalar"
                            UpdateState.UpToDate -> "Tienes la última versión (${manager.currentVersion})"
                            UpdateState.NotConfigured -> "Las actualizaciones automáticas no están configuradas en esta compilación"
                            is UpdateState.Error -> s.message
                            else -> ""
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.weight(1f),
                    )
                }
                (state as? UpdateState.Downloading)?.let {
                    LinearProgressIndicator(progress = { it.progress }, modifier = Modifier.fillMaxWidth())
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    when (val s = state) {
                        is UpdateState.Available -> {
                            if (s.release.notes.isNotBlank()) TextButton(onClick = { showNotes = true }) { Text("Novedades") }
                            TextButton(onClick = manager::dismiss) { Text("Más tarde") }
                            Button(onClick = { manager.download(s.release) }) { Text("Actualizar") }
                        }
                        is UpdateState.ReadyToInstall -> {
                            TextButton(onClick = manager::dismiss) { Text("Más tarde") }
                            Button(onClick = { needsPermission = !manager.install(s.apk) }) { Text("Instalar") }
                        }
                        is UpdateState.Downloading -> Unit
                        else -> TextButton(onClick = manager::dismiss) { Text("Cerrar") }
                    }
                }
            }
        }
    }

    val release = (state as? UpdateState.Available)?.release
    if (showNotes && release != null) {
        AlertDialog(
            onDismissRequest = { showNotes = false },
            title = { Text(release.title) },
            text = {
                Text(release.notes, modifier = Modifier.heightIn(max = 400.dp).verticalScroll(rememberScrollState()))
            },
            confirmButton = { TextButton(onClick = { showNotes = false }) { Text("Cerrar") } },
        )
    }
}

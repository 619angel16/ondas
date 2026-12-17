package app.ondas.playback

import android.content.Context
import android.net.Uri
import android.os.SystemClock
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.ForwardingPlayer
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.audio.AudioSink
import androidx.media3.exoplayer.audio.DefaultAudioSink
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import app.ondas.audio.AmProcessor
import app.ondas.audio.AudioHub
import app.ondas.audio.Chime
import app.ondas.audio.RoutingDataSource
import app.ondas.audio.SectionPos
import app.ondas.audio.Timeline
import app.ondas.audio.synthUri
import app.ondas.data.Catalog
import app.ondas.data.Settings
import app.ondas.data.Stats
import app.ondas.data.Track
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/** Estado de la sesión de escucha para la interfaz. */
data class Status(
    val playing: Boolean = false,
    val trackId: String = "f01",
    val phase: String = "work", // work | rest
    val remaining: Double? = null,
    val elapsed: Double = 0.0,
    val message: String? = null,
)

/** Progreso de la pista: secciones (generadas) o tiempo (grabaciones). */
data class Progress(val section: SectionPos?, val positionSec: Double, val durationSec: Double)

/**
 * Lógica de reproducción de Ondas: el reproductor, la lista de pistas del modo,
 * el temporizador y pomodoro, el cambio automático de pista, la modulación y las
 * estadísticas. Vive mientras el proceso, así sigue funcionando en segundo plano.
 */
@UnstableApi
class Conductor private constructor(private val app: Context) {
    val catalog = Catalog.get(app)
    private val prefs = app.getSharedPreferences("ondas", Context.MODE_PRIVATE)
    private val scope = MainScope()

    private val _settings = MutableStateFlow(Settings.load(prefs, catalog))
    val settings: StateFlow<Settings> = _settings.asStateFlow()
    val stats = Stats(prefs)

    private val _status = MutableStateFlow(Status(trackId = currentTrack().id))
    val status: StateFlow<Status> = _status.asStateFlow()

    private var trackElapsed = 0.0
    private var mediaErrors = 0
    private var pausing = false
    private var ending = false
    private var ticker: Job? = null
    private var pendingPause: Job? = null

    val player: ExoPlayer = buildPlayer()
    val sessionPlayer: Player = SessionPlayer(player)

    init {
        resetTimer()
        player.volume = settings.value.volume
        player.addListener(object : Player.Listener {
            override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
                val t = catalog.track(mediaItem?.mediaId) ?: return
                if (_status.value.phase == "work" && t.mode == settings.value.mode && reason != Player.MEDIA_ITEM_TRANSITION_REASON_PLAYLIST_CHANGED) {
                    edit { it.copy(trackByMode = it.trackByMode + (t.mode to t.id)) }
                }
                trackElapsed = 0.0
                applyTrackParams(t)
                _status.update { it.copy(trackId = t.id) }
            }

            override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
                if (!pausing) setPlaying(playWhenReady)
            }

            override fun onPlaybackStateChanged(state: Int) {
                if (state == Player.STATE_READY) _status.update { it.copy(message = null) }
            }

            override fun onPlayerError(error: PlaybackException) {
                _status.update { it.copy(message = "No se pudo cargar la pista; pasando a la siguiente…") }
                if (++mediaErrors <= 3) scope.launch {
                    delay(1500)
                    val n = player.mediaItemCount
                    if (n > 0) player.seekTo((player.currentMediaItemIndex + 1) % n, 0)
                    player.prepare()
                    player.play()
                } else {
                    setPlaying(false)
                }
            }
        })
        syncPlayer(fade = false)
    }

    // ---------- Reproductor ----------

    private fun buildPlayer(): ExoPlayer {
        val renderers = object : DefaultRenderersFactory(app) {
            override fun buildAudioSink(context: Context, enableFloatOutput: Boolean, enableAudioTrackPlaybackParams: Boolean): AudioSink =
                DefaultAudioSink.Builder(context)
                    .setAudioProcessors(arrayOf(AmProcessor()))
                    .build()
        }
        val http = DefaultHttpDataSource.Factory()
            .setUserAgent("Waves/1.0 (Android; app personal)")
            .setAllowCrossProtocolRedirects(true)
        val dataSources = RoutingDataSource.Factory(DefaultDataSource.Factory(app, http), catalog)
        val loadControl = DefaultLoadControl.Builder()
            .setBufferDurationsMs(15_000, 40_000, 1_000, 2_000)
            .build()
        val factory: androidx.media3.exoplayer.RenderersFactory =
            if (withoutRenderers) androidx.media3.exoplayer.RenderersFactory { _, _, _, _, _ -> arrayOf(androidx.media3.exoplayer.metadata.MetadataRenderer({ }, null)) } else renderers
        return ExoPlayer.Builder(app, factory)
            .setMediaSourceFactory(DefaultMediaSourceFactory(dataSources))
            .setLoadControl(loadControl)
            .setAudioAttributes(
                AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(),
                true,
            )
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build()
    }

    private fun mediaItem(t: Track): MediaItem {
        val modeName = catalog.mode(t.mode).name
        val meta = MediaMetadata.Builder()
            .setTitle(t.name)
            .setArtist(if (t.isFile) t.composer else "Waves · $modeName")
            .setAlbumTitle(if (t.isFile) "Waves · $modeName" else catalog.genres[t.genre])
            .setArtworkUri(Uri.parse("$ART_SCHEME://cover/${t.id}"))
            .setIsPlayable(true)
            .setIsBrowsable(false)
            .build()
        return MediaItem.Builder()
            .setMediaId(t.id)
            .setUri(if (t.isFile) Uri.parse(t.url) else synthUri(t.id))
            .apply { if (!t.isFile) setMimeType(MimeTypes.AUDIO_WAV) }
            .setMediaMetadata(meta)
            .build()
    }

    // ---------- Pistas ----------

    fun currentTrack(mode: String = settings.value.mode): Track {
        val t = catalog.track(settings.value.trackByMode[mode])
        return if (t != null && t.mode == mode) t else catalog.tracksForMode(mode).first()
    }

    private fun restTrack(): Track =
        catalog.tracks.firstOrNull { it.mode == "relax" && it.id in settings.value.favorites } ?: currentTrack("relax")

    fun activeTrack(): Track = if (_status.value.phase == "rest") restTrack() else currentTrack()

    fun filteredTracks(s: Settings = settings.value): List<Track> {
        val list = catalog.tracksForMode(s.mode)
        return when (s.filter) {
            "all" -> list
            "fav" -> list.filter { it.id in s.favorites }
            "recordings" -> list.filter { it.isFile }
            else -> list.filter { it.genre == s.filter }
        }
    }

    /** Lista que se carga en el reproductor: la del filtro, con la pista actual dentro. */
    private fun playlist(): List<Track> {
        val cur = activeTrack()
        if (_status.value.phase == "rest") return listOf(cur)
        val list = filteredTracks().ifEmpty { catalog.tracksForMode(settings.value.mode) }
        return if (list.any { it.id == cur.id }) list else listOf(cur) + list
    }

    private fun syncPlayer(fade: Boolean) {
        val list = playlist()
        val cur = activeTrack()
        val ids = list.map { it.id }
        val curIdx = ids.indexOf(cur.id)
        val playerIds = List(player.mediaItemCount) { player.getMediaItemAt(it).mediaId }
        val playingId = player.currentMediaItem?.mediaId
        when {
            playerIds == ids && playingId == cur.id -> Unit
            playingId == cur.id && player.mediaItemCount > 0 -> {
                // Misma pista: se rehace la lista alrededor sin cortar el sonido.
                val pi = player.currentMediaItemIndex
                if (pi + 1 < player.mediaItemCount) player.removeMediaItems(pi + 1, player.mediaItemCount)
                if (pi > 0) player.removeMediaItems(0, pi)
                if (curIdx > 0) player.addMediaItems(0, list.subList(0, curIdx).map(::mediaItem))
                if (curIdx + 1 < list.size) player.addMediaItems(list.subList(curIdx + 1, list.size).map(::mediaItem))
            }
            else -> withFade(fade) {
                player.setMediaItems(list.map(::mediaItem), curIdx, 0)
                // No se carga nada hasta que se pulsa play.
                if (_status.value.playing) player.prepare()
            }
        }
        applyTrackParams(cur)
        _status.update { it.copy(trackId = cur.id) }
    }

    /** Fundido corto entre pistas mientras suena. */
    private fun withFade(fade: Boolean, block: () -> Unit) {
        if (!fade || !_status.value.playing) { block(); return }
        AudioHub.fadeOut(0.35)
        scope.launch {
            delay(420)
            block()
            AudioHub.fadeIn(1.2)
        }
    }

    private fun applyTrackParams(t: Track) {
        val m = catalog.mode(t.mode)
        AudioHub.amRate = m.amRate
        AudioHub.depth = (catalog.intensity[settings.value.intensity] ?: 0.32) * m.depthScale
        AudioHub.cutoff = if (t.isFile) catalog.fileTone[t.mode] ?: 20000.0 else 20000.0
        player.repeatMode = if (t.loop || _status.value.phase == "rest") Player.REPEAT_MODE_ONE else Player.REPEAT_MODE_ALL
    }

    // ---------- Acciones ----------

    fun togglePlay() = if (_status.value.playing) pause() else play()

    fun play() {
        pendingPause?.cancel()
        pausing = false
        ending = false
        if (_status.value.remaining == 0.0) resetTimer()
        syncPlayer(fade = false)
        if (player.playbackState == Player.STATE_IDLE) player.prepare()
        AudioHub.fadeIn(if (activeTrack().isFile) 1.5 else 0.3)
        player.play()
        setPlaying(true)
    }

    fun pause(fadeSecs: Double = 0.6) {
        if (!_status.value.playing && !player.playWhenReady) return
        pausing = true
        setPlaying(false)
        AudioHub.fadeOut(fadeSecs)
        pendingPause?.cancel()
        pendingPause = scope.launch {
            delay((fadeSecs * 1000).toLong() + 250)
            player.pause()
            pausing = false
            stats.save()
        }
    }

    fun step(dir: Int) {
        if (_status.value.phase == "rest") return
        val n = player.mediaItemCount
        if (n == 0) return
        val target = (player.currentMediaItemIndex + dir + n) % n
        trackElapsed = 0.0
        withFade(true) { player.seekTo(target, 0) }
    }

    fun playTrack(id: String) {
        val t = catalog.track(id) ?: return
        mediaErrors = 0
        edit { it.copy(mode = t.mode, trackByMode = it.trackByMode + (t.mode to id)) }
        trackElapsed = 0.0
        if (_status.value.phase == "rest") resetTimer()
        syncPlayer(fade = true)
        if (!_status.value.playing) play()
    }

    fun selectMode(mode: String) {
        if (mode !in catalog.modes || mode == settings.value.mode) return
        edit { it.copy(mode = mode) }
        trackElapsed = 0.0
        syncPlayer(fade = true)
    }

    fun setFilter(f: String) {
        edit { it.copy(filter = f) }
        syncPlayer(fade = true)
    }

    fun toggleFavorite(id: String) {
        edit { s -> s.copy(favorites = if (id in s.favorites) s.favorites - id else s.favorites + id) }
        if (settings.value.filter == "fav") syncPlayer(fade = true)
    }

    fun setIntensity(level: String) {
        edit { it.copy(intensity = level) }
        applyTrackParams(activeTrack())
    }

    fun setTimer(t: String) {
        edit { it.copy(timer = t) }
        _status.update { it.copy(elapsed = 0.0) }
        resetTimer()
        syncPlayer(fade = true)
    }

    fun setVolume(v: Float) {
        edit { it.copy(volume = v) }
        player.volume = v
    }

    fun setAutoNext(on: Boolean) {
        trackElapsed = 0.0
        edit { it.copy(autoNext = on) }
    }

    fun setScene(scene: String) = edit { it.copy(scene = scene) }

    fun setShowQuotes(on: Boolean) = edit { it.copy(showQuotes = on) }

    private fun edit(f: (Settings) -> Settings) {
        _settings.update(f)
        prefs.edit().putString("settings", settings.value.toJson()).apply()
    }

    // ---------- Progreso ----------

    fun progress(): Progress {
        val t = activeTrack()
        val pos = if (player.currentMediaItem?.mediaId == t.id) player.currentPosition / 1000.0 else 0.0
        if (t.isFile) {
            val d = player.duration.takeIf { it != C.TIME_UNSET && it > 0 }?.div(1000.0) ?: t.duration.toDouble()
            return Progress(null, pos, d)
        }
        val tl = Timeline(catalog.mode(t.mode), t, catalog.arrangements.getValue(t.mode))
        return Progress(tl.at(pos), pos, 0.0)
    }

    // ---------- Temporizador ----------

    private fun resetTimer() {
        val t = settings.value.timer
        val remaining = when (t) {
            "0" -> null
            "pomodoro" -> POMODORO_WORK
            else -> t.toDoubleOrNull()?.times(60)
        }
        _status.update { it.copy(phase = "work", remaining = remaining) }
    }

    private fun setPlaying(on: Boolean) {
        _status.update { it.copy(playing = on) }
        if (on) startTicker() else { ticker?.cancel(); ticker = null; stats.save() }
    }

    private fun startTicker() {
        if (ticker?.isActive == true) return
        ticker = scope.launch {
            var last = SystemClock.elapsedRealtime()
            while (isActive) {
                delay(1000)
                val now = SystemClock.elapsedRealtime()
                val dt = (now - last) / 1000.0
                last = now
                if (ending || !player.isPlaying) continue
                tick(dt)
            }
        }
    }

    private fun tick(dt: Double) {
        val t = activeTrack()
        stats.add(t.mode, t.id, dt)
        var st = _status.value
        st = st.copy(elapsed = st.elapsed + dt)
        _status.value = st
        st.remaining?.let { r ->
            val left = r - dt
            _status.update { it.copy(remaining = maxOf(0.0, left)) }
            if (left <= 0) { onTimerEnd(); return }
        }
        // Las pistas que no terminan solas (generadas o en bucle) cambian cada 10 minutos.
        if ((!t.isFile || t.loop) && settings.value.autoNext && st.phase == "work") {
            trackElapsed += dt
            if (trackElapsed >= 10 * 60) step(1)
        }
    }

    private fun onTimerEnd() {
        if (settings.value.timer == "pomodoro") {
            Chime.play(settings.value.volume)
            val rest = _status.value.phase == "work"
            _status.update { it.copy(phase = if (rest) "rest" else "work", remaining = if (rest) POMODORO_REST else POMODORO_WORK) }
            trackElapsed = 0.0
            syncPlayer(fade = true)
            Notifier.notify(app, if (rest) "¡Bloque completado! Toca descansar 5 minutos." else "Descanso terminado. Volvemos al trabajo.")
        } else {
            ending = true
            pause(fadeSecs = 8.0)
            scope.launch {
                delay(8300)
                Chime.play(settings.value.volume)
                Notifier.notify(app, "Sesión terminada.")
                _status.update { it.copy(elapsed = 0.0) }
                resetTimer()
                ending = false
            }
        }
    }

    // ---------- Jugador para la sesión multimedia (pantalla de bloqueo, notificación) ----------

    private inner class SessionPlayer(p: Player) : ForwardingPlayer(p) {
        private fun synthNow() = catalog.track(currentMediaItem?.mediaId)?.isFile == false

        override fun play() = this@Conductor.play()
        override fun pause() = this@Conductor.pause()
        override fun setPlayWhenReady(playWhenReady: Boolean) = if (playWhenReady) this@Conductor.play() else this@Conductor.pause()
        override fun seekToNext() = step(1)
        override fun seekToNextMediaItem() = step(1)
        override fun seekToPrevious() = step(-1)
        override fun seekToPreviousMediaItem() = step(-1)
        override fun hasNextMediaItem() = true
        override fun hasPreviousMediaItem() = true
        override fun getDuration(): Long = if (synthNow()) C.TIME_UNSET else super.getDuration()
        override fun isCurrentMediaItemSeekable(): Boolean = !synthNow() && super.isCurrentMediaItemSeekable()
        override fun isCurrentMediaItemLive(): Boolean = false

        override fun getAvailableCommands(): Player.Commands {
            val b = super.getAvailableCommands().buildUpon()
                .addAll(Player.COMMAND_SEEK_TO_NEXT, Player.COMMAND_SEEK_TO_PREVIOUS,
                    Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM, Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM)
            if (synthNow()) b.remove(Player.COMMAND_SEEK_IN_CURRENT_MEDIA_ITEM)
            return b.build()
        }

        override fun isCommandAvailable(command: Int): Boolean = availableCommands.contains(command)
    }

    companion object {
        const val ART_SCHEME = "ondas-art"
        private const val POMODORO_WORK = 25 * 60.0
        private const val POMODORO_REST = 5 * 60.0

        @Volatile private var instance: Conductor? = null

        /** Solo para pruebas de interfaz en la JVM, donde no hay salida de audio. */
        @androidx.annotation.VisibleForTesting
        var withoutRenderers = false

        fun get(context: Context): Conductor = instance ?: synchronized(this) {
            instance ?: Conductor(context.applicationContext).also { instance = it }
        }
    }
}

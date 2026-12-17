package app.ondas.audio

import android.net.Uri
import androidx.media3.common.C
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.BaseDataSource
import androidx.media3.datasource.DataSource
import androidx.media3.datasource.DataSpec
import androidx.media3.datasource.TransferListener
import app.ondas.data.Catalog
import java.io.IOException
import java.nio.ByteBuffer
import java.nio.ByteOrder

// Las pistas generadas se sirven a ExoPlayer como un WAV "infinito" (casi 7 horas)
// que el sintetizador va produciendo a medida que el reproductor lo lee. Así todas
// las pistas usan el mismo reproductor, la misma sesión multimedia y la misma AM.

const val SYNTH_SCHEME = "ondas"
const val SYNTH_RATE = 44100
private const val HEADER = 44
// Múltiplo de 4 bytes que cabe en el campo de 32 bits del WAV (≈ 6 h 45 min).
private const val DATA_SIZE = 0xFFFFFEC0L

fun synthUri(trackId: String): Uri = Uri.parse("$SYNTH_SCHEME://synth/$trackId")

@UnstableApi
class SynthDataSource(private val catalog: Catalog) : BaseDataSource(false) {
    private var uri: Uri? = null
    private var synth: Synth? = null
    private var header: ByteArray? = null
    private var headerPos = 0
    private val pcm = ShortArray(FRAMES * 2)
    private val chunk = ByteArray(FRAMES * 4)
    private var chunkPos = 0
    private var chunkLen = 0
    private var opened = false

    override fun open(dataSpec: DataSpec): Long {
        transferInitializing(dataSpec)
        uri = dataSpec.uri
        val id = dataSpec.uri.lastPathSegment
        val track = catalog.track(id) ?: throw IOException("Pista desconocida: $id")
        val mode = catalog.mode(track.mode)
        val arr = catalog.arrangements.getValue(track.mode)
        val s = Synth(mode, track, arr, SYNTH_RATE)
        val pos = dataSpec.position
        chunkPos = 0
        chunkLen = 0
        if (pos < HEADER) {
            header = wavHeader()
            headerPos = pos.toInt()
        } else {
            header = null
            val audioBytes = pos - HEADER
            val frames = audioBytes / 4
            if (frames > 0) s.skipTo(frames.toDouble() / SYNTH_RATE)
            // Si la posición no cae en un límite de muestra, se descarta el resto.
            val skip = (audioBytes % 4).toInt()
            if (skip > 0) { fill(s); chunkPos = skip }
        }
        synth = s
        opened = true
        transferStarted(dataSpec)
        return if (dataSpec.length != C.LENGTH_UNSET.toLong()) dataSpec.length else C.LENGTH_UNSET.toLong()
    }

    override fun read(buffer: ByteArray, offset: Int, length: Int): Int {
        if (length == 0) return 0
        val s = synth ?: return C.RESULT_END_OF_INPUT
        var written = 0
        header?.let { h ->
            val n = minOf(length, h.size - headerPos)
            System.arraycopy(h, headerPos, buffer, offset, n)
            headerPos += n
            written += n
            if (headerPos >= h.size) header = null
        }
        while (written < length) {
            if (chunkPos >= chunkLen) fill(s)
            val n = minOf(length - written, chunkLen - chunkPos)
            System.arraycopy(chunk, chunkPos, buffer, offset + written, n)
            chunkPos += n
            written += n
        }
        bytesTransferred(written)
        return written
    }

    private fun fill(s: Synth) {
        s.render(pcm, FRAMES)
        var j = 0
        for (v in pcm) {
            val x = v.toInt()
            chunk[j++] = (x and 0xff).toByte()
            chunk[j++] = ((x shr 8) and 0xff).toByte()
        }
        chunkPos = 0
        chunkLen = chunk.size
    }

    override fun getUri(): Uri? = uri

    override fun close() {
        synth = null
        uri = null
        if (opened) {
            opened = false
            transferEnded()
        }
    }

    private fun wavHeader(): ByteArray {
        val b = ByteBuffer.allocate(HEADER).order(ByteOrder.LITTLE_ENDIAN)
        b.put("RIFF".toByteArray()); b.putInt((DATA_SIZE + 36).toInt())
        b.put("WAVE".toByteArray())
        b.put("fmt ".toByteArray()); b.putInt(16)
        b.putShort(1) // PCM
        b.putShort(2) // estéreo
        b.putInt(SYNTH_RATE)
        b.putInt(SYNTH_RATE * 4)
        b.putShort(4)
        b.putShort(16)
        b.put("data".toByteArray()); b.putInt(DATA_SIZE.toInt())
        return b.array()
    }

    companion object {
        private const val FRAMES = 2048
    }
}

/** Elige el origen según el esquema: ondas:// → sintetizador; el resto → red/archivos. */
@UnstableApi
class RoutingDataSource(private val upstream: DataSource, private val synth: DataSource) : DataSource {
    private var current: DataSource? = null

    override fun addTransferListener(transferListener: TransferListener) {
        upstream.addTransferListener(transferListener)
        synth.addTransferListener(transferListener)
    }

    override fun open(dataSpec: DataSpec): Long {
        val ds = if (dataSpec.uri.scheme == SYNTH_SCHEME) synth else upstream
        current = ds
        return ds.open(dataSpec)
    }

    override fun read(buffer: ByteArray, offset: Int, length: Int): Int =
        current?.read(buffer, offset, length) ?: C.RESULT_END_OF_INPUT

    override fun getUri(): Uri? = current?.uri

    override fun getResponseHeaders(): Map<String, List<String>> = current?.responseHeaders ?: emptyMap()

    override fun close() {
        try { current?.close() } finally { current = null }
    }

    class Factory(private val upstream: DataSource.Factory, private val catalog: Catalog) : DataSource.Factory {
        override fun createDataSource(): DataSource = RoutingDataSource(upstream.createDataSource(), SynthDataSource(catalog))
    }
}

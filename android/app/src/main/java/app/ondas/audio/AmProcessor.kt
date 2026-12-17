package app.ondas.audio

import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor.AudioFormat
import androidx.media3.common.audio.BaseAudioProcessor
import androidx.media3.common.util.UnstableApi
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sqrt

/** Parámetros compartidos entre la lógica de la app y el hilo de audio. */
object AudioHub {
    /** Frecuencia de la modulación de amplitud (Hz). */
    @Volatile var amRate = 14.0
    /** Profundidad de la modulación (0–1). */
    @Volatile var depth = 0.32
    /** Paso bajo para las grabaciones (≥ 19 kHz = sin filtro). */
    @Volatile var cutoff = 20000.0
    /** Fundido de entrada/salida. */
    @Volatile var fadeTarget = 1.0
    @Volatile var fadeSeconds = 1.0
    @Volatile var fadeReset = false
    /** Espectro para el visualizador: 16 bandas 0–1. */
    val bands = FloatArray(16)
    @Volatile var lastAnalysis = 0L

    fun fadeIn(secs: Double) { fadeReset = true; fadeSeconds = secs; fadeTarget = 1.0 }
    fun fadeOut(secs: Double) { fadeSeconds = secs; fadeTarget = 0.0 }
}

/**
 * Modulación de amplitud en tiempo real para todo lo que suena (pistas generadas
 * y grabaciones), más un paso bajo suave para las grabaciones según el modo,
 * el fundido y el análisis del espectro para el visualizador.
 */
@UnstableApi
class AmProcessor : BaseAudioProcessor() {
    private var sr = 44100
    private var channels = 2
    private var phase = 0.0
    private var rate = AudioHub.amRate
    private var depth = AudioHub.depth
    private var cutoff = 20000.0
    private var fade = 1.0
    private val lp = Array(8) { OnePoleLp() }

    // Análisis
    private val fftN = 1024
    private val ring = FloatArray(fftN)
    private var ringPos = 0
    private val re = DoubleArray(fftN)
    private val im = DoubleArray(fftN)
    private val smooth = DoubleArray(fftN / 2)
    private val window = DoubleArray(fftN) { 0.5 - 0.5 * cos(2 * PI * it / fftN) }

    override fun onConfigure(inputAudioFormat: AudioFormat): AudioFormat {
        if (inputAudioFormat.encoding != C.ENCODING_PCM_16BIT) return AudioFormat.NOT_SET
        sr = inputAudioFormat.sampleRate
        channels = inputAudioFormat.channelCount
        return inputAudioFormat
    }

    override fun queueInput(inputBuffer: ByteBuffer) {
        val remaining = inputBuffer.remaining()
        if (remaining == 0) return
        val out = replaceOutputBuffer(remaining).order(ByteOrder.nativeOrder())
        val input = inputBuffer.order(ByteOrder.nativeOrder())
        val frames = remaining / (2 * channels)

        if (AudioHub.fadeReset) { AudioHub.fadeReset = false; fade = 0.0 }
        val fadeTarget = AudioHub.fadeTarget
        val fadeStep = 1.0 / max(1.0, AudioHub.fadeSeconds * sr)
        val smoothA = 1 - exp(-1.0 / (0.6 * sr))
        val rateT = AudioHub.amRate
        val depthT = AudioHub.depth
        val cutT = AudioHub.cutoff

        for (f in 0 until frames) {
            if (f % 64 == 0) {
                cutoff += (cutT - cutoff) * min(1.0, smoothA * 64)
                if (cutoff < 19000) {
                    val a = 1 - exp(-2 * PI * cutoff / sr)
                    for (c in 0 until channels) lp[c].a = a.toFloat()
                }
            }
            rate += (rateT - rate) * smoothA
            depth += (depthT - depth) * smoothA
            fade = if (fade < fadeTarget) min(fadeTarget, fade + fadeStep) else max(fadeTarget, fade - fadeStep)
            phase += rate / sr
            if (phase >= 1) phase -= 1
            val am = (1 - depth / 2) + depth / 2 * SineTable.at(phase)
            val gain = (am * fade).toFloat()
            var mono = 0f
            for (c in 0 until channels) {
                var x = input.short.toFloat()
                if (cutoff < 19000) x = lp[c].process(x)
                val y = (x * gain).toInt().coerceIn(-32768, 32767)
                out.putShort(y.toShort())
                mono += y
            }
            ring[ringPos++] = mono / channels / 32768f
            if (ringPos == fftN) { ringPos = 0; analyse() }
        }
        inputBuffer.position(inputBuffer.limit())
        out.flip()
    }

    override fun onFlush() {
        for (l in lp) l.reset()
        ringPos = 0
    }

    // Espectro con FFT (ventana de Hann), como un AnalyserNode con suavizado 0.85.
    private fun analyse() {
        for (i in 0 until fftN) { re[i] = ring[i] * window[i]; im[i] = 0.0 }
        fft(re, im)
        for (k in 0 until fftN / 2) {
            val mag = sqrt(re[k] * re[k] + im[k] * im[k]) / fftN
            smooth[k] = 0.85 * smooth[k] + 0.15 * mag
        }
        for (b in 0 until 16) {
            val lo = (2 * 160.0.pow(b / 16.0)).toInt()
            val hi = max(lo + 1, (2 * 160.0.pow((b + 1) / 16.0)).toInt())
            var sum = 0.0
            for (j in lo until hi) {
                val db = 20 * log10(max(1e-9, smooth[j]))
                sum += ((db + 100) / 70).coerceIn(0.0, 1.0)
            }
            AudioHub.bands[b] = min(1.0, sum / (hi - lo) * (1 + b * 0.12)).toFloat()
        }
        AudioHub.lastAnalysis = System.currentTimeMillis()
    }

    private fun fft(re: DoubleArray, im: DoubleArray) {
        val n = re.size
        var j = 0
        for (i in 1 until n) {
            var bit = n shr 1
            while (j and bit != 0) { j = j xor bit; bit = bit shr 1 }
            j = j xor bit
            if (i < j) {
                var t = re[i]; re[i] = re[j]; re[j] = t
                t = im[i]; im[i] = im[j]; im[j] = t
            }
        }
        var len = 2
        while (len <= n) {
            val ang = -2 * PI / len
            val wr = cos(ang)
            val wi = kotlin.math.sin(ang)
            var i = 0
            while (i < n) {
                var cr = 1.0
                var ci = 0.0
                for (k in 0 until len / 2) {
                    val ar = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci
                    val ai = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr
                    re[i + k + len / 2] = re[i + k] - ar
                    im[i + k + len / 2] = im[i + k] - ai
                    re[i + k] += ar
                    im[i + k] += ai
                    val ncr = cr * wr - ci * wi
                    ci = cr * wi + ci * wr
                    cr = ncr
                }
                i += len
            }
            len = len shl 1
        }
    }

    /** Paso bajo de 2 polos (dos de un polo en serie): suave y estable al moverse. */
    private class OnePoleLp {
        var a = 1f
        private var s1 = 0f
        private var s2 = 0f
        fun process(x: Float): Float {
            s1 += a * (x - s1)
            s2 += a * (s1 - s2)
            return s2
        }
        fun reset() { s1 = 0f; s2 = 0f }
    }
}

package app.ondas.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlin.math.pow

/** Tres campanas suaves al terminar un bloque o la sesión (independiente del reproductor). */
object Chime {
    private const val SR = 44100

    fun play(volume: Float) {
        Thread {
            val secs = 6.0
            val n = (secs * SR).toInt()
            val buf = FloatArray(n)
            bell(buf, 76, 0.05, 0.12 * 1.4, 4.0)
            bell(buf, 83, 0.40, 0.10 * 1.4, 4.0)
            bell(buf, 88, 0.75, 0.08 * 1.4, 5.0)
            val pcm = ShortArray(n) { (softClip(buf[it] * 1.8f) * 32767 * volume).toInt().toShort() }
            val track = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setSampleRate(SR)
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build()
                )
                .setTransferMode(AudioTrack.MODE_STATIC)
                .setBufferSizeInBytes(n * 2)
                .build()
            try {
                track.write(pcm, 0, n)
                track.play()
                Thread.sleep((secs * 1000).toLong() + 200)
            } catch (_: Exception) {
            } finally {
                track.release()
            }
        }.apply { isDaemon = true }.start()
    }

    private fun bell(buf: FloatArray, midi: Int, start: Double, level: Double, decay: Double) {
        val f = mtof(midi.toDouble())
        val partials = arrayOf(1.0 to 1.0, 2.76 to 0.25, 5.4 to 0.06)
        val s0 = (start * SR).toInt()
        val len = minOf(buf.size - s0, (decay * SR).toInt())
        val factor = (0.0005 / level).pow(1.0 / ((decay - 0.02) * SR))
        var env = level
        for (i in 0 until len) {
            val t = i.toDouble() / SR
            val e = if (t < 0.02) level * t / 0.02 else { env *= factor; env }
            var s = 0.0
            for ((r, a) in partials) s += SineTable.at(f * r * t) * a
            buf[s0 + i] += (s * e).toFloat()
        }
    }
}

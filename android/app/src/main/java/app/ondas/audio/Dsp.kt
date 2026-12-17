package app.ondas.audio

import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

// Piezas básicas de DSP para el sintetizador (sin dependencias de Android,
// para poder probarlas en la JVM).

const val TWO_PI = 2 * PI

fun mtof(m: Double): Double = 440.0 * 2.0.pow((m - 69) / 12)

/** Generador pseudoaleatorio con semilla (mismo algoritmo que la web). */
class Mulberry32(seed: Int) {
    private var a = seed
    fun next(): Double {
        a += 0x6d2b79f5
        var t = a
        t = (t xor (t ushr 15)) * (t or 1)
        t = t xor (t + (t xor (t ushr 7)) * (t or 61))
        return ((t xor (t ushr 14)).toLong() and 0xffffffffL) / 4294967296.0
    }
}

/** Ruido rápido (xorshift) para fuentes de ruido continuas. */
class FastNoise(seed: Int) {
    private var s = if (seed == 0) 0x1234567 else seed
    fun white(): Float {
        s = s xor (s shl 13); s = s xor (s ushr 17); s = s xor (s shl 5)
        return (s.toFloat() / Int.MAX_VALUE.toFloat())
    }
}

enum class NoiseColor { WHITE, PINK, BROWN }

class NoiseGen(private val color: NoiseColor, seed: Int) {
    private val rnd = FastNoise(seed)
    private var b0 = 0f; private var b1 = 0f; private var b2 = 0f; private var b3 = 0f
    private var b4 = 0f; private var b5 = 0f; private var b6 = 0f
    private var last = 0f
    fun next(): Float {
        val w = rnd.white()
        return when (color) {
            NoiseColor.WHITE -> w
            NoiseColor.PINK -> {
                b0 = 0.99886f * b0 + w * 0.0555179f
                b1 = 0.99332f * b1 + w * 0.0750759f
                b2 = 0.969f * b2 + w * 0.153852f
                b3 = 0.8665f * b3 + w * 0.3104856f
                b4 = 0.55f * b4 + w * 0.5329522f
                b5 = -0.7616f * b5 - w * 0.016898f
                val v = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362f) * 0.11f
                b6 = w * 0.115926f
                v
            }
            NoiseColor.BROWN -> {
                last = (last + 0.02f * w) / 1.02f
                last * 3.5f
            }
        }
    }
}

/** Tabla de seno para osciladores baratos. */
object SineTable {
    private const val SIZE = 4096
    private val table = FloatArray(SIZE + 1) { sin(TWO_PI * it / SIZE).toFloat() }
    /** phase en ciclos (0..1). */
    fun at(phase: Double): Float {
        val p = (phase - kotlin.math.floor(phase)) * SIZE
        val i = p.toInt()
        val f = (p - i).toFloat()
        return table[i] + (table[i + 1] - table[i]) * f
    }
}

enum class Wave { SINE, TRIANGLE, SAW }

/** Oscilador con fase en ciclos; diente de sierra con PolyBLEP. */
class Osc(private val wave: Wave, var freq: Double, private val sr: Int) {
    private var phase = 0.0
    fun next(): Float {
        val dt = freq / sr
        val p = phase
        phase += dt
        if (phase >= 1) phase -= 1
        return when (wave) {
            Wave.SINE -> SineTable.at(p)
            Wave.TRIANGLE -> (if (p < 0.5) 4 * p - 1 else 3 - 4 * p).toFloat()
            Wave.SAW -> {
                var v = 2 * p - 1
                v -= polyBlep(p, dt)
                v.toFloat()
            }
        }
    }

    private fun polyBlep(t: Double, dt: Double): Double = when {
        t < dt -> { val x = t / dt; x + x - x * x - 1 }
        t > 1 - dt -> { val x = (t - 1) / dt; x * x + x + x + 1 }
        else -> 0.0
    }
}

enum class FilterType { LOWPASS, HIGHPASS, BANDPASS }

/** Biquad con las fórmulas de la Web Audio API (Q en dB para paso bajo/alto). */
class Biquad(private val type: FilterType, freq: Double, q: Double, private val sr: Int) {
    private var b0 = 0.0; private var b1 = 0.0; private var b2 = 0.0; private var a1 = 0.0; private var a2 = 0.0
    private var x1 = 0.0; private var x2 = 0.0; private var y1 = 0.0; private var y2 = 0.0
    var freq = freq; private set
    var q = q; private set

    init { compute() }

    fun set(freq: Double, q: Double = this.q) {
        if (freq == this.freq && q == this.q) return
        this.freq = freq
        this.q = q
        compute()
    }

    private fun compute() {
        val f = min(max(freq, 10.0), sr * 0.49)
        val w0 = TWO_PI * f / sr
        val cw = cos(w0)
        val sw = sin(w0)
        val a0: Double
        when (type) {
            FilterType.LOWPASS -> {
                val alpha = sw / (2 * 10.0.pow(q / 20))
                b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2
                a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha
            }
            FilterType.HIGHPASS -> {
                val alpha = sw / (2 * 10.0.pow(q / 20))
                b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2
                a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha
            }
            FilterType.BANDPASS -> {
                val alpha = sw / (2 * max(q, 0.0001))
                b0 = alpha; b1 = 0.0; b2 = -alpha
                a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha
            }
        }
        b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0
    }

    fun process(x: Float): Float {
        val y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2 = x1; x1 = x.toDouble(); y2 = y1; y1 = y
        return y.toFloat()
    }
}

/** Valor con rampa lineal, como AudioParam.linearRampToValueAtTime. */
class Ramp(var value: Double) {
    private var target = value
    private var step = 0.0
    private var remaining = 0L

    fun to(v: Double, secs: Double, sr: Int) {
        val n = max(1L, (secs * sr).toLong())
        target = v
        step = (v - value) / n
        remaining = n
    }

    fun set(v: Double) { value = v; target = v; remaining = 0 }

    val moving: Boolean get() = remaining > 0

    fun next(): Double {
        if (remaining > 0) {
            value += step
            if (--remaining == 0L) value = target
        }
        return value
    }

    /** Avanza n muestras de golpe. */
    fun advance(n: Int): Double {
        if (remaining > 0) {
            if (n >= remaining) { value = target; remaining = 0 } else { value += step * n; remaining -= n }
        }
        return value
    }
}

/** Reverberación tipo Freeverb (8 filtros peine + 4 pasa-todo por canal). */
class Freeverb(sr: Int, room: Double = 0.86, damp: Double = 0.35) {
    private class Comb(size: Int, val feedback: Float, val damp: Float) {
        private val buf = FloatArray(size)
        private var idx = 0
        private var store = 0f
        fun process(x: Float): Float {
            val out = buf[idx]
            store = out * (1 - damp) + store * damp
            buf[idx] = x + store * feedback
            if (++idx >= buf.size) idx = 0
            return out
        }
    }

    private class AllPass(size: Int) {
        private val buf = FloatArray(size)
        private var idx = 0
        fun process(x: Float): Float {
            val b = buf[idx]
            buf[idx] = x + b * 0.5f
            if (++idx >= buf.size) idx = 0
            return b - x
        }
    }

    private val scale = sr / 44100.0
    private val combTuning = intArrayOf(1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617)
    private val apTuning = intArrayOf(556, 441, 341, 225)
    private val fb = (room * 0.28 + 0.7).toFloat()
    private val dp = (damp * 0.4).toFloat()
    private val combL = combTuning.map { Comb((it * scale).toInt(), fb, dp) }
    private val combR = combTuning.map { Comb(((it + 23) * scale).toInt(), fb, dp) }
    private val apL = apTuning.map { AllPass((it * scale).toInt()) }
    private val apR = apTuning.map { AllPass(((it + 23) * scale).toInt()) }

    var outL = 0f; private set
    var outR = 0f; private set

    fun process(inL: Float, inR: Float) {
        val input = (inL + inR) * 0.015f
        var l = 0f
        var r = 0f
        for (c in combL) l += c.process(input)
        for (c in combR) r += c.process(input)
        for (a in apL) l = a.process(l)
        for (a in apR) r = a.process(r)
        outL = l * 3f
        outR = r * 3f
    }
}

/** Compresor sencillo (umbral -18 dB, ratio 3) con ganancia de compensación. */
class Compressor(private val sr: Int, thresholdDb: Double = -18.0, private val ratio: Double = 3.0, private val makeup: Float = 1.9f) {
    private val threshold = 10.0.pow(thresholdDb / 20).toFloat()
    private val attack = (1 - kotlin.math.exp(-1.0 / (0.003 * sr))).toFloat()
    private val release = (1 - kotlin.math.exp(-1.0 / (0.25 * sr))).toFloat()
    private var env = 0f
    var gain = 1f; private set

    /** Calcula la ganancia para la muestra (estéreo enlazado). */
    fun gainFor(l: Float, r: Float): Float {
        val x = max(kotlin.math.abs(l), kotlin.math.abs(r))
        env += (x - env) * (if (x > env) attack else release)
        gain = if (env > threshold) {
            val over = env / threshold
            (over.toDouble().pow(1 / ratio - 1)).toFloat()
        } else 1f
        return gain * makeup
    }
}

/** Panoramización de potencia constante (StereoPannerNode con entrada mono). */
fun panGains(pan: Double): Pair<Float, Float> {
    val x = (pan + 1) / 2 * (PI / 2)
    return Pair(cos(x).toFloat(), sin(x).toFloat())
}

/** Saturación suave: lineal hasta 0.8 y luego se acerca a 1 sin recortar. */
fun softClip(x: Float): Float {
    val a = kotlin.math.abs(x)
    if (a <= 0.8f) return x
    val y = 0.8f + 0.2f * kotlin.math.tanh(((a - 0.8f) / 0.2f).toDouble()).toFloat()
    return if (x < 0) -y else y
}

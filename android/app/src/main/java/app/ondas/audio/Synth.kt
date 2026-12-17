package app.ondas.audio

import app.ondas.data.Arrangement
import app.ondas.data.Mode
import app.ondas.data.Track
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToLong

// Sintetizador generativo de Ondas (port del motor de la web a DSP por muestras).
// Genera audio estéreo de 16 bits de forma determinista a partir de la semilla
// de la pista: acordes, motivo melódico que muta, secciones con "energía"...
// La modulación de amplitud (AM) no se aplica aquí sino en AmProcessor, para
// que valga igual para las grabaciones.

const val STEPS_PER_CHORD = 16
const val CHORDS_PER_CYCLE = 4
const val STEPS_PER_CYCLE = STEPS_PER_CHORD * CHORDS_PER_CYCLE
private const val BLOCK = 256

private val LEVELS = mapOf("ambient" to 1.3, "piano" to 2.2, "electronic" to 2.4, "rain" to 2.4, "brown" to 2.0)

/** Dónde está una pista generada en su estructura en un instante dado. */
data class SectionPos(
    val index: Int,
    val cycle: Int,
    val loop: Int,
    val cycleFraction: Double,
    val label: String,
    val energy: Double,
    val cycleSeconds: Double,
)

class Timeline(mode: Mode, track: Track, private val arr: Arrangement) {
    val stepDur = 60.0 / (mode.bpm * track.tempo) / 2
    val cycleSeconds = STEPS_PER_CYCLE * stepDur

    fun at(seconds: Double): SectionPos {
        val t = max(0.0, seconds - 0.1) / cycleSeconds
        var c = floor(t).toLong()
        val frac = t - floor(t)
        var idx = 0
        var loop = 0
        while (c >= arr.sections[idx].cycles) {
            c -= arr.sections[idx].cycles
            idx++
            if (idx >= arr.sections.size) { idx = arr.loopTo; loop++ }
        }
        val s = arr.sections[idx]
        return SectionPos(idx, c.toInt(), loop, frac, s.label, s.energy, cycleSeconds)
    }
}

class Synth(
    private val mode: Mode,
    private val track: Track,
    private val arr: Arrangement,
    private val sr: Int = 44100,
) {
    private var rnd = Mulberry32(track.seed)
    private val genre = track.genre
    private val bpm = mode.bpm * track.tempo
    private val stepDur = 60.0 / bpm / 2

    // Estado musical
    private var sectionIndex = 0
    private var sectionCycle = 0
    private var sectionLoop = 0
    private var energy = 0.3
    private var chords: List<IntArray> = mode.progressions[0]
    private val motif = Motif()
    private var step = 0L
    private var nextTime = 0.1
    private var frame = 0L
    private var silent = false

    // Mezcla
    private val voices = ArrayList<Voice>()
    private val noises = ArrayList<NoiseLoop>()
    private val layerLevel = LEVELS[genre] ?: 1.0
    private val layerGain = Ramp(0.0)
    private val fader = Ramp(0.0)
    private val revSend = Ramp(0.35)
    private val tone = Ramp(mode.cutoff)
    private val toneL = Biquad(FilterType.LOWPASS, mode.cutoff, 0.5, sr)
    private val toneR = Biquad(FilterType.LOWPASS, mode.cutoff, 0.5, sr)
    private val warm = Ramp(2500.0)
    private val warmL = Biquad(FilterType.LOWPASS, 2500.0, 0.7, sr)
    private val warmR = Biquad(FilterType.LOWPASS, 2500.0, 0.7, sr)
    private val reverb = Freeverb(sr)
    private val comp = Compressor(sr)
    private val bufL = FloatArray(BLOCK)
    private val bufR = FloatArray(BLOCK)

    // Capas de ruido continuas que reaccionan a la energía
    private var rainLoop: NoiseLoop? = null
    private var brownLoop: NoiseLoop? = null
    private var airLoop: NoiseLoop? = null

    init {
        setupNoises()
        enterSection(0.0, immediate = true)
        layerGain.to(layerLevel, 2.0, sr)
        fader.to(1.0, 3.0, sr)
        // El pad arranca de inmediato en lugar de esperar al próximo acorde.
        layerChord(0.05, chords[0], STEPS_PER_CHORD * stepDur)
    }

    // ---------- API ----------

    /** Salta (sin sonar) hasta el segundo indicado, para reanudar tras un seek. */
    fun skipTo(seconds: Double) {
        silent = true
        while (nextTime < seconds) processStep()
        silent = false
        voices.clear()
        frame = (seconds * sr).roundToLong()
        layerSetEnergy(energy, immediate = true)
        tone.set(toneTarget()); revSend.set(0.45 - 0.17 * energy)
        fader.set(0.0); fader.to(1.0, 1.5, sr)
        layerGain.set(0.0); layerGain.to(layerLevel, 1.0, sr)
        val i = (step % STEPS_PER_CHORD).toInt()
        val chord = chords[((step / STEPS_PER_CHORD) % chords.size).toInt()]
        layerChord(seconds + 0.02, chord, (STEPS_PER_CHORD - i) * stepDur)
    }

    /** Rellena [out] con [frames] muestras estéreo intercaladas. */
    fun render(out: ShortArray, frames: Int) {
        var done = 0
        while (done < frames) {
            val n = min(BLOCK, frames - done)
            renderBlock(n)
            for (k in 0 until n) {
                out[(done + k) * 2] = (bufL[k] * 32767f).toInt().toShort()
                out[(done + k) * 2 + 1] = (bufR[k] * 32767f).toInt().toShort()
            }
            done += n
        }
    }

    // ---------- Mezcla por bloques ----------

    private fun renderBlock(n: Int) {
        val blockEnd = (frame + n).toDouble() / sr
        while (nextTime < blockEnd) processStep()

        java.util.Arrays.fill(bufL, 0, n, 0f)
        java.util.Arrays.fill(bufR, 0, n, 0f)
        var v = voices.size - 1
        while (v >= 0) {
            val voice = voices[v]
            val from = voice.start - frame
            if (from < n) {
                val alive = voice.render(bufL, bufR, max(0L, from).toInt(), n)
                if (!alive) voices.removeAt(v)
            }
            v--
        }
        for (loop in noises) loop.render(bufL, bufR, n)

        val electronic = genre == "electronic"
        for (k in 0 until n) {
            if (k % 32 == 0) {
                toneL.set(tone.value); toneR.set(tone.value)
                if (electronic) { warmL.set(warm.value); warmR.set(warm.value) }
            }
            tone.next(); warm.next()
            val g = layerGain.next().toFloat()
            var l = bufL[k] * g
            var r = bufR[k] * g
            if (electronic) { l = warmL.process(l); r = warmR.process(r) }
            val send = revSend.next().toFloat()
            reverb.process(l * send, r * send)
            l += reverb.outL
            r += reverb.outR
            l = toneL.process(l)
            r = toneR.process(r)
            val f = fader.next().toFloat()
            l *= f; r *= f
            val cg = comp.gainFor(l, r)
            bufL[k] = softClip(l * cg)
            bufR[k] = softClip(r * cg)
        }
        frame += n
    }

    // ---------- Secuenciador ----------

    private fun processStep() {
        val time = nextTime
        if (step > 0 && step % STEPS_PER_CYCLE == 0L) advanceCycle(time)
        val i = (step % STEPS_PER_CHORD).toInt()
        val chord = chords[((step / STEPS_PER_CHORD) % chords.size).toInt()]
        if (i == 0 && step > 0) layerChord(time, chord, STEPS_PER_CHORD * stepDur)
        maybeSwell(time)
        layerStep(time, i, chord)
        nextTime += stepDur
        step++
    }

    private fun advanceCycle(time: Double) {
        sectionCycle++
        if (sectionCycle >= arr.sections[sectionIndex].cycles) {
            sectionCycle = 0
            sectionIndex++
            if (sectionIndex >= arr.sections.size) {
                sectionIndex = arr.loopTo
                sectionLoop++
            }
            enterSection(time, immediate = false)
        } else {
            motif.mutate(0.2)
        }
    }

    private fun enterSection(time: Double, immediate: Boolean) {
        val s = arr.sections[sectionIndex]
        energy = s.energy
        val progs = mode.progressions
        val progIdx = (track.prog + s.prog + sectionLoop) % progs.size
        chords = progs[progIdx].map { c -> IntArray(c.size) { c[it] + track.transpose } }
        motif.regenerate(mode.noteProb * track.density * (0.35 + 0.9 * energy))
        if (silent) return
        val secs = if (immediate) 0.5 else 8.0
        tone.to(toneTarget(), secs, sr)
        revSend.to(0.45 - 0.17 * energy, secs, sr)
        layerSetEnergy(energy, immediate)
    }

    private fun toneTarget() = mode.cutoff * track.bright * (0.6 + 0.55 * energy)

    /** Un "swell" de ruido anuncia las secciones con más energía (sube hasta el cambio). */
    private fun maybeSwell(time: Double) {
        if (mode.key == "sleep" || genre == "brown") return
        val swellSteps = min(STEPS_PER_CHORD, ceil(6.0 / stepDur).toInt())
        val stepInCycle = (step % STEPS_PER_CYCLE).toInt()
        val left = (arr.sections[sectionIndex].cycles - sectionCycle) * STEPS_PER_CYCLE - stepInCycle
        if (left != swellSteps) return
        var next = sectionIndex + 1
        if (next >= arr.sections.size) next = arr.loopTo
        if (arr.sections[next].energy > energy + 0.15) {
            add(SwellVoice(at(time), swellSteps * stepDur, 0.04, rnd.next()))
        }
    }

    // ---------- Capas por sonido ----------

    private fun setupNoises() {
        val seed = track.seed * 7919
        when (genre) {
            "ambient" -> noises += NoiseLoop(NoiseColor.PINK, seed, 0.025,
                listOf(FilterType.LOWPASS to 1200.0, FilterType.HIGHPASS to 120.0), sr)
            "rain" -> {
                rainLoop = NoiseLoop(NoiseColor.PINK, seed, 0.14,
                    listOf(FilterType.HIGHPASS to 400.0, FilterType.LOWPASS to 5000.0), sr).also { noises += it }
                noises += NoiseLoop(NoiseColor.BROWN, seed + 1, 0.07, listOf(FilterType.LOWPASS to 500.0), sr)
            }
            "brown" -> {
                brownLoop = NoiseLoop(NoiseColor.BROWN, seed, 0.35, listOf(FilterType.LOWPASS to 700.0), sr).also { noises += it }
                airLoop = NoiseLoop(NoiseColor.PINK, seed + 1, 0.03, listOf(FilterType.LOWPASS to 2500.0), sr).also { noises += it }
            }
        }
    }

    private fun layerSetEnergy(e: Double, immediate: Boolean) {
        val r = { ramp: Ramp, v: Double, secs: Double -> if (immediate) ramp.set(v) else ramp.to(v, secs, sr) }
        when (genre) {
            "electronic" -> r(warm, 1400 + 3200 * e, 6.0)
            "rain" -> rainLoop?.let { r(it.gain, 0.1 + 0.1 * e, 10.0) }
            "brown" -> {
                brownLoop?.let { r(it.freq, 420 + 520 * e, 12.0) }
                airLoop?.let { r(it.gain, 0.015 + 0.035 * e, 12.0) }
            }
        }
    }

    private fun layerChord(t: Double, chord: IntArray, dur: Double) {
        val e = energy
        when (genre) {
            "ambient" -> {
                pad(chord.toList(), t, dur, 0.03 + 0.025 * e, Wave.TRIANGLE)
                if (e > 0.5) add(SubVoice(at(t), chord[0] - 12, dur, 0.06 * e))
            }
            "piano" -> {
                pad(chord.take(3), t, dur, 0.012 + 0.016 * e, Wave.SINE)
                pluck(chord[0] - 12, t, 0.09, 4.0)
            }
            "electronic" -> pad(chord.drop(1), t, dur, 0.018 + 0.016 * e, Wave.SAW)
            "rain" -> pad(chord.take(3), t, dur, 0.012 + 0.02 * e, Wave.SINE)
        }
    }

    private fun layerStep(t: Double, i: Int, chord: IntArray) {
        val e = energy
        when (genre) {
            "ambient" -> {
                val n = motif.note(i, chord, 12)
                if (n != null && rnd.next() < 0.35 + 0.5 * e) bell(n, t, 0.04, 5.0)
                if (e > 0.6 && i % 2 == 0 && rnd.next() < 0.75) pluck(arpNote(chord, i, 24), t, 0.022, 1.4)
            }
            "piano" -> {
                if (e > 0.5 && i % 2 == 0 && i > 0) pluck(arpNote(chord, i, 0), t, 0.035 + 0.02 * e, 2.2)
                else if (e > 0.3 && i == 8) pluck(chord[1] - 12, t, 0.06, 3.0)
                val n = motif.note(i, chord)
                if (n != null) pluck(n, t, 0.085, 2.8)
            }
            "electronic" -> {
                val sd = stepDur
                if (e > 0.3 && (e > 0.65 || i % 4 == 0)) add(BassVoice(at(t), chord[0] - 12, sd * (if (e > 0.65) 0.95 else 1.9), 0.07))
                if (e > 0.5 && i % 2 == 1) burst(t, 0.018 + 0.012 * e, 0.03, 7500.0, 0.8, FilterType.HIGHPASS)
                if (e > 0.78 && i % 8 == 6) burst(t, 0.02, 0.18, 6000.0, 0.8, FilterType.HIGHPASS)
                if (e > 0.62 && bpm >= 60 && i % 4 == 0) add(KickVoice(at(t), if (bpm >= 80) 0.17 else 0.1))
                val n = motif.note(i, chord, 12)
                if (n != null && i % 2 == 0) pluck(n, t, 0.045, 1.2)
            }
            "rain" -> {
                val drops = floor(rnd.next() * (1.5 + 3 * e)).toInt()
                repeat(drops) {
                    burst(t + rnd.next() * stepDur, 0.05 + rnd.next() * 0.06, 0.02 + rnd.next() * 0.03,
                        1500 + rnd.next() * 4500, 6.0, FilterType.BANDPASS)
                }
                val n = if (e > 0.35) motif.note(i, chord) else null
                if (n != null && rnd.next() < 0.5) pluck(n, t, 0.04, 3.2)
            }
        }
    }

    private fun arpNote(chord: IntArray, i: Int, base: Int): Int {
        val tones = intArrayOf(chord[0], chord[1], chord[2], chord[3], chord[1] + 12)
        val order = intArrayOf(0, 1, 2, 3, 4, 3, 2, 1)
        return tones[order[(i / 2) % order.size]] + base
    }

    // ---------- Instrumentos ----------

    private fun at(t: Double) = (t * sr).roundToLong()

    private fun add(v: Voice) { if (!silent) voices += v }

    private fun pad(notes: List<Int>, t: Double, dur: Double, level: Double, wave: Wave) {
        val detunes = DoubleArray(notes.size * 2) { (if (it % 2 == 0) -6.0 else 6.0) + (rnd.next() * 4 - 2) }
        add(PadVoice(at(t), notes, detunes, dur, level, wave))
    }

    private fun pluck(midi: Int, t: Double, level: Double, decay: Double) {
        val pan = rnd.next() * 0.8 - 0.4
        add(PartialVoice(at(t), mtof(midi.toDouble()), PLUCK_PARTIALS, level, 0.008, decay, 0.0008, pan))
    }

    private fun bell(midi: Int, t: Double, level: Double, decay: Double) {
        val pan = rnd.next() * 1.2 - 0.6
        add(PartialVoice(at(t), mtof(midi.toDouble()), BELL_PARTIALS, level, 0.02, decay, 0.0005, pan))
    }

    private fun burst(t: Double, level: Double, dur: Double, freq: Double, q: Double, type: FilterType) {
        val seed = (rnd.next() * Int.MAX_VALUE).toInt()
        add(BurstVoice(at(t), level, dur, freq, q, type, seed))
    }

    // ---------- Voces ----------

    abstract inner class Voice(val start: Long) {
        protected var age = 0L
        /** Suma la voz en [from, n). Devuelve false cuando ha terminado. */
        abstract fun render(l: FloatArray, r: FloatArray, from: Int, n: Int): Boolean
        protected val tSec: Double get() = age.toDouble() / sr
    }

    inner class PadVoice(start: Long, notes: List<Int>, detunes: DoubleArray, private val dur: Double, private val level: Double, wave: Wave) : Voice(start) {
        private val oscs = notes.flatMapIndexed { ni, n ->
            listOf(0, 1).map { k -> Osc(wave, mtof(n.toDouble()) * 2.0.pow(detunes[ni * 2 + k] / 1200), sr) }
        }.toTypedArray()
        private val attack = min(2.5, dur * 0.35)
        private val end = dur + 3.0

        override fun render(l: FloatArray, r: FloatArray, from: Int, n: Int): Boolean {
            for (k in from until n) {
                val t = tSec
                if (t >= end) return false
                val env = when {
                    t < attack -> level * t / attack
                    t < dur -> level
                    else -> level * (1 - (t - dur) / 3.0)
                }.toFloat()
                var s = 0f
                for (o in oscs) s += o.next()
                s *= env
                l[k] += s; r[k] += s
                age++
            }
            return true
        }
    }

    /** Suma de parciales senoidales con ataque lineal y caída exponencial (pluck y campana). */
    inner class PartialVoice(
        start: Long, f: Double, partials: Array<DoubleArray>, private val level: Double,
        private val attack: Double, private val decay: Double, floor: Double, pan: Double,
    ) : Voice(start) {
        private val freqs = partials.filter { f * it[0] < sr * 0.45 }.map { f * it[0] / sr }.toDoubleArray()
        private val amps = partials.filter { f * it[0] < sr * 0.45 }.map { it[1].toFloat() }.toFloatArray()
        private val phases = DoubleArray(freqs.size)
        private val gl: Float
        private val gr: Float
        private val decayFactor = (floor / level).pow(1.0 / ((decay - attack) * sr))
        private var env = level

        init { val (a, b) = panGains(pan); gl = a; gr = b }

        override fun render(l: FloatArray, r: FloatArray, from: Int, n: Int): Boolean {
            for (k in from until n) {
                val t = tSec
                if (t >= decay + 0.05) return false
                val e = if (t < attack) level * t / attack else { env *= decayFactor; env }
                var s = 0f
                for (p in freqs.indices) {
                    s += SineTable.at(phases[p]) * amps[p]
                    phases[p] += freqs[p]
                }
                s *= e.toFloat()
                l[k] += s * gl; r[k] += s * gr
                age++
            }
            return true
        }
    }

    inner class BurstVoice(start: Long, private val level: Double, private val dur: Double, freq: Double, q: Double, type: FilterType, seed: Int) : Voice(start) {
        private val noise = FastNoise(seed)
        private val filter = Biquad(type, freq, q, sr)
        private val decayFactor = (0.0005 / level).pow(1.0 / (dur * sr))
        private var env = level

        override fun render(l: FloatArray, r: FloatArray, from: Int, n: Int): Boolean {
            for (k in from until n) {
                if (tSec >= dur + 0.02) return false
                val s = filter.process(noise.white()) * env.toFloat()
                if (tSec < dur) env *= decayFactor
                l[k] += s; r[k] += s
                age++
            }
            return true
        }
    }

    inner class BassVoice(start: Long, midi: Int, private val dur: Double, private val level: Double) : Voice(start) {
        private val osc = Osc(Wave.SAW, mtof(midi.toDouble()), sr)
        private val filter = Biquad(FilterType.LOWPASS, 900.0, 4.0, sr)
        private val decayFactor = (0.001 / level).pow(1.0 / ((dur - 0.01) * sr))
        private var env = level

        override fun render(l: FloatArray, r: FloatArray, from: Int, n: Int): Boolean {
            for (k in from until n) {
                val t = tSec
                if (t >= dur + 0.05) return false
                if (age % 16 == 0L) filter.set(900 * (140.0 / 900).pow(min(1.0, t / (dur * 0.9))))
                val e = if (t < 0.01) level * t / 0.01 else { if (t < dur) env *= decayFactor; env }
                val s = filter.process(osc.next()) * e.toFloat()
                l[k] += s; r[k] += s
                age++
            }
            return true
        }
    }

    inner class KickVoice(start: Long, private val level: Double) : Voice(start) {
        private var phase = 0.0
        private val decayFactor = (0.001 / level).pow(1.0 / (0.35 * sr))
        private var env = level

        override fun render(l: FloatArray, r: FloatArray, from: Int, n: Int): Boolean {
            for (k in from until n) {
                val t = tSec
                if (t >= 0.4) return false
                val f = 110 * (42.0 / 110).pow(min(1.0, t / 0.18))
                val s = SineTable.at(phase) * env.toFloat()
                phase += f / sr
                if (t < 0.35) env *= decayFactor
                l[k] += s; r[k] += s
                age++
            }
            return true
        }
    }

    inner class SubVoice(start: Long, midi: Int, private val dur: Double, private val level: Double) : Voice(start) {
        private val osc = Osc(Wave.SINE, mtof(midi.toDouble()), sr)
        override fun render(l: FloatArray, r: FloatArray, from: Int, n: Int): Boolean {
            for (k in from until n) {
                val t = tSec
                if (t >= dur + 0.9) return false
                val e = when {
                    t < 0.6 -> level * t / 0.6
                    t < dur * 0.8 -> level
                    t < dur + 0.8 -> level * (1 - (t - dur * 0.8) / (dur * 0.2 + 0.8))
                    else -> 0.0
                }
                val s = osc.next() * e.toFloat()
                l[k] += s; r[k] += s
                age++
            }
            return true
        }
    }

    /** Ruido rosa filtrado que sube de 400 a 5000 Hz hasta el cambio de sección. */
    inner class SwellVoice(start: Long, private val dur: Double, private val level: Double, seed: Double) : Voice(start) {
        private val noise = NoiseGen(NoiseColor.PINK, (seed * Int.MAX_VALUE).toInt())
        private val filter = Biquad(FilterType.BANDPASS, 400.0, 0.8, sr)
        override fun render(l: FloatArray, r: FloatArray, from: Int, n: Int): Boolean {
            for (k in from until n) {
                val t = tSec
                if (t >= dur + 1.3) return false
                if (age % 32 == 0L) filter.set(400 * (5000.0 / 400).pow(min(1.0, t / dur)))
                val e = when {
                    t < dur - 0.05 -> level * t / (dur - 0.05)
                    t < dur + 1.2 -> level * (1 - (t - dur + 0.05) / 1.25)
                    else -> 0.0
                }
                val s = filter.process(noise.next()) * e.toFloat()
                l[k] += s; r[k] += s
                age++
            }
            return true
        }
    }

    // ---------- Motivo melódico ----------
    // Patrón de 16 pasos con grados del acorde; se repite sobre cada acorde y muta poco a poco.

    private inner class Motif {
        var pattern = IntArray(STEPS_PER_CHORD) { -1 }
        var octave = 12
        var density = 0.3

        fun regenerate(d: Double) {
            density = d
            octave = if (rnd.next() < 0.6) 12 else 24
            pattern = IntArray(STEPS_PER_CHORD) { newStep(it) }
        }

        fun newStep(i: Int): Int {
            val weight = when {
                i % 8 == 0 -> 1.8
                i % 4 == 0 -> 1.3
                i % 2 == 0 -> 0.9
                else -> 0.45
            }
            return if (rnd.next() < density * weight) floor(rnd.next() * 6).toInt() else -1
        }

        fun mutate(amount: Double) {
            pattern = IntArray(STEPS_PER_CHORD) { if (rnd.next() < amount) newStep(it) else pattern[it] }
        }

        fun note(i: Int, chord: IntArray, extra: Int = 0): Int? {
            val d = pattern[i]
            if (d < 0) return null
            val tones = chord.drop(1)
            val n = tones[d % tones.size] + (if (d >= tones.size) 12 else 0)
            return n + octave + extra
        }
    }

    companion object {
        private val PLUCK_PARTIALS = arrayOf(doubleArrayOf(1.0, 1.0), doubleArrayOf(2.0, 0.32), doubleArrayOf(3.0, 0.12), doubleArrayOf(4.0, 0.05))
        private val BELL_PARTIALS = arrayOf(doubleArrayOf(1.0, 1.0), doubleArrayOf(2.76, 0.25), doubleArrayOf(5.4, 0.06))
    }
}

/** Ruido continuo filtrado (estéreo: un generador por canal). */
class NoiseLoop(color: NoiseColor, seed: Int, gain: Double, filters: List<Pair<FilterType, Double>>, private val sr: Int) {
    private val genL = NoiseGen(color, seed)
    private val genR = NoiseGen(color, seed * 31 + 17)
    private val fL = filters.map { Biquad(it.first, it.second, 0.7, sr) }
    private val fR = filters.map { Biquad(it.first, it.second, 0.7, sr) }
    val gain = Ramp(gain)
    /** Frecuencia del primer filtro (para el ruido marrón que se abre con la energía). */
    val freq = Ramp(filters.first().second)

    fun render(l: FloatArray, r: FloatArray, n: Int) {
        for (k in 0 until n) {
            if (k % 32 == 0) { fL[0].set(freq.value); fR[0].set(freq.value) }
            freq.next()
            val g = gain.next().toFloat()
            var a = genL.next()
            var b = genR.next()
            for (f in fL) a = f.process(a)
            for (f in fR) b = f.process(b)
            l[k] += a * g
            r[k] += b * g
        }
    }
}

package app.ondas

import app.ondas.audio.Synth
import app.ondas.audio.Timeline
import app.ondas.data.Catalog
import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import kotlin.math.abs
import kotlin.math.log10
import kotlin.math.sqrt

class SynthTest {
    private val catalog = Catalog.parse(JSONObject(File("src/main/assets/catalog.json").readText()))

    private fun render(id: String, seconds: Int, from: Double = 0.0): Triple<Double, Double, Double> {
        val t = catalog.track(id)!!
        val s = Synth(catalog.mode(t.mode), t, catalog.arrangements.getValue(t.mode))
        if (from > 0) s.skipTo(from)
        val buf = ShortArray(44100 * 2)
        var sum = 0.0
        var peak = 0.0
        var n = 0L
        val start = System.nanoTime()
        repeat(seconds) {
            s.render(buf, 44100)
            for (v in buf) { val x = v / 32768.0; sum += x * x; peak = maxOf(peak, abs(x)); n++ }
        }
        val secs = (System.nanoTime() - start) / 1e9
        return Triple(20 * log10(sqrt(sum / n) + 1e-12), peak, seconds / secs)
    }

    @Test
    fun levelsAndSpeed() {
        for (id in listOf("f01", "f02", "f03", "f05", "f07", "f08", "f10", "r01", "r05", "m01", "m05", "s01", "s04", "s05")) {
            val (rms, peak, speed) = render(id, 120)
            println("%-4s %-10s rms %6.1f dBFS  pico %.2f  velocidad %.0fx".format(id, catalog.track(id)!!.genre, rms, peak, speed))
            assertTrue("$id sin sonido", rms > -45)
            assertTrue("$id demasiado lento", speed > 4)
        }
    }

    @Test
    fun skipAhead() {
        val (rms, _, _) = render("f03", 20, from = 300.0)
        println("f03 tras saltar a 5 min: rms %.1f dBFS".format(rms))
        assertTrue(rms > -45)
    }

    @Test
    fun timeline() {
        val t = catalog.track("f01")!!
        val tl = Timeline(catalog.mode(t.mode), t, catalog.arrangements.getValue(t.mode))
        for (sec in listOf(0.0, 60.0, 200.0, 600.0, 1200.0, 3600.0)) println("%5.0f s → %s".format(sec, tl.at(sec)))
    }
}

package app.ondas.ui.art

import android.graphics.Bitmap
import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.util.LruCache
import androidx.core.graphics.ColorUtils
import app.ondas.audio.Mulberry32
import app.ondas.data.Track
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.sign
import kotlin.math.sin

/** Portadas generativas: el mismo dibujo que en la web, a partir de la semilla de la pista. */
object CoverArt {
    private val HUES = mapOf("focus" to (232.0 to 172.0), "relax" to (12.0 to 38.0), "meditate" to (268.0 to 320.0), "sleep" to (222.0 to 250.0))
    private val cache = object : LruCache<String, Bitmap>(24 * 1024 * 1024) {
        override fun sizeOf(key: String, value: Bitmap) = value.byteCount
    }

    fun bitmap(track: Track, size: Int): Bitmap {
        val key = "${track.id}@$size"
        cache.get(key)?.let { return it }
        val b = draw(track, size)
        cache.put(key, b)
        return b
    }

    private fun hsl(h: Double, s: Double, l: Double, alpha: Double = 1.0): Int {
        val hue = ((h % 360) + 360) % 360
        val c = ColorUtils.HSLToColor(floatArrayOf(hue.toFloat(), (s / 100).toFloat(), (l / 100).toFloat()))
        return ColorUtils.setAlphaComponent(c, (alpha * 255).toInt().coerceIn(0, 255))
    }

    private fun draw(track: Track, size: Int): Bitmap {
        val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val k = size / 100f
        val r = Mulberry32((track.seed.toLong() * 2654435761L).toInt())
        val (h1, h2) = HUES[track.mode] ?: (232.0 to 172.0)
        val ha = h1 + (r.next() * 30 - 15)
        val hb = h2 + (r.next() * 30 - 15)
        val dark = if (track.mode == "sleep") 14.0 else 20.0

        val bg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = LinearGradient(0f, 0f, size.toFloat(), size.toFloat(), hsl(ha, 45.0, dark), hsl(hb, 50.0, dark - 6), Shader.TileMode.CLAMP)
        }
        c.drawRect(0f, 0f, size.toFloat(), size.toFloat(), bg)

        // Manchas de color difuminadas
        for (i in 0 until 3) {
            val x = 15 + r.next() * 70
            val y = 15 + r.next() * 70
            val rad = 22 + r.next() * 22
            val hue = if (i % 2 == 1) hb else ha
            val op = 0.55 + r.next() * 0.3
            val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = hsl(hue, 80.0, 55.0 + i * 5, op)
                maskFilter = BlurMaskFilter(16 * k, BlurMaskFilter.Blur.NORMAL)
            }
            c.drawCircle((x * k).toFloat(), (y * k).toFloat(), (rad * k).toFloat(), p)
        }

        val white = 0xBFFFFFFF.toInt()
        val stroke = { w: Double, alpha: Double ->
            Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                color = ColorUtils.setAlphaComponent(white, (0.75 * alpha * 255).toInt())
                strokeWidth = (w * k).toFloat()
                strokeCap = Paint.Cap.ROUND
                strokeJoin = Paint.Join.ROUND
            }
        }
        val fill = { alpha: Double ->
            Paint(Paint.ANTI_ALIAS_FLAG).apply { color = ColorUtils.setAlphaComponent(white, (0.75 * alpha * 255).toInt()) }
        }
        fun f(v: Double) = (v * k).toFloat()

        when (track.genre) {
            "ambient" -> {
                val cx = 30 + r.next() * 40
                val cy = 30 + r.next() * 40
                for (i in 1..4) c.drawCircle(f(cx), f(cy), f(i * 9.0), stroke(1.6 - i * 0.25, 1 - i * 0.2))
            }
            "piano" -> {
                val n = 7 + floor(r.next() * 4).toInt()
                for (i in 0 until n) {
                    val hgt = 18 + r.next() * 40
                    val x = 14 + i * (72.0 / n)
                    val op = 0.35 + r.next() * 0.5
                    c.drawRoundRect(RectF(f(x), f(84 - hgt), f(x + 72.0 / n - 2.4), f(84.0)), f(1.5), f(1.5), fill(op))
                }
            }
            "electronic" -> {
                val amp = 6 + r.next() * 10
                val fr = 2 + floor(r.next() * 3)
                val path = Path()
                for (i in 0..40) {
                    val x = 8 + i * 2.1
                    val y = 50 + sign(sin(i / 40.0 * Math.PI * 2 * fr)) * amp * (0.6 + 0.4 * cos(i / 6.0))
                    if (i == 0) path.moveTo(f(x), f(y)) else path.lineTo(f(x), f(y))
                }
                c.drawPath(path, stroke(1.8, 1.0))
                for (j in 0..2) c.drawLine(f(8.0), f(30.0 + j * 20), f(92.0), f(30.0 + j * 20), stroke(0.4, 0.35))
            }
            "rain" -> repeat(26) {
                val x = 6 + r.next() * 88
                val y = 4 + r.next() * 80
                val l = 5 + r.next() * 9
                val op = 0.3 + r.next() * 0.6
                c.drawLine(f(x), f(y), f(x - l * 0.35), f(y + l), stroke(1.1, op))
            }
            "classical" -> {
                val y0 = 34 + r.next() * 10
                for (j in 0..4) c.drawLine(f(8.0), f(y0 + j * 6), f(92.0), f(y0 + j * 6), stroke(0.7, 0.55).apply { strokeCap = Paint.Cap.BUTT })
                val n = 4 + floor(r.next() * 4).toInt()
                for (i in 0 until n) {
                    val x = 18 + i * (68.0 / n) + r.next() * 4
                    val y = y0 + floor(r.next() * 9) * 3
                    c.save()
                    c.rotate(-20f, f(x), f(y))
                    c.drawOval(RectF(f(x - 3.2), f(y - 2.3), f(x + 3.2), f(y + 2.3)), fill(1.0))
                    c.restore()
                    c.drawLine(f(x + 2.9), f(y), f(x + 2.9), f(y - 15), stroke(1.0, 1.0).apply { strokeCap = Paint.Cap.BUTT })
                }
            }
            else -> {
                // Ruido marrón: textura de grano.
                val rnd = Mulberry32(track.seed)
                val p = Paint()
                val cell = maxOf(1f, size / 160f)
                var y = 0f
                while (y < size) {
                    var x = 0f
                    while (x < size) {
                        val v = rnd.next()
                        p.color = ColorUtils.setAlphaComponent(0xFFFFFFFF.toInt(), (v * v * 0.55 * 255 * 0.5).toInt())
                        c.drawRect(x, y, x + cell, y + cell, p)
                        x += cell
                    }
                    y += cell
                }
            }
        }
        return bmp
    }
}

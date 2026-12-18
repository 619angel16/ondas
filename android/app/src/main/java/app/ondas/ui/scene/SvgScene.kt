package app.ondas.ui.scene

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.DashPathEffect
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Picture
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.util.Xml
import androidx.core.graphics.PathParser
import org.xmlpull.v1.XmlPullParser
import java.io.StringReader
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max

// Renderizador mínimo de SVG para las escenas de fondo (las mismas que genera la web)
// con sus animaciones CSS traducidas a código: olas, lluvia, pétalos, bambú, auroras...

class SvgScene private constructor(private val root: Group) {

    fun draw(canvas: Canvas, width: Float, height: Float, timeSec: Float) {
        val s = max(width / VIEW_W, height / VIEW_H)
        canvas.save()
        canvas.translate((width - VIEW_W * s) / 2, (height - VIEW_H * s) / 2)
        canvas.scale(s, s)
        drawNode(canvas, root, 1f, timeSec)
        canvas.restore()
    }

    private fun drawNode(c: Canvas, n: Node, parentOpacity: Float, t: Float) {
        c.save()
        n.transform?.let { c.concat(it) }
        n.clip?.let { c.clipPath(it) }
        var op = n.opacity
        var dash = Float.NaN
        if (n.anim != null) {
            val st = animate(n, t, c)
            if (!st.opacity.isNaN()) op = st.opacity
            dash = st.dash
        }
        val alpha = parentOpacity * op
        if (alpha > 0.003f) when (n) {
            is Group -> for (seg in n.segments()) {
                if (seg.node != null) drawNode(c, seg.node, alpha, t) else drawStatic(c, seg, alpha, t)
            }
            is Shape -> {
                n.fill?.let { p -> p.paint.alpha = (p.baseAlpha * alpha).toInt(); c.drawPath(n.path, p.paint) }
                n.stroke?.let { p ->
                    p.paint.alpha = (p.baseAlpha * alpha).toInt()
                    if (!dash.isNaN()) p.paint.pathEffect = DashPathEffect(floatArrayOf(80f, 80f), dash)
                    c.drawPath(n.path, p.paint)
                }
            }
        }
        c.restore()
    }

    /**
     * Las partes que no se mueven se graban una vez en un Picture y se repiten en cada fotograma,
     * en vez de recorrer cientos de figuras cada vez. Se vuelve a grabar solo si cambia la opacidad
     * que llega de arriba (por ejemplo, durante un fundido).
     */
    private fun drawStatic(c: Canvas, seg: Segment, alpha: Float, t: Float) {
        if (seg.direct) { for (n in seg.nodes) drawNode(c, n, alpha, t); return }
        var pic = seg.picture
        if (pic == null || kotlin.math.abs(seg.alpha - alpha) > 0.004f) {
            // Dentro de un grupo que se funde sin parar no compensa grabar: se dibuja directamente.
            if (pic != null && ++seg.recordings > 3) {
                seg.direct = true
                seg.picture = null
                for (n in seg.nodes) drawNode(c, n, alpha, t)
                return
            }
            pic = Picture()
            val rc = pic.beginRecording(PIC_SIZE, PIC_SIZE)
            rc.translate(PIC_OFFSET, PIC_OFFSET)
            for (n in seg.nodes) drawNode(rc, n, alpha, t)
            pic.endRecording()
            seg.picture = pic
            seg.alpha = alpha
        }
        c.save()
        c.translate(-PIC_OFFSET, -PIC_OFFSET)
        c.drawPicture(pic)
        c.restore()
    }

    // ---------- Animaciones (traducción de styles.css) ----------

    private class AnimState { var opacity = Float.NaN; var dash = Float.NaN }
    private val st = AnimState()

    private fun animate(n: Node, t: Float, c: Canvas): AnimState {
        st.opacity = Float.NaN
        st.dash = Float.NaN
        val a = n.anim!!
        fun phase(dur: Float, alternate: Boolean = false): Float {
            val x = (t - a.delay) / dur
            var p = x - floor(x)
            if (alternate && floor(x).toInt() % 2 != 0) p = 1 - p
            return p
        }
        fun rotateAround(deg: Float, ox: Float, oy: Float) = c.rotate(deg, ox, oy)
        when (a.cls) {
            "w-layer" -> c.translate(a.wl * phase(a.dur), 0f)
            "w-glint" -> st.opacity = kf(phase(4f), floatArrayOf(0f, .5f, 1f), floatArrayOf(.5f, .15f, .5f), true)
            "w-clouds" -> c.translate(80f * ease(phase(90f, true)), 0f)
            "w-foam" -> {
                val p = phase(7f)
                c.translate(0f, kf(p, floatArrayOf(0f, .5f, 1f), floatArrayOf(0f, -16f, 0f), true))
                st.opacity = kf(p, floatArrayOf(0f, .5f, 1f), floatArrayOf(.85f, .35f, .85f), true)
            }
            "w-birds" -> {
                val p = phase(70f)
                val stops = floatArrayOf(0f, .5f, 1f)
                c.translate(kf(p, stops, floatArrayOf(-120f, 800f, 1720f), false), kf(p, stops, floatArrayOf(260f, 200f, 240f), false))
            }
            "r-rain" -> c.translate(0f, 440f * phase(a.dur))
            "r-light" -> st.opacity = if (phase(9f) >= .61f) .15f else 1f
            "r-lantern" -> rotateAround(-1.6f + 3.2f * ease(phase(7f, true)), 1080f, 0f)
            "r-steam" -> {
                val p = phase(4f)
                c.translate(0f, 8f - 34f * ease(p))
                st.opacity = kf(p, floatArrayOf(0f, .4f, 1f), floatArrayOf(0f, .8f, 0f), true)
            }
            "r-head" -> rotateAround(kf(phase(9f), floatArrayOf(0f, .5f, 1f), floatArrayOf(0f, -2f, 0f), true), 870f, 470f)
            "r-eye" -> {
                val sy = kf(phase(6f), floatArrayOf(0f, .94f, .96f, 1f), floatArrayOf(1f, 1f, .2f, 1f), true)
                c.scale(1f, sy, n.bounds.centerX(), n.bounds.centerY())
            }
            "r-arm" -> rotateAround(
                kf(phase(2.6f), floatArrayOf(0f, .2f, .45f, .7f, .85f, 1f), floatArrayOf(0f, -2.4f, 1.2f, -1.4f, 1.8f, 0f), true),
                832f, 586f,
            )
            "r-sketch" -> st.dash = kf(phase(6f), floatArrayOf(0f, .6f, 1f), floatArrayOf(80f, 0f, 0f), true)
            "s-petal" -> {
                val p = phase(a.dur)
                c.translate(a.x + a.drift * p, -30f + 960f * p)
                c.rotate(560f * p)
            }
            "s-ripple" -> {
                val p = phase(6f)
                c.translate(kf(p, floatArrayOf(0f, .5f, 1f), floatArrayOf(0f, 14f, 0f), true), 0f)
                st.opacity = kf(p, floatArrayOf(0f, .5f, 1f), floatArrayOf(1f, .2f, 1f), true)
            }
            "s-tree" -> rotateAround(0.8f * ease(phase(10f, true)), 300f, 600f)
            "b-sway" -> rotateAround(-0.7f + 1.4f * ease(phase(a.dur, true)), a.ox, a.oy)
            "b-ray" -> st.opacity = kf(phase(10f), floatArrayOf(0f, .5f, 1f), floatArrayOf(1f, .35f, 1f), true)
            "b-mote" -> {
                val p = phase(a.dur)
                val k = kf(p, floatArrayOf(0f, .5f, 1f), floatArrayOf(0f, 1f, 0f), true)
                c.translate(30f * k, -60f * k)
                st.opacity = 0.2f + 0.8f * k
            }
            "t-star" -> st.opacity = kf(phase(a.dur), floatArrayOf(0f, .5f, 1f), floatArrayOf(n.opacity, .15f, n.opacity), true)
            "t-aurora" -> {
                val p = ease(phase(a.dur, true))
                c.translate(-60f + 120f * p, 0f)
                c.scale(1f, 0.9f + 0.25f * p, n.bounds.centerX(), n.bounds.centerY())
                st.opacity = 0.7f + 0.3f * p
            }
            "t-shoot" -> {
                val p = phase(13f)
                val m = (p / 0.06f).coerceAtMost(1f)
                c.translate(300f + 460f * m, 60f + 150f * m)
                c.rotate(18f)
                st.opacity = kf(p, floatArrayOf(0f, .02f, .06f, 1f), floatArrayOf(0f, 1f, 0f, 0f), false)
            }
        }
        return st
    }

    companion object {
        const val VIEW_W = 1600f
        const val VIEW_H = 900f
        // Las figuras pueden salirse del lienzo (por ejemplo, x negativas): se graban desplazadas.
        private const val PIC_OFFSET = 2000f
        private const val PIC_SIZE = 6000

        private fun ease(p: Float): Float = (0.5 - 0.5 * cos(PI * p)).toFloat()

        /** Interpolación entre fotogramas clave (con suavizado por tramo, como CSS). */
        private fun kf(p: Float, stops: FloatArray, values: FloatArray, eased: Boolean): Float {
            for (i in 1 until stops.size) {
                if (p <= stops[i]) {
                    val span = stops[i] - stops[i - 1]
                    var f = if (span <= 0f) 1f else (p - stops[i - 1]) / span
                    if (eased) f = ease(f)
                    return values[i - 1] + (values[i] - values[i - 1]) * f
                }
            }
            return values.last()
        }

        fun parse(svg: String): SvgScene = Parser().parse(svg)
    }

    // ---------- Modelo ----------

    private open class Node {
        var transform: Matrix? = null
        var opacity = 1f
        var clip: Path? = null
        var anim: Anim? = null
        /** Este nodo o alguno de sus descendientes se anima. */
        var animated = false
        val bounds = RectF()
    }

    private class Group(val children: MutableList<Node> = mutableListOf()) : Node() {
        private var segs: List<Segment>? = null

        /** Hijos agrupados en tramos: los animados uno a uno y los quietos seguidos en un solo tramo. */
        fun segments(): List<Segment> = segs ?: buildList {
            var run = mutableListOf<Node>()
            for (child in children) {
                if (child.animated) {
                    if (run.isNotEmpty()) { add(Segment(null, run)); run = mutableListOf() }
                    add(Segment(child, emptyList()))
                } else run += child
            }
            if (run.isNotEmpty()) add(Segment(null, run))
        }.also { segs = it }
    }

    private class Segment(val node: Node?, val nodes: List<Node>) {
        var picture: Picture? = null
        var alpha = -1f
        var recordings = 0
        var direct = false
    }

    private class Shape(val path: Path) : Node() {
        var fill: PaintSpec? = null
        var stroke: PaintSpec? = null
    }

    private class PaintSpec(val paint: Paint, val baseAlpha: Int)

    private class Anim(
        val cls: String,
        val dur: Float,
        val delay: Float,
        val wl: Float = 0f,
        val x: Float = 0f,
        val drift: Float = 0f,
        val ox: Float = 0f,
        val oy: Float = 0f,
    )

    private class Grad(
        val radial: Boolean,
        val coords: FloatArray,
        val colors: IntArray,
        val offsets: FloatArray,
    )

    // ---------- Lectura del SVG ----------

    private class Parser {
        private val grads = HashMap<String, Grad>()
        private val clips = HashMap<String, Path>()
        private val pendingPaint = mutableListOf<() -> Unit>()

        private data class Inherit(
            val fill: String = "#000",
            val stroke: String = "none",
            val strokeWidth: Float = 1f,
            val cap: String = "butt",
            val join: String = "miter",
            val parentClass: String? = null,
        )

        fun parse(svg: String): SvgScene {
            val xp = Xml.newPullParser()
            xp.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
            xp.setInput(StringReader(svg))
            val stack = ArrayDeque<Pair<Group, Inherit>>()
            var root: Group? = null
            var inDefs = 0
            var grad: Triple<String, Boolean, FloatArray>? = null
            val stopColors = mutableListOf<Int>()
            val stopOffsets = mutableListOf<Float>()
            var clipId: String? = null
            while (true) {
                when (xp.eventType) {
                    XmlPullParser.START_TAG -> {
                        val name = xp.name
                        val attrs = (0 until xp.attributeCount).associate { xp.getAttributeName(it) to xp.getAttributeValue(it) }
                        when {
                            name == "svg" -> { root = Group(); stack.addLast(root to Inherit()) }
                            name == "defs" -> inDefs++
                            name == "linearGradient" -> {
                                grad = Triple(attrs["id"]!!, false, floatArrayOf(
                                    num(attrs["x1"], 0f), num(attrs["y1"], 0f), num(attrs["x2"], 1f), num(attrs["y2"], 0f)))
                                stopColors.clear(); stopOffsets.clear()
                            }
                            name == "radialGradient" -> {
                                grad = Triple(attrs["id"]!!, true, floatArrayOf(num(attrs["cx"], .5f), num(attrs["cy"], .5f), num(attrs["r"], .5f)))
                                stopColors.clear(); stopOffsets.clear()
                            }
                            name == "stop" -> {
                                val col = color(attrs["stop-color"] ?: "#000") ?: Color.BLACK
                                val op = num(attrs["stop-opacity"], 1f)
                                stopColors += Color.argb((Color.alpha(col) * op).toInt(), Color.red(col), Color.green(col), Color.blue(col))
                                stopOffsets += num(attrs["offset"], 0f)
                            }
                            name == "clipPath" -> clipId = attrs["id"]
                            clipId != null -> shapePath(name, attrs)?.let { clips[clipId!!] = it }
                            inDefs > 0 -> Unit
                            else -> {
                                val (parent, inh) = stack.last()
                                val myInh = inh.copy(
                                    fill = attrs["fill"] ?: inh.fill,
                                    stroke = attrs["stroke"] ?: inh.stroke,
                                    strokeWidth = attrs["stroke-width"]?.toFloatOrNull() ?: inh.strokeWidth,
                                    cap = attrs["stroke-linecap"] ?: inh.cap,
                                    join = attrs["stroke-linejoin"] ?: inh.join,
                                    parentClass = attrs["class"] ?: inh.parentClass,
                                )
                                val node: Node = if (name == "g") Group() else {
                                    val path = shapePath(name, attrs) ?: Path()
                                    Shape(path).also { s -> setupPaints(s, myInh) }
                                }
                                if (node is Shape) node.path.computeBounds(node.bounds, true)
                                node.opacity = num(attrs["opacity"], 1f)
                                attrs["transform"]?.let { node.transform = transform(it) }
                                attrs["clip-path"]?.let { ref -> clips[refId(ref)]?.let { node.clip = it } }
                                node.anim = anim(attrs["class"], inh.parentClass, name, styleMap(attrs["style"]))
                                node.animated = node.anim != null
                                parent.children += node
                                if (node is Group) stack.addLast(node to myInh)
                            }
                        }
                    }
                    XmlPullParser.END_TAG -> {
                        when (xp.name) {
                            "defs" -> inDefs--
                            "linearGradient", "radialGradient" -> grad?.let { (id, radial, coords) ->
                                grads[id] = Grad(radial, coords, stopColors.toIntArray(), stopOffsets.toFloatArray())
                                grad = null
                            }
                            "clipPath" -> clipId = null
                            "g", "svg" -> if (inDefs == 0 && clipId == null && stack.isNotEmpty()) {
                                val (g, _) = stack.removeLast()
                                computeGroupBounds(g)
                            }
                        }
                    }
                    XmlPullParser.END_DOCUMENT -> break
                }
                xp.next()
            }
            pendingPaint.forEach { it() }
            return SvgScene(root ?: Group())
        }

        private fun computeGroupBounds(g: Group) {
            if (g.children.any { it.animated }) g.animated = true
            var first = true
            for (c in g.children) {
                if (c.bounds.isEmpty && c.bounds.width() == 0f && c.bounds.height() == 0f) continue
                if (first) { g.bounds.set(c.bounds); first = false } else g.bounds.union(c.bounds)
            }
        }

        private fun setupPaints(s: Shape, inh: Inherit) {
            // Los degradados se resuelven al final, cuando ya se conocen sus límites.
            pendingPaint += {
                s.fill = paintFor(inh.fill, s.bounds, Paint.Style.FILL, inh)
                s.stroke = paintFor(inh.stroke, s.bounds, Paint.Style.STROKE, inh)
            }
        }

        private fun paintFor(spec: String, bounds: RectF, style: Paint.Style, inh: Inherit): PaintSpec? {
            if (spec == "none") return null
            val p = Paint(Paint.ANTI_ALIAS_FLAG)
            p.style = style
            if (style == Paint.Style.STROKE) {
                p.strokeWidth = inh.strokeWidth
                p.strokeCap = when (inh.cap) { "round" -> Paint.Cap.ROUND; "square" -> Paint.Cap.SQUARE; else -> Paint.Cap.BUTT }
                p.strokeJoin = when (inh.join) { "round" -> Paint.Join.ROUND; "bevel" -> Paint.Join.BEVEL; else -> Paint.Join.MITER }
            }
            if (spec.startsWith("url(")) {
                val g = grads[refId(spec)] ?: return null
                val shader: Shader = if (g.radial) {
                    RadialGradient(g.coords[0], g.coords[1], g.coords[2], g.colors, g.offsets, Shader.TileMode.CLAMP)
                } else {
                    LinearGradient(g.coords[0], g.coords[1], g.coords[2], g.coords[3], g.colors, g.offsets, Shader.TileMode.CLAMP)
                }
                // objectBoundingBox: el degradado se estira sobre la caja de la figura.
                val w = max(bounds.width(), 1f)
                val h = max(bounds.height(), 1f)
                shader.setLocalMatrix(Matrix().apply { setScale(w, h); postTranslate(bounds.left, bounds.top) })
                p.shader = shader
                p.color = Color.BLACK
                return PaintSpec(p, 255)
            }
            val col = color(spec) ?: return null
            p.color = col
            return PaintSpec(p, Color.alpha(col))
        }

        private fun anim(cls: String?, parentCls: String?, tag: String, style: Map<String, String>): Anim? {
            val c = when {
                cls != null && cls.isNotBlank() -> cls.trim()
                parentCls == "b-rays" && tag == "polygon" -> "b-ray"
                else -> return null
            }
            if (c !in ANIMATED) return null
            val px = { k: String -> style[k]?.removeSuffix("px")?.toFloatOrNull() ?: 0f }
            val sec = { k: String, d: Float -> style[k]?.removeSuffix("s")?.toFloatOrNull() ?: d }
            val origin = style["transform-origin"]?.split(" ")?.map { it.removeSuffix("px").toFloatOrNull() ?: 0f }
            return Anim(
                cls = c,
                dur = sec("animation-duration", 1f),
                delay = sec("animation-delay", 0f),
                wl = px("--wl"),
                x = px("--x"),
                drift = px("--drift"),
                ox = origin?.getOrNull(0) ?: 0f,
                oy = origin?.getOrNull(1) ?: 0f,
            )
        }

        private fun styleMap(style: String?): Map<String, String> =
            style?.split(";")?.mapNotNull { kv ->
                val i = kv.indexOf(':')
                if (i < 0) null else kv.substring(0, i).trim() to kv.substring(i + 1).trim()
            }?.toMap() ?: emptyMap()

        private fun shapePath(tag: String, a: Map<String, String>): Path? {
            val p = Path()
            when (tag) {
                "rect" -> {
                    val x = num(a["x"], 0f); val y = num(a["y"], 0f)
                    val w = num(a["width"], 0f); val h = num(a["height"], 0f)
                    val rx = num(a["rx"], num(a["ry"], 0f))
                    val r = RectF(x, y, x + w, y + h)
                    if (rx > 0) p.addRoundRect(r, rx, rx, Path.Direction.CW) else p.addRect(r, Path.Direction.CW)
                }
                "circle" -> p.addCircle(num(a["cx"], 0f), num(a["cy"], 0f), num(a["r"], 0f), Path.Direction.CW)
                "ellipse" -> {
                    val cx = num(a["cx"], 0f); val cy = num(a["cy"], 0f)
                    val rx = num(a["rx"], 0f); val ry = num(a["ry"], 0f)
                    p.addOval(RectF(cx - rx, cy - ry, cx + rx, cy + ry), Path.Direction.CW)
                }
                "line" -> { p.moveTo(num(a["x1"], 0f), num(a["y1"], 0f)); p.lineTo(num(a["x2"], 0f), num(a["y2"], 0f)) }
                "polygon", "polyline" -> {
                    val v = (a["points"] ?: "").trim().split(Regex("[\\s,]+")).mapNotNull { it.toFloatOrNull() }
                    for (i in 0 until v.size / 2) if (i == 0) p.moveTo(v[0], v[1]) else p.lineTo(v[i * 2], v[i * 2 + 1])
                    if (tag == "polygon") p.close()
                }
                "path" -> return try { PathParser.createPathFromPathData(a["d"] ?: "") } catch (_: Exception) { null }
                else -> return null
            }
            return p
        }

        private fun transform(s: String): Matrix {
            val m = Matrix()
            Regex("(\\w+)\\(([^)]*)\\)").findAll(s).forEach { mt ->
                val v = mt.groupValues[2].trim().split(Regex("[\\s,]+")).mapNotNull { it.toFloatOrNull() }
                when (mt.groupValues[1]) {
                    "translate" -> m.preTranslate(v.getOrElse(0) { 0f }, v.getOrElse(1) { 0f })
                    "scale" -> m.preScale(v.getOrElse(0) { 1f }, v.getOrElse(1) { v.getOrElse(0) { 1f } })
                    "rotate" -> if (v.size >= 3) m.preRotate(v[0], v[1], v[2]) else m.preRotate(v.getOrElse(0) { 0f })
                }
            }
            return m
        }

        private fun refId(ref: String) = ref.substringAfter("#").substringBefore(")")

        private fun num(s: String?, d: Float) = s?.trim()?.toFloatOrNull() ?: d

        private fun color(s: String): Int? {
            val v = s.trim()
            return when {
                v == "none" -> null
                v.startsWith("#") && v.length == 4 -> {
                    val r = v[1].digitToInt(16); val g = v[2].digitToInt(16); val b = v[3].digitToInt(16)
                    Color.rgb(r * 17, g * 17, b * 17)
                }
                v.startsWith("#") -> Color.parseColor(v)
                v.startsWith("rgba(") || v.startsWith("rgb(") -> {
                    val n = v.substringAfter("(").substringBefore(")").split(",").map { it.trim().toFloat() }
                    Color.argb(((n.getOrElse(3) { 1f }) * 255).toInt(), n[0].toInt(), n[1].toInt(), n[2].toInt())
                }
                else -> try { Color.parseColor(v) } catch (_: Exception) { Color.BLACK }
            }
        }

        companion object {
            private val ANIMATED = setOf(
                "w-layer", "w-glint", "w-clouds", "w-foam", "w-birds",
                "r-rain", "r-light", "r-lantern", "r-steam", "r-head", "r-eye", "r-arm", "r-sketch",
                "s-petal", "s-ripple", "s-tree",
                "b-sway", "b-ray", "b-mote",
                "t-star", "t-aurora", "t-shoot",
            )
        }
    }
}

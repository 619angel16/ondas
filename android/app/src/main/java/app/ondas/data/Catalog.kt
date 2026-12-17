package app.ondas.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

// Catálogo compartido con la web (assets/catalog.json, generado con tools/export-catalog.mjs).

data class Mode(
    val key: String,
    val name: String,
    val amRate: Double,
    val depthScale: Double,
    val bpm: Double,
    val cutoff: Double,
    val noteProb: Double,
    val progressions: List<List<IntArray>>,
)

data class Section(val label: String, val cycles: Int, val energy: Double, val prog: Int)

data class Arrangement(val loopTo: Int, val sections: List<Section>) {
    val totalCycles: Int get() = sections.sumOf { it.cycles }
}

data class Track(
    val id: String,
    val type: String, // "synth" o "file"
    val name: String,
    val mode: String,
    val genre: String,
    val mood: String,
    val seed: Int,
    // Pistas generadas
    val prog: Int = 0,
    val transpose: Int = 0,
    val tempo: Double = 1.0,
    val bright: Double = 1.0,
    val density: Double = 1.0,
    // Grabaciones
    val composer: String = "",
    val performer: String = "",
    val license: String = "",
    val duration: Int = 0,
    val url: String = "",
    val page: String = "",
    val loop: Boolean = false,
) {
    val isFile: Boolean get() = type == "file"
}

data class Quote(val text: String, val author: String, val modes: List<String>)

class Catalog(
    val modes: Map<String, Mode>,
    val modeOrder: List<String>,
    val genres: Map<String, String>,
    val intensity: Map<String, Double>,
    val arrangements: Map<String, Arrangement>,
    val fileTone: Map<String, Double>,
    val tracks: List<Track>,
    val quotes: List<Quote>,
    val scenes: Map<String, String>,
    val sceneOrder: List<String>,
    val autoScene: Map<String, String>,
) {
    private val byId = tracks.associateBy { it.id }
    fun track(id: String?): Track? = id?.let { byId[it] }
    fun tracksForMode(mode: String) = tracks.filter { it.mode == mode }
    fun quotesForMode(mode: String) = quotes.filter { mode in it.modes }
    fun mode(key: String): Mode = modes[key] ?: modes.getValue("focus")

    companion object {
        @Volatile private var instance: Catalog? = null

        fun get(context: Context): Catalog = instance ?: synchronized(this) {
            instance ?: load(context.applicationContext).also { instance = it }
        }

        private fun load(context: Context): Catalog {
            val json = context.assets.open("catalog.json").bufferedReader().use { it.readText() }
            return parse(JSONObject(json))
        }

        fun parse(root: JSONObject): Catalog {
            val modesJ = root.getJSONObject("modes")
            val modes = modesJ.keys().asSequence().associateWith { k ->
                val m = modesJ.getJSONObject(k)
                Mode(
                    key = k,
                    name = m.getString("name"),
                    amRate = m.getDouble("amRate"),
                    depthScale = m.getDouble("depthScale"),
                    bpm = m.getDouble("bpm"),
                    cutoff = m.getDouble("cutoff"),
                    noteProb = m.getDouble("noteProb"),
                    progressions = m.getJSONArray("progressions").map { p ->
                        (p as JSONArray).map { c -> (c as JSONArray).let { a -> IntArray(a.length()) { a.getInt(it) } } }
                    },
                )
            }
            val arrJ = root.getJSONObject("arrangements")
            val arrangements = arrJ.keys().asSequence().associateWith { k ->
                val a = arrJ.getJSONObject(k)
                Arrangement(
                    loopTo = a.getInt("loopTo"),
                    sections = a.getJSONArray("sections").map { s ->
                        s as JSONObject
                        Section(s.getString("label"), s.getInt("cycles"), s.getDouble("energy"), s.optInt("prog", 0))
                    },
                )
            }
            val tracks = root.getJSONArray("tracks").map { t ->
                t as JSONObject
                Track(
                    id = t.getString("id"),
                    type = t.optString("type", "synth"),
                    name = t.getString("name"),
                    mode = t.getString("mode"),
                    genre = t.optString("genre", "classical"),
                    mood = t.optString("mood", ""),
                    seed = t.optInt("seed", 1),
                    prog = t.optInt("prog", 0),
                    transpose = t.optInt("transpose", 0),
                    tempo = t.optDouble("tempo", 1.0),
                    bright = t.optDouble("bright", 1.0),
                    density = t.optDouble("density", 1.0),
                    composer = t.optString("composer", ""),
                    performer = t.optString("performer", ""),
                    license = t.optString("license", ""),
                    duration = t.optInt("duration", 0),
                    url = t.optString("url", ""),
                    page = t.optString("page", ""),
                    loop = t.optBoolean("loop", false),
                )
            }
            val quotes = root.getJSONArray("quotes").map { q ->
                q as JSONObject
                Quote(q.getString("text"), q.getString("author"), q.getJSONArray("modes").map { it as String })
            }
            return Catalog(
                modes = modes,
                modeOrder = root.getJSONArray("modeOrder").map { it as String },
                genres = root.getJSONObject("genres").toStringMap(),
                intensity = root.getJSONObject("intensity").let { o -> o.keys().asSequence().associateWith { o.getDouble(it) } },
                arrangements = arrangements,
                fileTone = root.getJSONObject("fileTone").let { o -> o.keys().asSequence().associateWith { o.getDouble(it) } },
                tracks = tracks,
                quotes = quotes,
                scenes = root.getJSONObject("scenes").toStringMap(),
                sceneOrder = root.getJSONObject("scenes").keys().asSequence().toList(),
                autoScene = root.getJSONObject("autoScene").toStringMap(),
            )
        }

        private fun <T> JSONArray.map(f: (Any) -> T): List<T> = List(length()) { f(get(it)) }
        private fun JSONObject.toStringMap(): Map<String, String> =
            keys().asSequence().associateWith { getString(it) }
    }
}

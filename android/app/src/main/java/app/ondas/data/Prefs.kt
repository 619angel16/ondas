package app.ondas.data

import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate

/** Ajustes guardados (los mismos que en la web). */
data class Settings(
    val mode: String = "focus",
    val trackByMode: Map<String, String> = mapOf("focus" to "f01", "relax" to "r01", "meditate" to "m01", "sleep" to "s01"),
    val filter: String = "all",
    val favorites: Set<String> = emptySet(),
    val intensity: String = "medium",
    val timer: String = "0",
    val volume: Float = 0.8f,
    val autoNext: Boolean = true,
    val scene: String = "auto",
    val showQuotes: Boolean = true,
) {
    fun toJson(): String = JSONObject().apply {
        put("mode", mode)
        put("trackByMode", JSONObject(trackByMode))
        put("filter", filter)
        put("favorites", JSONArray(favorites.toList()))
        put("intensity", intensity)
        put("timer", timer)
        put("volume", volume.toDouble())
        put("autoNext", autoNext)
        put("scene", scene)
        put("showQuotes", showQuotes)
    }.toString()

    companion object {
        fun load(prefs: SharedPreferences, catalog: Catalog): Settings {
            val d = Settings()
            val raw = prefs.getString("settings", null) ?: return d
            return try {
                val o = JSONObject(raw)
                val tbm = d.trackByMode.toMutableMap()
                o.optJSONObject("trackByMode")?.let { m -> m.keys().forEach { tbm[it] = m.getString(it) } }
                val favs = o.optJSONArray("favorites")?.let { a -> List(a.length()) { a.getString(it) }.toSet() } ?: emptySet()
                Settings(
                    mode = o.optString("mode", d.mode).takeIf { it in catalog.modes } ?: d.mode,
                    trackByMode = tbm,
                    filter = o.optString("filter", d.filter),
                    favorites = favs,
                    intensity = o.optString("intensity", d.intensity).takeIf { it in catalog.intensity } ?: d.intensity,
                    timer = o.optString("timer", d.timer),
                    volume = o.optDouble("volume", d.volume.toDouble()).toFloat().coerceIn(0f, 1f),
                    autoNext = o.optBoolean("autoNext", d.autoNext),
                    scene = o.optString("scene", d.scene).takeIf { it in catalog.scenes } ?: d.scene,
                    showQuotes = o.optBoolean("showQuotes", d.showQuotes),
                )
            } catch (_: Exception) {
                d
            }
        }
    }
}

/** Historial de escucha: segundos por día y modo, y por pista. */
class Stats(private val prefs: SharedPreferences) {
    val days = HashMap<String, HashMap<String, Double>>()
    val tracks = HashMap<String, Double>()
    private var unsaved = 0.0

    init {
        try {
            prefs.getString("stats", null)?.let { raw ->
                val o = JSONObject(raw)
                o.optJSONObject("days")?.let { d ->
                    d.keys().forEach { day ->
                        val m = d.getJSONObject(day)
                        days[day] = HashMap(m.keys().asSequence().associateWith { m.getDouble(it) })
                    }
                }
                o.optJSONObject("tracks")?.let { t -> t.keys().forEach { tracks[it] = t.getDouble(it) } }
            }
        } catch (_: Exception) {
        }
    }

    fun add(mode: String, trackId: String, sec: Double) {
        val k = LocalDate.now().toString()
        val day = days.getOrPut(k) { HashMap() }
        day[mode] = (day[mode] ?: 0.0) + sec
        tracks[trackId] = (tracks[trackId] ?: 0.0) + sec
        unsaved += sec
        if (unsaved > 10) save()
    }

    fun save() {
        unsaved = 0.0
        val o = JSONObject()
        o.put("days", JSONObject().apply { days.forEach { (k, v) -> put(k, JSONObject(v as Map<*, *>)) } })
        o.put("tracks", JSONObject(tracks as Map<*, *>))
        prefs.edit().putString("stats", o.toString()).apply()
    }

    fun reset() {
        days.clear()
        tracks.clear()
        save()
    }

    fun daySum(date: LocalDate): Double = days[date.toString()]?.values?.sum() ?: 0.0

    fun streak(): Int {
        var d = LocalDate.now()
        if (daySum(d) < 60) d = d.minusDays(1) // hoy aún no cuenta
        var n = 0
        while (daySum(d) >= 60) { n++; d = d.minusDays(1) }
        return n
    }

    fun modeTotals(): Map<String, Double> {
        val totals = HashMap<String, Double>()
        for (day in days.values) for ((m, s) in day) totals[m] = (totals[m] ?: 0.0) + s
        return totals
    }
}

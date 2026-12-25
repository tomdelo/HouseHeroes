package de.hieper.app

import android.content.Context
import androidx.core.content.edit
import de.hieper.core.Glucose
import de.hieper.core.Sugar
import org.json.JSONArray
import org.json.JSONObject

/** Kleiner Zwischenspeicher für alles, was ankommt, während die Oberfläche geschlossen ist. */
object Store {
    /** Wird gesetzt, solange die Oberfläche läuft. */
    @Volatile var listener: ((type: String, json: String) -> Unit)? = null

    private fun prefs(c: Context) = c.getSharedPreferences("hieper", Context.MODE_PRIVATE)

    fun glucose(c: Context): Glucose? = prefs(c).run {
        val time = getLong("g_time", 0)
        if (time == 0L) null else Glucose(getInt("g_mgdl", 0), getFloat("g_rate", Float.NaN), time)
    }

    /** true, wenn der Wert neu und plausibel war. */
    @Synchronized fun putGlucose(c: Context, g: Glucose, now: Long = System.currentTimeMillis()): Boolean {
        if (!Sugar.accept(glucose(c), g, now)) return false
        prefs(c).edit { putInt("g_mgdl", g.mgdl); putFloat("g_rate", g.rate); putLong("g_time", g.time) }
        listener?.invoke("glucose", json(g))
        return true
    }

    fun json(g: Glucose?): String = if (g == null) "null" else JSONObject()
        .put("mgdl", g.mgdl).put("rate", if (g.rate.isNaN()) JSONObject.NULL else g.rate.toDouble()).put("time", g.time).toString()

    fun results(c: Context): JSONArray = JSONArray(prefs(c).getString("results", "[]"))

    @Synchronized fun addResult(c: Context, r: JSONObject) {
        val list = results(c)
        if ((0 until list.length()).any { list.getJSONObject(it).getString("id") == r.getString("id") }) return
        prefs(c).edit(commit = true) { putString("results", list.put(r).toString()) }
        listener?.invoke("watch", "null")
    }

    @Synchronized fun ackResults(c: Context, ids: Set<String>) {
        val list = results(c)
        val rest = JSONArray()
        for (i in 0 until list.length()) if (list.getJSONObject(i).getString("id") !in ids) rest.put(list.getJSONObject(i))
        prefs(c).edit(commit = true) { putString("results", rest.toString()) }
    }
}

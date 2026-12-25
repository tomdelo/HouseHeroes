package de.hieper.wear

import android.content.Context
import androidx.core.content.edit
import com.google.android.gms.wearable.*
import de.hieper.core.Glucose
import de.hieper.core.Link
import org.json.JSONObject
import java.util.UUID

/** Was das Handy über den Spielstand mitteilt. */
data class PhoneState(
    val quitAt: Long, val since: Long, val points: Int, val gentle: Boolean,
    val diabetes: Boolean, val low: Int, val high: Int, val look: String = "",
)

object Phone {
    private fun prefs(c: Context) = c.getSharedPreferences("hieper", Context.MODE_PRIVATE)
    fun watch(c: Context, l: android.content.SharedPreferences.OnSharedPreferenceChangeListener) = prefs(c).registerOnSharedPreferenceChangeListener(l)
    fun unwatch(c: Context, l: android.content.SharedPreferences.OnSharedPreferenceChangeListener) = prefs(c).unregisterOnSharedPreferenceChangeListener(l)

    fun store(c: Context, path: String, json: String) { JSONObject(json); prefs(c).edit { putString(path, json) } }

    fun state(c: Context): PhoneState? = prefs(c).getString(Link.STATE, null)?.let(::JSONObject)?.run {
        PhoneState(getLong("quitAt"), getLong("since"), optInt("points"), optBoolean("gentle"), optBoolean("diabetes"), optInt("sugarLow", 100), optInt("sugarHigh", 250), optString("look"))
    }

    fun glucose(c: Context): Glucose? = prefs(c).getString(Link.GLUCOSE, null)?.let(::JSONObject)?.run {
        Glucose(getInt("mgdl"), optDouble("rate", Double.NaN).toFloat(), getLong("time"))
    }

    /** Holt beim Öffnen den letzten Stand, falls eine Übertragung verpasst wurde. */
    fun refresh(c: Context) {
        Wearable.getDataClient(c).dataItems.addOnSuccessListener { items -> items.forEach { take(c, it) }; items.release() }
    }

    fun take(c: Context, item: DataItem) {
        val path = item.uri.path ?: return
        if (path != Link.STATE && path != Link.GLUCOSE) return
        DataMapItem.fromDataItem(item).dataMap.getString(Link.JSON)?.let { runCatching { store(c, path, it) } }
    }

    /** Bleibt liegen, bis das Handy wieder in Reichweite ist und den Eintrag abholt. */
    fun sendResult(c: Context, before: Int, after: Int, rounds: Int, squats: Int) {
        val id = "w" + UUID.randomUUID()
        val json = JSONObject().put("id", id).put("t", System.currentTimeMillis()).put("before", before).put("after", after).put("rounds", rounds).put("squats", squats)
        val r = PutDataMapRequest.create("${Link.RESULT}/$id").apply { dataMap.putString(Link.JSON, json.toString()) }
        Wearable.getDataClient(c).putDataItem(r.asPutDataRequest().setUrgent())
    }
}

class PhoneService : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        for (e in events) if (e.type == DataEvent.TYPE_CHANGED) Phone.take(this, e.dataItem)
    }
}

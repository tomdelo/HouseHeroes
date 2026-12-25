package de.hieper.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import com.google.android.gms.tasks.Task
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataItem
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import de.hieper.core.Glucose
import de.hieper.core.Link
import org.json.JSONObject

/** Schickt JSON an die Uhr. Kommt an, sobald sie erreichbar ist. */
fun sendToWatch(c: Context, path: String, json: String): Task<DataItem> {
    val request = PutDataMapRequest.create(path).apply { dataMap.putString(Link.JSON, json) }
    return Wearable.getDataClient(c).putDataItem(request.asPutDataRequest().setUrgent())
}

/** Offenes Format von GlucoDataHandler und Juggluco, Action "glucodata.Minute". */
class GlucoseReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != ACTION) return
        val x = intent.extras ?: return
        val g = Glucose(x.getInt("$ACTION.mgdl", 0), x.getFloat("$ACTION.Rate", Float.NaN), x.getLong("$ACTION.Time", 0))
        if (!Store.putGlucose(context, g)) return
        val pending = goAsync()
        sendToWatch(context, Link.GLUCOSE, Store.json(g)).addOnCompleteListener {
            if (!it.isSuccessful) Log.w("Hieper", "Uhr nicht erreichbar", it.exception)
            pending?.finish()
        }
    }

    companion object { const val ACTION = "glucodata.Minute" }
}

/** Nimmt auf der Uhr besiegte Hieper entgegen, auch wenn die App geschlossen ist. */
class WatchService : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        for (e in events) {
            if (e.type != DataEvent.TYPE_CHANGED || e.dataItem.uri.path?.startsWith(Link.RESULT) != true) continue
            try {
                Store.addResult(this, JSONObject(DataMapItem.fromDataItem(e.dataItem).dataMap.getString(Link.JSON) ?: continue))
                Wearable.getDataClient(this).deleteDataItems(e.dataItem.uri)
            } catch (x: Exception) {
                Log.e("Hieper", "Ergebnis der Uhr nicht lesbar", x)
            }
        }
    }
}

package de.hieper.app

import android.content.Context
import android.content.Intent
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class StoreTest {
    private val c: Context get() = RuntimeEnvironment.getApplication()

    // Felder und Typen wie in GlucoDataHandler (ReceiveData.createExtras)
    private fun send(mgdl: Int, rate: Float, time: Long) = GlucoseReceiver().onReceive(c, Intent("glucodata.Minute")
        .putExtra("glucodata.Minute.mgdl", mgdl).putExtra("glucodata.Minute.glucose", mgdl.toFloat())
        .putExtra("glucodata.Minute.Rate", rate).putExtra("glucodata.Minute.Time", time))

    @Test fun `Zuckerwert wird übernommen, alte und unsinnige nicht`() {
        val now = System.currentTimeMillis()
        send(142, 0.4f, now)
        assertEquals(142, Store.glucose(c)!!.mgdl)
        send(90, 0f, now - 60_000)
        send(5000, 0f, now + 1)
        assertEquals(142, Store.glucose(c)!!.mgdl)
        send(97, -1.5f, now + 1000)
        assertEquals(97, JSONObject(Store.json(Store.glucose(c))).getInt("mgdl"))
    }

    @Test fun `Leere Nachricht stürzt nicht ab`() {
        GlucoseReceiver().onReceive(c, Intent("glucodata.Minute"))
        assertNull(Store.glucose(c))
        assertEquals("null", Store.json(null))
    }

    @Test fun `Ergebnisse der Uhr bleiben bis zur Bestätigung, ohne Doppelte`() {
        repeat(2) { Store.addResult(c, JSONObject().put("id", "w1")) }
        Store.addResult(c, JSONObject().put("id", "w2"))
        assertEquals(2, Store.results(c).length())
        Store.ackResults(c, setOf("w1"))
        assertEquals("w2", Store.results(c).getJSONObject(0).getString("id"))
    }

    @Test fun `Empfänger ist für GlucoDataHandler auffindbar`() {
        val found = c.packageManager.queryBroadcastReceivers(Intent("glucodata.Minute"), 0)
        assertTrue(found.any { it.activityInfo.packageName == c.packageName && it.activityInfo.exported })
    }

    @Test fun `Oberfläche ist in der App enthalten`() {
        for (f in listOf("index.html", "app.css", "js/app.js", "js/native.js", "fonts/rubik.woff2")) c.assets.open("www/$f").close()
    }
}

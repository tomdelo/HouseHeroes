package de.hieper.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.webkit.*
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts.*
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import android.content.res.Configuration
import android.graphics.Color
import androidx.webkit.WebViewAssetLoader
import de.hieper.core.Link
import org.json.JSONArray
import org.json.JSONObject

/** Zeigt die Oberfläche aus hieper/ und stellt ihr Bluetooth, Zuckerwert und Uhr bereit. */
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private lateinit var ble: Ble
    private lateinit var frame: FrameLayout
    private var afterPermission: ((Boolean) -> Unit)? = null
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var export: Pair<String, Reply>? = null

    private val askPermissions = registerForActivityResult(RequestMultiplePermissions()) { r ->
        afterPermission?.invoke(r.values.all { it }); afterPermission = null
    }
    private val openFile = registerForActivityResult(OpenDocument()) { uri ->
        fileCallback?.onReceiveValue(if (uri == null) null else arrayOf(uri)); fileCallback = null
    }
    private val saveFile = registerForActivityResult(CreateDocument("application/json")) { uri ->
        val (text, reply) = export ?: return@registerForActivityResult
        export = null
        reply(runCatching {
            if (uri == null) false
            else { contentResolver.openOutputStream(uri, "wt")!!.use { it.write(text.toByteArray()) }; true }
        })
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        ble = Ble(this) { type, json -> emit(type, json.toString()) }
        web = WebView(this)
        // Statusleiste, Navigationsleiste und Tastatur freihalten. Der Rahmen ist nötig, WebView ignoriert Innenabstand.
        frame = FrameLayout(this).apply { addView(web) }
        setContentView(frame)
        val night = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
        getSharedPreferences("look", MODE_PRIVATE).run { if (contains("color") && getBoolean("night", false) == night) paintBars(getInt("color", 0), getBoolean("light", true)) }
        ViewCompat.setOnApplyWindowInsetsListener(frame) { v, insets ->
            val i = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime() or WindowInsetsCompat.Type.displayCutout())
            v.setPadding(i.left, i.top, i.right, i.bottom)
            WindowInsetsCompat.CONSUMED
        }
        val loader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; allowFileAccess = false; allowContentAccess = false }
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = loader.shouldInterceptRequest(r.url)
            // Fremde Adressen nie in der App öffnen, dort gäbe es sonst Zugriff auf die Brücke.
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                if (r.url.host == HOST) return false
                val intent = if (r.url.scheme == "tel") Intent(Intent.ACTION_DIAL, r.url) else Intent(Intent.ACTION_VIEW, r.url)
                runCatching { startActivity(intent) }
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = cb
                openFile.launch(arrayOf("application/json", "text/plain", "application/octet-stream"))
                return true
            }
        }
        web.addJavascriptInterface(Bridge(), "HieperNative")
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("hieperBack()") { if (it != "true") { isEnabled = false; onBackPressedDispatcher.onBackPressed(); isEnabled = true } }
            }
        })
        Store.listener = { type, json -> runOnUiThread { emit(type, json) } }
        web.loadUrl("https://$HOST/assets/www/index.html")
    }

    override fun onDestroy() {
        Store.listener = null
        ble.close()
        web.destroy()
        super.onDestroy()
    }

    /** Färbt den Bereich hinter Status- und Navigationsleiste passend zur Farbwelt. */
    private fun paintBars(color: Int, light: Boolean) {
        frame.setBackgroundColor(color)
        web.setBackgroundColor(color)
        WindowCompat.getInsetsController(window, frame).apply { isAppearanceLightStatusBars = light; isAppearanceLightNavigationBars = light }
    }

    private fun emit(type: String, json: String) {
        if (!isDestroyed) web.evaluateJavascript("window.hieperNative?.event(${JSONObject.quote(type)}, $json)", null)
    }

    private fun withBluetooth(reply: Reply, block: () -> Unit) {
        val need = arrayOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
        if (need.all { checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }) return block()
        afterPermission = { ok -> if (ok) block() else reply(Result.failure(BleError("NotAllowedError", "Ohne die Berechtigung für Geräte in der Nähe geht es nicht."))) }
        askPermissions.launch(need)
    }

    private fun strings(a: JSONArray) = List(a.length()) { a.getString(it) }

    private fun handle(method: String, a: JSONObject, reply: Reply) {
        when (method) {
            "glucose" -> reply(Result.success(Store.glucose(this)?.let { JSONObject(Store.json(it)) }))
            "sync" -> sendToWatch(this, Link.STATE, a.toString()).addOnCompleteListener {
                reply(if (it.isSuccessful) Result.success(true) else Result.failure(it.exception ?: Exception("Uhr nicht erreichbar")))
            }
            "look" -> {
                val color = Color.rgb(a.getInt("r"), a.getInt("g"), a.getInt("b"))
                getSharedPreferences("look", MODE_PRIVATE).edit().putInt("color", color).putBoolean("light", a.getBoolean("light")).putBoolean("night", a.getBoolean("night")).apply()
                paintBars(color, a.getBoolean("light"))
                reply(Result.success(true))
            }
            "share" -> {
                startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, a.getString("text")), null))
                reply(Result.success(true))
            }
            "watchResults" -> reply(Result.success(Store.results(this)))
            "watchAck" -> { Store.ackResults(this, strings(a.getJSONArray("ids")).toSet()); reply(Result.success(true)) }
            "export" -> { export = a.getString("text") to reply; saveFile.launch(a.getString("name")) }
            "bleScan" -> withBluetooth(reply) { ble.scan(strings(a.getJSONArray("names")), strings(a.getJSONArray("services")), reply) }
            "bleConnect" -> ble.connect(a.getString("address"), reply)
            "bleNotify" -> ble.notify(a, reply)
            "bleWrite" -> ble.write(a, reply)
            "bleDisconnect" -> { ble.disconnect(a.getString("address")); reply(Result.success(true)) }
            else -> reply(Result.failure(IllegalArgumentException("Unbekannt: $method")))
        }
    }

    private inner class Bridge {
        @JavascriptInterface fun site(): String = BuildConfig.SITE

        @JavascriptInterface fun call(id: Int, method: String, args: String) = runOnUiThread {
            if (isDestroyed) return@runOnUiThread
            val reply: Reply = { r ->
                val e = r.exceptionOrNull()
                val error = if (e == null) "null" else JSONObject().put("name", (e as? BleError)?.kind ?: "Error").put("message", e.message ?: "Unbekannter Fehler").toString()
                val value = when (val v = r.getOrNull()) { null -> "null"; is String -> JSONObject.quote(v); else -> v.toString() }
                if (!isDestroyed) web.evaluateJavascript("hieperNative.done($id, $error, $value)", null)
            }
            try { handle(method, JSONObject(args), reply) } catch (e: Exception) { reply(Result.failure(e)) }
        }
    }

    private companion object { const val HOST = "appassets.androidplatform.net" }
}

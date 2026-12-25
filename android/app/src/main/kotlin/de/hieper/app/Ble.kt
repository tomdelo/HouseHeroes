package de.hieper.app

import android.annotation.SuppressLint
import android.bluetooth.*
import android.bluetooth.le.*
import android.content.Context
import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

class BleError(val kind: String, message: String) : Exception(message)
typealias Reply = (Result<Any?>) -> Unit

/**
 * Reiner Transport für Bluetooth LE. Was die Bytes bedeuten, weiß hieper/js/devices.js.
 * Alle Methoden laufen auf dem Hauptthread, Antworten ebenso. Berechtigungen prüft MainActivity.
 */
@SuppressLint("MissingPermission")
class Ble(private val context: Context, private val emit: (type: String, json: JSONObject) -> Unit) {
    private val main = Handler(Looper.getMainLooper())
    private val adapter get() = context.getSystemService(BluetoothManager::class.java)?.adapter
    private val links = mutableMapOf<String, Connection>()
    private var stopScan: (() -> Unit)? = null

    fun scan(names: List<String>, services: List<String>, reply: Reply) {
        val scanner = adapter?.takeIf { it.isEnabled }?.bluetoothLeScanner
            ?: return reply(Result.failure(BleError("InvalidStateError", "Bitte Bluetooth einschalten.")))
        stopScan?.invoke()
        var finished = false
        lateinit var callback: ScanCallback
        fun finish(r: Result<Any?>) {
            if (finished) return
            finished = true
            stopScan = null
            runCatching { scanner.stopScan(callback) }
            reply(r)
        }
        callback = object : ScanCallback() {
            override fun onScanResult(type: Int, r: ScanResult) {
                val name = r.scanRecord?.deviceName ?: r.device.name ?: ""
                val offered = r.scanRecord?.serviceUuids.orEmpty().map { it.uuid.toString() }
                if (names.any { name.startsWith(it, ignoreCase = true) } || offered.any { it in services })
                    main.post { finish(Result.success(JSONObject().put("address", r.device.address).put("name", name))) }
            }
            override fun onScanFailed(code: Int) { main.post { finish(Result.failure(BleError("NetworkError", "Suche fehlgeschlagen ($code).")) ) } }
        }
        stopScan = { finish(Result.failure(BleError("AbortError", "Suche abgebrochen."))) }
        scanner.startScan(null, ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), callback)
        main.postDelayed({ finish(Result.failure(BleError("TimeoutError", "Kein passendes Gerät gefunden. Ist es wach und in der Nähe?"))) }, 20_000)
    }

    fun connect(address: String, reply: Reply) {
        links.remove(address)?.close()
        val device = adapter?.getRemoteDevice(address) ?: return reply(Result.failure(BleError("InvalidStateError", "Bluetooth ist aus.")))
        links[address] = Connection(address).also { it.open(device, reply) }
    }

    fun notify(a: JSONObject, reply: Reply) = link(a, reply)?.notify(a, reply)
    fun write(a: JSONObject, reply: Reply) = link(a, reply)?.write(a, reply)
    fun disconnect(address: String) { links.remove(address)?.close() }
    fun close() { stopScan?.invoke(); links.values.toList().forEach { it.close() }; links.clear() }

    private fun link(a: JSONObject, reply: Reply): Connection? = links[a.getString("address")]
        ?: null.also { reply(Result.failure(BleError("NetworkError", "Nicht verbunden."))) }

    private inner class Connection(val address: String) : BluetoothGattCallback() {
        private var gatt: BluetoothGatt? = null
        private var pending: Reply? = null
        private val timeout = Runnable { answer(Result.failure(BleError("NetworkError", "Gerät antwortet nicht."))); drop() }

        fun open(device: BluetoothDevice, reply: Reply) {
            await(reply)
            gatt = device.connectGatt(context, false, this, BluetoothDevice.TRANSPORT_LE)
        }

        /** Merkt sich genau eine laufende Operation, mehr erlaubt Bluetooth nicht. */
        private fun await(reply: Reply): Boolean {
            if (pending != null) { reply(Result.failure(BleError("NetworkError", "Es läuft noch ein Vorgang."))); return false }
            pending = reply
            main.postDelayed(timeout, 15_000)
            return true
        }
        private fun answer(r: Result<Any?>) { main.removeCallbacks(timeout); val p = pending; pending = null; p?.invoke(r) }
        private fun check(status: Int, value: Any? = null) = main.post {
            answer(if (status == BluetoothGatt.GATT_SUCCESS) Result.success(value) else Result.failure(BleError("NetworkError", "Bluetooth-Fehler $status")))
        }
        private fun find(a: JSONObject) = gatt?.getService(UUID.fromString(a.getString("service")))?.getCharacteristic(UUID.fromString(a.getString("characteristic")))

        fun notify(a: JSONObject, reply: Reply) {
            if (!await(reply)) return
            val c = find(a)
            val d = c?.getDescriptor(CCCD)
            if (c == null || d == null || gatt?.setCharacteristicNotification(c, true) != true)
                return answer(Result.failure(BleError("NotSupportedError", "Keine Benachrichtigungen möglich.")))
            val indicate = c.properties and BluetoothGattCharacteristic.PROPERTY_NOTIFY == 0
            val r = gatt!!.writeDescriptor(d, if (indicate) BluetoothGattDescriptor.ENABLE_INDICATION_VALUE else BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE)
            if (r != BluetoothStatusCodes.SUCCESS) answer(Result.failure(BleError("NetworkError", "Bluetooth-Fehler $r")))
        }

        fun write(a: JSONObject, reply: Reply) {
            if (!await(reply)) return
            val c = find(a) ?: return answer(Result.failure(BleError("NotFoundError", "Merkmal fehlt.")))
            val type = if (a.getBoolean("response")) BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT else BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE
            val r = gatt!!.writeCharacteristic(c, a.getString("hex").hexToByteArray(), type)
            if (r != BluetoothStatusCodes.SUCCESS) answer(Result.failure(BleError("NetworkError", "Bluetooth-Fehler $r")))
        }

        fun close() { answer(Result.failure(BleError("AbortError", "Getrennt."))); gatt?.disconnect(); gatt?.close(); gatt = null }
        private fun drop() {
            if (gatt == null) return
            close()
            if (links[address] === this) links.remove(address)
            emit("bleClosed", JSONObject().put("address", address))
        }

        override fun onConnectionStateChange(g: BluetoothGatt, status: Int, state: Int) {
            if (state == BluetoothProfile.STATE_CONNECTED && status == BluetoothGatt.GATT_SUCCESS) g.discoverServices()
            else main.post { answer(Result.failure(BleError("NetworkError", "Verbindung abgebrochen."))); drop() }
        }
        override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
            val services = JSONArray()
            for (s in g.services) {
                val chars = JSONArray()
                for (c in s.characteristics) chars.put(JSONObject().put("uuid", c.uuid.toString())
                    .put("write", c.properties and BluetoothGattCharacteristic.PROPERTY_WRITE != 0))
                services.put(JSONObject().put("uuid", s.uuid.toString()).put("characteristics", chars))
            }
            check(status, JSONObject().put("services", services))
        }
        override fun onDescriptorWrite(g: BluetoothGatt, d: BluetoothGattDescriptor, status: Int) { check(status) }
        override fun onCharacteristicWrite(g: BluetoothGatt, c: BluetoothGattCharacteristic, status: Int) { check(status) }
        override fun onCharacteristicChanged(g: BluetoothGatt, c: BluetoothGattCharacteristic, value: ByteArray) {
            val hex = value.toHexString()
            main.post { emit("ble", JSONObject().put("address", address).put("characteristic", c.uuid.toString()).put("hex", hex)) }
        }
    }

    private companion object { val CCCD: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb") }
}

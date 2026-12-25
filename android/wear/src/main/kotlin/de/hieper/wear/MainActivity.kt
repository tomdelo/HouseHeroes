package de.hieper.wear

import android.Manifest
import android.content.Context
import android.content.SharedPreferences
import android.hardware.*
import android.os.*
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.*
import androidx.activity.result.contract.ActivityResultContracts.RequestPermission
import androidx.compose.runtime.*
import de.hieper.core.*
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Phone.refresh(this)
        setContent { App() }
    }

    @Composable private fun App() {
        var phone by remember { mutableStateOf(Phone.state(this)) }
        var glucose by remember { mutableStateOf(Phone.glucose(this)) }
        DisposableEffect(Unit) {
            val l = SharedPreferences.OnSharedPreferenceChangeListener { _, _ -> phone = Phone.state(this@MainActivity); glucose = Phone.glucose(this@MainActivity) }
            Phone.watch(this@MainActivity, l)
            onDispose { Phone.unwatch(this@MainActivity, l) }
        }
        var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
        LaunchedEffect(Unit) { while (true) { delay(15_000); now = System.currentTimeMillis() } }

        var fight by remember { mutableStateOf<Fight?>(null) }
        var pulse by remember { mutableIntStateOf(0) }
        val permission = rememberLauncherForActivityResult(RequestPermission()) {}
        val f = fight
        val round = f?.step as? Step.Go

        if (round != null) {
            val done by rememberUpdatedState { fight = fight?.roundDone() }
            val count by rememberUpdatedState { fight = fight?.rep() }
            DisposableEffect(round.exercise, f.rounds) {
                window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                val stop = sensors(if (round.exercise.counts) ({ count() }) else null) { pulse = it }
                onDispose { stop(); pulse = 0; window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
            }
            if (round.exercise.seconds) LaunchedEffect(round.exercise, f.rounds) {
                val from = SystemClock.elapsedRealtime()
                while (true) {
                    delay(250)
                    val s = ((SystemClock.elapsedRealtime() - from) / 1000).toInt()
                    fight = fight?.progress(s) ?: break
                    if (s >= round.goal) break
                }
            }
            LaunchedEffect(round.done >= round.goal) { if (round.done >= round.goal) { buzz(400); done() } }
        }
        BackHandler(f != null) { fight = null }

        Screens(
            phone, glucose, now, f, pulse,
            onHieper = { permission.launch(Manifest.permission.BODY_SENSORS); fight = Fight() },
            onChange = { next ->
                if (next.step == Step.Done && f?.step != Step.Done) { Phone.sendResult(this, next.before, next.after, next.rounds, next.squats); buzz(600) }
                fight = next
            },
            onClose = { fight = null },
            gate = { if (phone?.diabetes == true) Sugar.gate(glucose, phone!!.low, phone!!.high, System.currentTimeMillis()) else null },
        )
    }

    private fun buzz(ms: Long) = getSystemService(VibratorManager::class.java)?.defaultVibrator?.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))

    private fun sensors(onRep: (() -> Unit)?, onPulse: (Int) -> Unit): () -> Unit {
        val m = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        val counter = RepCounter()
        val l = object : SensorEventListener {
            override fun onAccuracyChanged(s: Sensor, a: Int) {}
            override fun onSensorChanged(e: SensorEvent) {
                if (e.sensor.type == Sensor.TYPE_HEART_RATE) { if (e.values[0] > 0) onPulse(e.values[0].toInt()) }
                else if (counter.feed(e.values[0], e.values[1], e.values[2], e.timestamp / 1_000_000)) { getSystemService(VibratorManager::class.java)?.defaultVibrator?.vibrate(VibrationEffect.createOneShot(30, 120)); onRep?.invoke() }
            }
        }
        if (onRep != null) m.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)?.let { m.registerListener(l, it, SensorManager.SENSOR_DELAY_GAME) }
        m.getDefaultSensor(Sensor.TYPE_HEART_RATE)?.let { m.registerListener(l, it, SensorManager.SENSOR_DELAY_NORMAL) }
        return { m.unregisterListener(l) }
    }
}

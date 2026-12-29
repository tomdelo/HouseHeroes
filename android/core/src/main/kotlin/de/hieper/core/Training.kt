package de.hieper.core

import kotlin.math.roundToInt
import kotlin.math.sqrt
import kotlin.random.Random

/** Übung für die Uhr. seconds = läuft auf Zeit, sonst Wiederholungen. counts = Uhr zählt selbst mit. */
data class Exercise(
    val id: String, val name: String, val amount: Int, val seconds: Boolean, val hint: String,
    val gentle: Boolean = false, val calm: Boolean = false, val counts: Boolean = false, val squats: Boolean = false,
)

object Training {
    val all = listOf(
        Exercise("squat", "Kniebeugen", 15, false, "Rücken gerade, Arme nach vorn", counts = true, squats = true),
        Exercise("jack", "Hampelmänner", 25, false, "Locker in den Knien landen", counts = true),
        Exercise("box", "Schattenboxen", 60, true, "Deckung hoch und los", gentle = true),
        Exercise("dance", "Tanzen", 90, true, "Lieblingslied an", gentle = true),
        Exercise("calf", "Wadenheben", 25, false, "Oben kurz halten", gentle = true),
        Exercise("walk", "Zügig gehen", 180, true, "Weg vom Kiosk", gentle = true),
        Exercise("sumo", "Sumo-Kniebeugen", 12, false, "Knie nach außen", squats = true),
        Exercise("highknee", "Knie hoch", 30, false, "Knie auf Hüfthöhe"),
        Exercise("sidestep", "Seitschritte", 60, true, "Weiter Schritt, Arme auf", gentle = true),
        Exercise("starstep", "Hampelmann ohne Springen", 20, false, "Schritt zur Seite, Arme hoch", gentle = true),
        Exercise("hook", "Aufwärtshaken", 45, true, "Von unten nach oben", gentle = true),
        Exercise("kick", "Hieper wegkicken", 16, false, "Knie hoch und strecken"),
        Exercise("arms", "Armkreisen", 40, true, "Arme lang, kleine Kreise", gentle = true),
        Exercise("reach", "Hände zur Decke", 20, false, "Kräftig nach oben schieben", gentle = true),
        Exercise("stork", "Storch", 40, true, "Auf einem Bein stehen", gentle = true),
        Exercise("breath", "Lang ausatmen", 90, true, "4 Sekunden ein, 6 aus", gentle = true, calm = true),
        Exercise("sigh", "Tief seufzen", 60, true, "Tief ein, lang ausseufzen", gentle = true, calm = true),
        Exercise("water", "Wasser trinken", 60, true, "Hinsetzen, kleine Schlucke", gentle = true, calm = true),
    )

    fun pick(gentle: Boolean, calm: Boolean, last: String?, random: Random = Random.Default): Exercise {
        val pool = all.filter { if (calm) it.calm else !it.calm && (!gentle || it.gentle) }
        return pool.filter { it.id != last }.random(random)
    }

    fun target(e: Exercise, strength: Int): Int {
        val x = e.amount * (0.7 + strength * 0.1)
        return if (e.seconds) (x / 5).roundToInt() * 5 else x.roundToInt()
    }
}

/** Zählt Auf-und-ab-Bewegungen aus dem Beschleunigungssensor. Gleiches Verfahren wie RepCounter in devices.js. */
class RepCounter(private val threshold: Float = 1.6f, private val minGapMs: Long = 550) {
    private var smooth = Float.NaN
    private var low = false
    private var last = Long.MIN_VALUE / 2

    fun feed(x: Float, y: Float, z: Float, timeMs: Long): Boolean {
        val m = sqrt(x * x + y * y + z * z)
        smooth = if (smooth.isNaN()) m else smooth + 0.25f * (m - smooth)
        if (smooth < G - threshold) low = true
        else if (low && smooth > G + threshold) {
            low = false
            if (timeMs - last >= minGapMs) { last = timeMs; return true }
        }
        return false
    }

    private companion object { const val G = 9.81f }
}

/** Pfade und Felder für den Abgleich zwischen Handy und Uhr. */
object Link {
    const val STATE = "/state"
    const val GLUCOSE = "/glucose"
    const val RESULT = "/result"
    const val JSON = "json"
}

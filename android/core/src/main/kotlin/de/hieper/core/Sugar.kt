package de.hieper.core

/** Ein Sensorwert. rate in mg/dl pro Minute, NaN wenn unbekannt. */
data class Glucose(val mgdl: Int, val rate: Float, val time: Long)

enum class Gate { OK, LOW, HIGH, UNKNOWN }

/** Darf gerade Sport gemacht werden? Dieselbe Regel steht in hieper/js/core.js (sugarGate). */
object Sugar {
    const val MAX_AGE_MS = 10 * 60_000L

    fun gate(g: Glucose?, low: Int, high: Int, now: Long): Gate = when {
        g == null || g.mgdl <= 0 -> Gate.UNKNOWN
        now - g.time > MAX_AGE_MS || g.time - now > 60_000 -> Gate.UNKNOWN
        g.mgdl < low -> Gate.LOW
        g.mgdl > high -> Gate.HIGH
        g.rate.isNaN() -> Gate.UNKNOWN
        g.rate <= -1f -> Gate.LOW
        else -> Gate.OK
    }

    fun arrow(rate: Float): String = when {
        rate.isNaN() -> "?"
        rate <= -2f -> "↓"
        rate <= -1f -> "↘"
        rate < 1f -> "→"
        rate < 2f -> "↗"
        else -> "↑"
    }

    /** Nimmt einen empfangenen Wert nur an, wenn er plausibel und neuer als der bisherige ist. */
    fun accept(old: Glucose?, new: Glucose, now: Long): Boolean =
        new.mgdl in 20..600 && new.time in 1..(now + 60_000) && (old == null || new.time > old.time)
}

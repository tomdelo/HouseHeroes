package de.hieper.core

sealed interface Step {
    data object Strength : Step
    data class Sugar(val gate: Gate) : Step
    data class Ready(val exercise: Exercise, val goal: Int) : Step
    data class Go(val exercise: Exercise, val goal: Int, val done: Int) : Step
    data object After : Step
    data object More : Step
    data object Done : Step
}

/** Ablauf eines Kampfes auf der Uhr. Unveränderlich, jeder Schritt liefert den nächsten Stand. */
data class Fight(
    val step: Step = Step.Strength, val before: Int = 0, val after: Int = 0,
    val rounds: Int = 0, val squats: Int = 0, val last: String? = null,
) {
    /** gate = null heißt: kein Diabetes-Modus. Sonst entscheidet der Zuckerwert vor jeder Runde. */
    fun strength(n: Int, gate: Gate?, gentle: Boolean) = copy(before = n, after = n).nextRound(gate, gentle)
    fun nextRound(gate: Gate?, gentle: Boolean) = if (gate == null) ready(gentle, calm = false) else copy(step = Step.Sugar(gate))

    fun ready(gentle: Boolean, calm: Boolean): Fight {
        val e = Training.pick(gentle, calm, last)
        return copy(step = Step.Ready(e, Training.target(e, after)), last = e.id)
    }
    fun go() = (step as? Step.Ready)?.let { copy(step = Step.Go(it.exercise, it.goal, 0)) } ?: this
    fun rep() = (step as? Step.Go)?.let { progress(it.done + 1) } ?: this
    fun progress(done: Int) = (step as? Step.Go)?.let { copy(step = it.copy(done = minOf(done, it.goal))) } ?: this

    /** Gezählt wird die Runde ab der Hälfte, wie in der Handy-App. */
    fun roundDone(): Fight = (step as? Step.Go)?.let {
        copy(step = Step.After, rounds = rounds + if (it.done * 2 >= it.goal) 1 else 0, squats = squats + if (it.exercise.squats) it.done else 0)
    } ?: this

    fun check(n: Int) = copy(after = n, step = if (n >= 3 && rounds < 3) Step.More else Step.Done)
    fun win() = copy(step = Step.Done)
}

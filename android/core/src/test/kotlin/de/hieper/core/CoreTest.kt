package de.hieper.core

import kotlin.math.PI
import kotlin.math.sin
import kotlin.random.Random
import kotlin.test.*

class CoreTest {
    private val now = 1_000_000_000_000L
    private fun gate(mgdl: Int, rate: Float = 0f, ageMin: Int = 1) =
        Sugar.gate(Glucose(mgdl, rate, now - ageMin * 60_000L), 100, 250, now)

    @Test fun `Sport nur mit frischem stabilem Wert im Bereich`() {
        assertEquals(Gate.OK, gate(140)); assertEquals(Gate.OK, gate(100))
        assertEquals(Gate.LOW, gate(99)); assertEquals(Gate.HIGH, gate(251))
        assertEquals(Gate.LOW, gate(180, -1f))
        assertEquals(Gate.UNKNOWN, gate(140, Float.NaN))
        assertEquals(Gate.UNKNOWN, gate(140, 0f, 11)); assertEquals(Gate.UNKNOWN, gate(140, 0f, -5))
        assertEquals(Gate.UNKNOWN, Sugar.gate(null, 100, 250, now))
    }

    @Test fun `Alte und unplausible Werte werden verworfen`() {
        val old = Glucose(120, 0f, now - 60_000)
        assertTrue(Sugar.accept(old, Glucose(125, 0f, now), now))
        assertFalse(Sugar.accept(old, Glucose(125, 0f, now - 120_000), now))
        assertFalse(Sugar.accept(null, Glucose(0, 0f, now), now))
        assertFalse(Sugar.accept(null, Glucose(120, 0f, now + 3_600_000), now))
    }

    @Test fun `Ruhiger Modus enthält keinen Sport`() {
        repeat(200) {
            assertTrue(Training.pick(gentle = false, calm = true, last = null, random = Random(it)).calm)
            assertTrue(Training.pick(gentle = true, calm = false, last = "box", random = Random(it)).let { e -> e.gentle && !e.calm && e.id != "box" })
        }
    }

    @Test fun `Umfang steigt mit der Stärke`() = Training.all.forEach { assertTrue(Training.target(it, 5) > Training.target(it, 1)) }

    @Test fun `Zählt zehn Kniebeugen und keine Ruhe`() {
        val c = RepCounter()
        var n = 0
        for (t in 0L until 5000 step 20) if (c.feed(0.1f, 0f, 9.81f + 0.3f * sin(t.toFloat()), t)) n++
        assertEquals(0, n)
        for (t in 0L until 20000 step 20) if (c.feed(0f, 0f, 9.81f - 4f * sin(t / 2000.0 * 2 * PI).toFloat(), 5000 + t)) n++
        assertEquals(10, n)
    }
}

class FightTest {
    @Test fun `Ablauf mit zwei Runden`() {
        var f = Fight().strength(4, null, gentle = false)
        assertTrue(f.step is Step.Ready)
        f = f.go()
        val goal = (f.step as Step.Go).goal
        repeat(goal + 5) { f = f.rep() }
        assertEquals(goal, (f.step as Step.Go).done)
        f = f.roundDone().check(3)
        assertEquals(Step.More, f.step)
        f = f.nextRound(null, false).go().roundDone().check(1)
        assertEquals(Step.Done, f.step)
        assertEquals(1, f.rounds) // zweite Runde sofort abgebrochen, zählt nicht
        assertEquals(4 to 1, f.before to f.after)
    }

    @Test fun `Im Diabetes-Modus kommt vor jeder Runde der Zucker`() {
        assertEquals(Step.Sugar(Gate.LOW), Fight().strength(5, Gate.LOW, false).step)
        assertEquals(Step.Sugar(Gate.OK), Fight(step = Step.More, after = 3, rounds = 1).nextRound(Gate.OK, false).step)
        assertTrue((Fight(after = 5).ready(false, calm = true).step as Step.Ready).exercise.calm)
    }
}

class DemoTest {
    private val demo = Demo.parse("100\nRunter\tl ff0000 4 0 0 10 10;c 00ff00 0 0 5\nHoch\tl ff0000 4 0 0 20 10;c 00ff00 90 0 5\n")

    @Test fun `Zwischen zwei Bildern wird weich überblendet, Sprünge nicht`() {
        val s = demo.at(50)
        assertEquals(15f, s[0].v[3]); assertEquals(0f, s[1].v[0])
        assertEquals(0xFFFF0000.toInt(), s[0].color)
        assertEquals("Hoch", demo.caption(150)); assertEquals("Runter", demo.caption(200))
    }
}

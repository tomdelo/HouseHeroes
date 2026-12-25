package de.hieper.wear

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import androidx.activity.ComponentActivity
import androidx.compose.runtime.*
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import de.hieper.core.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w192dp-h192dp-round-watch-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ScreensTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private val now = System.currentTimeMillis()
    private val phone = PhoneState(now - 9 * 86_400_000L, now - 9 * 86_400_000L, 420, false, true, 100, 250)
    private var fight by mutableStateOf<Fight?>(null)
    private var glucose by mutableStateOf<Glucose?>(Glucose(142, 0.2f, now - 120_000))

    private fun show(p: PhoneState? = phone) = rule.setContent {
        Screens(p, glucose, now, fight, 118, { fight = Fight() }, { fight = it }, { fight = null },
            { if (p?.diabetes == true) Sugar.gate(glucose, p.low, p.high, now) else null })
    }

    /** Bilder landen in wear/build/screens zum Anschauen. */
    private fun shot(name: String) {
        rule.waitForIdle()
        val v = rule.activity.window.decorView
        val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
        rule.runOnUiThread { v.draw(Canvas(b)) }
        File("build/screens").mkdirs()
        File("build/screens/$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
    private fun tap(text: String) = rule.onNodeWithText(text).performScrollTo().performClick()

    @Test fun `Ganzer Kampf mit gutem Wert`() {
        show(); shot("1-start")
        rule.onNodeWithText("142 →").assertExists()
        tap("Hieper!"); shot("2-staerke")
        rule.onNodeWithContentDescription("Stärke 4 von 5").performScrollTo().performClick()
        shot("3-zucker"); tap("Los"); shot("4-uebung"); tap("Start"); shot("5-los")
        rule.onNodeWithText("Puls 118").assertExists()
        tap("Fertig"); shot("6-danach")
        rule.onNodeWithContentDescription("Stärke 1 von 5").performScrollTo().performClick()
        shot("7-besiegt")
        rule.onNodeWithText("Besiegt!").assertExists()
    }

    @Test fun `Bei fallendem Zucker führt kein Weg zum Sport`() {
        glucose = Glucose(150, -1.6f, now - 60_000)
        show(); tap("Hieper!")
        rule.onNodeWithContentDescription("Stärke 5 von 5").performScrollTo().performClick()
        shot("8-niedrig")
        rule.onNodeWithText("Los").assertDoesNotExist()
        tap("Ruhig weiter")
        assertTrue((fight!!.step as Step.Ready).exercise.calm)
    }

    @Test fun `Alter Wert wird nicht angezeigt`() {
        glucose = Glucose(142, 0f, now - 16 * 60_000)
        show(); shot("9-alt")
        rule.onNodeWithText("142", substring = true).assertDoesNotExist()
        rule.onNodeWithText("Zuckerwert zu alt").assertExists()
    }

    @Test fun `Jede Übung der Uhr hat eine Vorführung`() {
        val assets = rule.activity.assets
        for (e in Training.all) {
            val demo = Demo.parse(assets.open("moves/${e.id}.txt").bufferedReader().use { it.readText() })
            for (t in 0L..20_000L step 170) assertTrue(e.id, demo.caption(t).isNotBlank())
            val sheet = assets.open("moves/${e.id}.webp").use { BitmapFactory.decodeStream(it) }
            assertEquals(e.id, 0, sheet.width % demo.columns + sheet.height % demo.rows)
            assertTrue(e.id, demo.size > 10)
        }
        fight = Fight(step = Step.Ready(Training.all.first { it.id == "breath" }, 90), after = 3)
        show(); shot("10-atmen")
        fight = Fight(step = Step.Go(Training.all.first { it.id == "jack" }, 25, 7), after = 3)
        shot("11-hampelmann")
    }

    @Test fun `Uhr trägt die Farbwelt vom Handy`() {
        val css = File("../../hieper/app.css").readText()
        for ((name, look) in Looks) {
            val block = css.substringAfter("[data-look=$name]{").substringBefore("}")
            fun has(key: String, c: androidx.compose.ui.graphics.Color) {
                val hex = Regex("--$key:(?:light-dark\\()?#([0-9a-f]+)").find(block)!!.groupValues[1].let { if (it.length == 3) it.map { x -> "$x$x" }.joinToString("") else it }
                assertEquals("$name $key", hex, "%06x".format(c.toArgb() and 0xFFFFFF))
            }
            has("field", look.field); has("on-field", look.ink); has("act", look.act); has("on-act", look.onAct); has("dark", look.dark)
        }
        var p by mutableStateOf(phone)
        fight = Fight(step = Step.Go(Training.all.first { it.id == "jack" }, 25, 7), after = 3)
        rule.setContent { Screens(p, null, now, fight, 0, {}, {}, {}, { null }) }
        for (name in Looks.keys) { p = phone.copy(look = name); shot("look-$name") }
    }

    @Test fun `Ohne Handy kommt ein Hinweis`() { show(null); rule.onNodeWithText("Hieper!").assertDoesNotExist() }
}

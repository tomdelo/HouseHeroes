package de.hieper.wear

import androidx.compose.animation.core.withInfiniteAnimationFrameMillis
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.*
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.foundation.Image
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.wear.compose.material3.*
import de.hieper.core.*

/** Dieselben Farbwelten wie in hieper/app.css. */
data class Look(val field: Color, val ink: Color, val act: Color, val onAct: Color, val dark: Color)
private fun look(field: Long, ink: Long, act: Long, onAct: Long, dark: Long) = Look(Color(field), Color(ink), Color(act), Color(onAct), Color(dark))
private val Koralle = look(0xFFFF6B57, 0xFF2B1230, 0xFFE6FF3D, 0xFF2B1230, 0xFF2B1230)
val Looks = mapOf(
    "koralle" to Koralle,
    "polarlicht" to look(0xFF5B2BFF, 0xFFFFFFFF, 0xFF4DFFB0, 0xFF0C2B3A, 0xFF1B1046),
    "flamingo" to look(0xFFFF72C0, 0xFF3D0A35, 0xFFFFF23A, 0xFF3D0A35, 0xFF3D0A35),
    "lagune" to look(0xFF14DCCB, 0xFF04303A, 0xFFFFC21A, 0xFF04303A, 0xFF04303A),
    "safran" to look(0xFFFFB200, 0xFF3A0D2C, 0xFFFF56A6, 0xFF3A0D2C, 0xFF3A0D2C),
)
private val LocalLook = staticCompositionLocalOf { Koralle }
private val Smoke = Color(0xFFF4EEF8)

@Composable fun Screens(
    phone: PhoneState?, glucose: Glucose?, now: Long, fight: Fight?, pulse: Int,
    onHieper: () -> Unit, onChange: (Fight) -> Unit, onClose: () -> Unit, gate: () -> Gate?,
) {
    val gentle = phone?.gentle == true
    val look = Looks[phone?.look] ?: Koralle
    val ground = if (fight == null) Color.Black else look.field
    val ink = if (fight == null) Color.White else look.ink
    MaterialTheme {
        CompositionLocalProvider(LocalContentColor provides ink, LocalLook provides look) {
            Box(Modifier.fillMaxSize().background(ground)) {
                Column(
                    Modifier.fillMaxSize().verticalScroll(key(fight?.step?.let { it::class }) { rememberScrollState() }).padding(horizontal = 22.dp, vertical = 26.dp),
                    Arrangement.spacedBy(6.dp, Alignment.CenterVertically), Alignment.CenterHorizontally,
                ) {
                    when (val s = fight?.step) {
                        null -> Home(phone, glucose, now, onHieper)
                        Step.Strength -> { Title("Wie stark?"); Numbers { onChange(fight.strength(it, gate(), gentle)) } }
                        is Step.Sugar -> SugarStep(s.gate, glucose, now) { calm -> onChange(fight.ready(gentle, calm)) }
                        is Step.Ready -> {
                            Coach(s.exercise, 80.dp, caption = false)
                            Title("${s.goal} ${if (s.exercise.seconds) "Sek." else "Mal"} ${s.exercise.name}", 16)
                            Pill("Start") { onChange(fight.go()) }
                            Body(s.exercise.hint)
                        }
                        is Step.Go -> {
                            Coach(s.exercise, 82.dp, caption = s.exercise.calm)
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                Hieper(1f - 0.5f * s.done / s.goal, Modifier.size(34.dp))
                                Title("${s.goal - s.done}", 40)
                            }
                            Body(if (pulse > 0) "Puls $pulse" else if (s.exercise.seconds) "Sekunden" else "noch")
                            if (!s.exercise.seconds) Pill("+1") { onChange(fight.rep()) }
                            Quiet("Fertig") { onChange(fight.roundDone()) }
                        }
                        Step.After -> { Title("Und jetzt?"); Numbers { onChange(fight.check(it)) } }
                        Step.More -> {
                            Title("Er wackelt.")
                            Pill("Noch eine Runde") { onChange(fight.nextRound(gate(), gentle)) }
                            Quiet("Hab ihn im Griff") { onChange(fight.win()) }
                        }
                        Step.Done -> {
                            Hieper(1f, Modifier.size(64.dp), R.drawable.hieper_sleep); Title("Besiegt!")
                            Body("+${10 + 5 * minOf(fight.rounds, 3)} Punkte")
                            Pill("Weiter", onClose)
                        }
                    }
                }
            }
        }
    }
}

@Composable private fun Home(phone: PhoneState?, g: Glucose?, now: Long, onHieper: () -> Unit) {
    if (phone == null) { Title("Hieper"); Body("Öffne einmal die App auf dem Handy, dann verbindet sich die Uhr."); return }
    if (phone.diabetes) SugarLine(g, now)
    val ms = if (now < phone.quitAt) phone.quitAt - now else now - phone.since
    val h = ms / 3_600_000
    Title((if (h >= 48) "${h / 24} Tage" else if (h >= 1) "$h Std." else "${ms / 60_000} Min.") + if (now < phone.quitAt) " bis Stopp" else " rauchfrei", 17)
    Pill("Hieper!", onHieper)
    Body("${phone.points} Punkte")
}

/** Alte Werte werden nie wie aktuelle gezeigt. */
@Composable private fun SugarLine(g: Glucose?, now: Long) {
    val age = if (g == null) Long.MAX_VALUE else (now - g.time) / 60_000
    if (g == null || age > 15) { Body(if (g == null) "Kein Zuckerwert" else "Zuckerwert zu alt"); return }
    Text("${g.mgdl} ${Sugar.arrow(g.rate)}", fontSize = 24.sp, fontWeight = FontWeight.Bold)
    Body("mg/dl, vor ${maxOf(0, age)} Min.")
}

@Composable private fun SugarStep(gate: Gate, g: Glucose?, now: Long, next: (calm: Boolean) -> Unit) {
    if (gate != Gate.UNKNOWN) SugarLine(g, now)
    when (gate) {
        Gate.OK -> { Body("Passt für Sport."); Pill("Los") { next(false) }; Quiet("Fühlt sich nicht gut an") { next(true) } }
        Gate.LOW -> { Title("Kein Sport.", 20); Body("Behandle den Wert wie mit deinem Diabetesteam besprochen."); Quiet("Ruhig weiter") { next(true) } }
        Gate.HIGH -> { Title("Kein Sport.", 20); Body("Wert prüfen, falls nötig Ketone. Mit Pumpe auch Pumpe und Katheter."); Quiet("Ruhig weiter") { next(true) } }
        Gate.UNKNOWN -> { Title("Kein frischer Wert", 18); Body("Schau in die Libre-App."); Quiet("Ohne Sport weiter") { next(true) }; Quiet("Wert ist stabil und gut") { next(false) } }
    }
}

/** Macht die Übung vor. Die Bilder kommen aus hieper/js/figure.js, siehe hieper/tools/export-wear.mjs. */
@Composable private fun Coach(e: Exercise, height: Dp, caption: Boolean) {
    val assets = LocalContext.current.assets
    val demo = remember(e.id) { Demo.parse(assets.open("moves/${e.id}.txt").bufferedReader().use { it.readText() }) }
    var t by remember(e.id) { mutableLongStateOf(0L) }
    LaunchedEffect(e.id) { val from = withInfiniteAnimationFrameMillis { it }; while (true) withInfiniteAnimationFrameMillis { t = it - from } }
    Canvas(Modifier.size(height * 240f / 215f, height).clip(RoundedCornerShape(22.dp)).background(Smoke).semantics { contentDescription = "Vorführung ${e.name}. ${e.hint}" }) {
        val k = size.height / 215f
        for (s in demo.at(t)) {
            val color = Color(s.color)
            val v = s.v
            if (s.type == 'c') { drawCircle(color, v[2] * k, Offset(v[0] * k, v[1] * k)); continue }
            val from = if (s.type == 'l') 1 else 0
            val path = Path().apply {
                moveTo(v[from] * k, v[from + 1] * k)
                if (s.type == 's') { // weich durch alle Punkte, wie paint() in figure.js
                    val n = v.size / 2
                    fun x(i: Int) = v[(i + n) % n * 2] * k
                    fun y(i: Int) = v[(i + n) % n * 2 + 1] * k
                    for (i in 0 until n) cubicTo(
                        x(i) + (x(i + 1) - x(i - 1)) / 6, y(i) + (y(i + 1) - y(i - 1)) / 6,
                        x(i + 1) - (x(i + 2) - x(i)) / 6, y(i + 1) - (y(i + 2) - y(i)) / 6, x(i + 1), y(i + 1),
                    )
                    return@apply
                }
                for (i in from + 2 until v.size step 2) lineTo(v[i] * k, v[i + 1] * k)
            }
            if (s.type == 'l') drawPath(path, color, style = Stroke(v[0] * k, cap = StrokeCap.Round, join = StrokeJoin.Round)) else drawPath(path, color)
        }
    }
    val text by remember(e.id) { derivedStateOf { demo.caption(t) } }
    if (caption) Body(text)
}

@Composable private fun Title(t: String, size: Int = 22) = Text(t, fontSize = size.sp, lineHeight = size.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center)
@Composable private fun Body(t: String) = Text(t, fontSize = 14.sp, lineHeight = 17.sp, textAlign = TextAlign.Center)

/** Gibt beim Drücken nach und wabbelt beim Loslassen, wie press.js auf dem Handy. */
@Composable private fun Gummi(onClick: () -> Unit, colors: ButtonColors, content: @Composable RowScope.() -> Unit) {
    val touch = remember { MutableInteractionSource() }
    val down by touch.collectIsPressedAsState()
    val flat by animateFloatAsState(if (down) 1f else 0f, if (down) tween(80) else spring(0.28f, 420f), label = "gummi")
    Button(onClick, Modifier.fillMaxWidth().graphicsLayer { scaleX = 1 + 0.05f * flat; scaleY = 1 - 0.15f * flat; transformOrigin = TransformOrigin(0.5f, 1f) }, colors = colors, interactionSource = touch, content = content)
}
@Composable private fun Pill(t: String, onClick: () -> Unit) = Gummi(onClick, ButtonDefaults.buttonColors(containerColor = LocalLook.current.act, contentColor = LocalLook.current.onAct)) {
    Text(t, Modifier.fillMaxWidth(), fontSize = 18.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center)
}
@Composable private fun Quiet(t: String, onClick: () -> Unit) = Gummi(onClick, ButtonDefaults.buttonColors(containerColor = LocalLook.current.dark, contentColor = Color.White)) {
    Text(t, Modifier.fillMaxWidth(), fontSize = 14.sp, textAlign = TextAlign.Center)
}

@Composable private fun Numbers(onPick: (Int) -> Unit) {
    for (row in listOf(1..3, 4..5)) Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        for (n in row) Box(Modifier.size(45.dp).clip(CircleShape).background(LocalLook.current.dark).clickable { onPick(n) }.semantics { role = Role.Button; contentDescription = "Stärke $n von 5" }, Alignment.Center) {
            Text("$n", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable private fun Hieper(size: Float, modifier: Modifier, image: Int = R.drawable.hieper_angry) = Image(
    painterResource(image), null, modifier.graphicsLayer { scaleX = size; scaleY = size; transformOrigin = TransformOrigin(0.5f, 1f) },
)

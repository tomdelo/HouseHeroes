package de.hieper.wear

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
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.*
import androidx.wear.compose.material3.*
import de.hieper.core.*

private val Coral = Color(0xFFFF6B57)
private val Lime = Color(0xFFE6FF4F)
private val Dark = Color(0xFF2B1230)
private val Smoke = Color(0xFFF4EEF8)

@Composable fun Screens(
    phone: PhoneState?, glucose: Glucose?, now: Long, fight: Fight?, pulse: Int,
    onHieper: () -> Unit, onChange: (Fight) -> Unit, onClose: () -> Unit, gate: () -> Gate?,
) {
    val gentle = phone?.gentle == true
    val ground = if (fight == null) Color.Black else Coral
    val ink = if (fight == null) Color.White else Dark
    MaterialTheme {
        CompositionLocalProvider(LocalContentColor provides ink) {
            Box(Modifier.fillMaxSize().background(ground)) {
                Column(
                    Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 22.dp, vertical = 26.dp),
                    Arrangement.spacedBy(6.dp, Alignment.CenterVertically), Alignment.CenterHorizontally,
                ) {
                    when (val s = fight?.step) {
                        null -> Home(phone, glucose, now, onHieper)
                        Step.Strength -> { Title("Wie stark?"); Numbers { onChange(fight.strength(it, gate(), gentle)) } }
                        is Step.Sugar -> SugarStep(s.gate, glucose, now) { calm -> onChange(fight.ready(gentle, calm)) }
                        is Step.Ready -> {
                            Title("${s.goal} ${if (s.exercise.seconds) "Sek." else "Mal"}")
                            Title(s.exercise.name, 18); Body(s.exercise.hint)
                            Pill("Start") { onChange(fight.go()) }
                        }
                        is Step.Go -> {
                            Body(s.exercise.name)
                            Hieper(1f - 0.5f * s.done / s.goal, Modifier.size(52.dp))
                            Title("${s.goal - s.done}", 44)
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
                            Hieper(0.6f, Modifier.size(56.dp)); Title("Besiegt!")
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
        Gate.HIGH -> { Title("Kein Sport.", 20); Body("Wert prüfen, falls nötig Ketone."); Quiet("Ruhig weiter") { next(true) } }
        Gate.UNKNOWN -> { Title("Kein frischer Wert", 18); Body("Schau in die Libre-App."); Quiet("Ohne Sport weiter") { next(true) }; Quiet("Wert ist stabil und gut") { next(false) } }
    }
}

@Composable private fun Title(t: String, size: Int = 22) = Text(t, fontSize = size.sp, lineHeight = size.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center)
@Composable private fun Body(t: String) = Text(t, fontSize = 14.sp, lineHeight = 17.sp, textAlign = TextAlign.Center)

@Composable private fun Pill(t: String, onClick: () -> Unit) = Button(onClick, Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = Lime, contentColor = Dark)) {
    Text(t, Modifier.fillMaxWidth(), fontSize = 18.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center)
}
@Composable private fun Quiet(t: String, onClick: () -> Unit) = Button(onClick, Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = Dark, contentColor = Color.White)) {
    Text(t, Modifier.fillMaxWidth(), fontSize = 14.sp, textAlign = TextAlign.Center)
}

@Composable private fun Numbers(onPick: (Int) -> Unit) {
    for (row in listOf(1..3, 4..5)) Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        for (n in row) Box(Modifier.size(45.dp).clip(CircleShape).background(Dark).clickable { onPick(n) }.semantics { role = Role.Button; contentDescription = "Stärke $n von 5" }, Alignment.Center) {
            Text("$n", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable private fun Hieper(size: Float, modifier: Modifier) = Canvas(modifier) {
    val u = this.size.minDimension / 200f
    drawContext.transform.scale(size, size, Offset(center.x, this.size.height))
    for ((x, y, r) in listOf(Triple(100, 118, 58), Triple(56, 128, 36), Triple(146, 126, 38), Triple(70, 82, 36), Triple(128, 78, 40), Triple(100, 58, 30), Triple(84, 150, 34), Triple(124, 150, 32)))
        drawCircle(Smoke, r * u, Offset(x * u, y * u))
    for (x in listOf(80, 120)) { drawCircle(Color(0xFFFFE14D), 11 * u, Offset(x * u, 108 * u)); drawCircle(Dark, 5 * u, Offset(x * u, 110 * u)) }
    drawLine(Dark, Offset(64 * u, 86 * u), Offset(90 * u, 98 * u), 7 * u, StrokeCap.Round)
    drawLine(Dark, Offset(136 * u, 86 * u), Offset(110 * u, 98 * u), 7 * u, StrokeCap.Round)
    drawArc(Dark, 200f, 140f, false, Offset(80 * u, 130 * u), androidx.compose.ui.geometry.Size(40 * u, 26 * u), style = Stroke(7 * u, cap = StrokeCap.Round))
}

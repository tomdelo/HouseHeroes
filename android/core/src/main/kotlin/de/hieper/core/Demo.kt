package de.hieper.core

/** Vorführung einer Übung: Zeitplan und Ansagen zu einem Bilderbogen, erzeugt von hieper/tools/export-wear.mjs. */
class Demo(private val stepMs: Long, val columns: Int, private val captions: List<String>) {
    val size get() = captions.size
    val rows get() = (size + columns - 1) / columns
    fun index(t: Long) = ((t / stepMs) % size).toInt()
    fun caption(t: Long) = captions[index(t)]

    companion object {
        fun parse(text: String): Demo {
            val lines = text.trimEnd().lines()
            val (step, columns) = lines[0].split(' ')
            return Demo(step.toLong(), columns.toInt(), lines.drop(1))
        }
    }
}

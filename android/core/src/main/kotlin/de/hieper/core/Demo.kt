package de.hieper.core

import kotlin.math.abs

/** Form einer Vorführung: l = Linie (Breite, x, y, ...), c = Kreis (x, y, Radius), p = Fläche, s = weiche Fläche (x, y, ...). */
class Shape(val type: Char, val color: Int, val v: FloatArray)

/** Vorführung einer Übung als Bilderfolge, erzeugt von hieper/tools/export-wear.mjs. */
class Demo(private val stepMs: Long, private val captions: List<String>, private val frames: List<List<Shape>>) {
    private fun index(t: Long) = ((t / stepMs) % frames.size).toInt()
    fun caption(t: Long) = captions[index(t)]

    /** Blendet zwischen zwei Bildern über. Was weit springt, etwa durchlaufender Boden, wird nicht überblendet. */
    fun at(t: Long): List<Shape> {
        val a = frames[index(t)]
        val b = frames[(index(t) + 1) % frames.size]
        if (a.size != b.size) return a
        val k = (t % stepMs).toFloat() / stepMs
        return a.indices.map { i ->
            val p = a[i]; val q = b[i]
            if (p.type != q.type || p.color != q.color || p.v.size != q.v.size || p.v.indices.any { abs(p.v[it] - q.v[it]) > MAX_JUMP }) p
            else Shape(p.type, p.color, FloatArray(p.v.size) { p.v[it] + (q.v[it] - p.v[it]) * k })
        }
    }

    companion object {
        private const val MAX_JUMP = 34f

        fun parse(text: String): Demo {
            val lines = text.trimEnd().lines()
            val rows = lines.drop(1).map { it.split('\t') }
            return Demo(lines[0].toLong(), rows.map { it[0] }, rows.map { row ->
                row[1].split(';').map { s ->
                    val f = s.split(' ')
                    Shape(f[0][0], (0xFF000000 or f[1].toLong(16)).toInt(), FloatArray(f.size - 2) { f[it + 2].toFloat() })
                }
            })
        }
    }
}

package com.getinfinitary.kit

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.withTimeout
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.IOException

/**
 * What a card's button menus last read (docs/ios.md, "The rows a card's menu keeps"), as the iPhone's
 * `PhoneMenuReadsTests` checks it. The ask, made of the computer's window: "right now the dropdown next to 'approve and
 * build' seems to reload every single time i click it. why don't we cache it per card, so if i need to adjust several
 * settings in a row, i don't need to wait for the reload every single time?", which the phones follow by these rules:
 *
 * 1. A menu opened again shows the rows it last read about the picked computer at once.
 * 2. The models shown were read for the computer picked now, never for another.
 * 3. A row drawn since the menu opened does not change until it closes.
 * 4. A menu opens on the answer to the newest reading answered, whatever order the answers came in.
 * 5. A reading that fails takes no row away.
 * 6. The rows leave with the card, and an answer that comes later fills nothing.
 */
class PhoneMenuReadsTest {
    private enum class Outcome { Waits, Rows, Nothing, Failed }

    private class Reading(val computer: String) {
        var outcome = Outcome.Waits
        /** Its card left since it was asked for. */
        var gone = false
        val answer = CompletableDeferred<JsonElement>()

        fun land(number: Int, outcome: Outcome) {
            this.outcome = outcome
            when (outcome) {
                Outcome.Rows -> answer.complete(answered(number))
                Outcome.Nothing -> answer.complete(json(mapOf("ok" to false, "reason" to "no-menu")))
                Outcome.Waits, Outcome.Failed -> answer.completeExceptionally(IOException("link lost"))
            }
        }
    }

    /** What a menu shows: the number of the reading each part came from, or why it has none. */
    private data class Shown(val computer: String, val models: String, val others: String?)

    /** One phone and its computer, stepped as a person and the link would. */
    private class World {
        val readings = mutableListOf<Reading>()
        var computer = ""
            private set
        var open = false
            private set
        private val drafts = drafts()
        private var drawing = PhoneMenuDrawing()
        private var openings = 1

        init { drafts.cards(listOf(card("plan", "1"))) }

        private val reader: PhoneMenuReader
            get() {
                val about = computer
                return drafts.menus.reader("plan", "approve", about) { Reading(about).also { readings += it }.answer.await() }
            }

        fun draw(): Shown {
            val view = drawing.draw(reader.view())
            val models = when (val read = view.read) {
                null -> "waits"
                is PhoneMenuView.Read.Failed -> "failed"
                is PhoneMenuView.Read.Answered -> if (read.said["ok"].flag) read.said["models"].list.first()["key"].text.orEmpty() else "nothing"
            }
            return Shown(view.about, models, view.latest["computers"].list.firstOrNull()["id"].text)
        }

        /** Every step that can come next. */
        val next: List<String>
            get() = listOf(if (open) "close" else "open", "pick another computer", "another screen picks a computer", "the card leaves") +
                readings.indices.filter { readings[it].outcome == Outcome.Waits }.flatMap { index ->
                    listOf(Outcome.Rows, Outcome.Nothing, Outcome.Failed).map { "reading ${index + 1}: $it" }
                }

        fun take(step: String) {
            when (step) {
                "open" -> { open = true; drawing = PhoneMenuDrawing(); reader.ask() }
                "close" -> open = false
                "pick another computer", "another screen picks a computer" -> {
                    if (step == "pick another computer") open = false
                    computer = if (computer.isEmpty()) "mini" else ""
                    reader.follow()
                }
                "the card leaves" -> {
                    open = false
                    computer = ""
                    openings += 1
                    drafts.cards(listOf(card("plan", "$openings")))
                    readings.forEach { it.gone = true }
                }
                else -> {
                    val (number, outcome) = step.removePrefix("reading ").split(": ")
                    readings[number.toInt() - 1].land(number.toInt(), Outcome.valueOf(outcome))
                }
            }
        }
    }

    private companion object {
        /** An answer that names the reading that brought it, so what is drawn says where it came from. */
        fun answered(number: Int) = json(mapOf("ok" to true, "merging" to true,
            "computers" to listOf(mapOf("id" to "$number", "name" to "Mac mini")),
            "models" to listOf(mapOf("key" to "$number", "name" to "Opus 5.6", "level" to "high"))))

        fun card(id: String, opening: String) =
            PhoneCard.read(json(mapOf("id" to id, "lifecycleId" to opening, "title" to "Plan", "author" to "crewmate",
                "body" to "<p>Two parts.</p>", "actions" to emptyList<Any>())))

        /** Unconfined, so a reading is under way as soon as it is asked for and lands as its answer comes. */
        fun drafts() = PhoneCardDrafts(send = { _, _ -> JsonNull }, canSend = { false }, later = { PhoneDraftTimer {} }, scope = CoroutineScope(Dispatchers.Unconfined))
    }

    /** What the rules let the menu show after these readings, [before] being what it drew since it opened. */
    private fun allowed(readings: List<Reading>, computer: String, before: Shown?): Shown {
        fun newest(counts: (Reading) -> Boolean) = readings.indexOfLast { !it.gone && counts(it) }.takeIf { it >= 0 }
        fun answered(about: String) = newest { it.computer == about && (it.outcome == Outcome.Rows || it.outcome == Outcome.Nothing) }
        val last = answered(computer)
        val asked = newest { it.computer == computer }
        val models = when {
            last != null && readings[last].outcome == Outcome.Rows -> "${last + 1}"
            asked == null || readings[asked].outcome == Outcome.Waits -> "waits"
            else -> if (last == null) "failed" else "nothing"
        }
        val stood = before?.takeIf { it.computer == computer && it.models.toIntOrNull() != null }
        val others = listOf("", "mini").mapNotNull(::answered).filter { readings[it].outcome == Outcome.Rows }.maxOrNull()
        return Shown(computer, stood?.models ?: models, before?.others ?: others?.let { "${it + 1}" })
    }

    /**
     * Formal verification, bounded check (the six rules above): every order of up to six steps of one person, another
     * screen and one computer, on the reads each menu uses and the drawing each opening does. Not reached: the menus' own
     * composables, which `CardChoicesTest` and the journeys drive, a third computer and a second card.
     */
    @Test fun everyOrderOfStepsKeepsTheRowsByTheRules() {
        var orders = 0
        var atOnce = 0
        var stoodStill = 0
        val paths = ArrayDeque(listOf(emptyList<String>()))
        while (paths.isNotEmpty()) {
            val path = paths.removeLast()
            val world = World()
            var before: Shown? = null
            for ((index, step) in path.withIndex()) {
                world.take(step)
                if (!world.open || step == "open") before = null
                if (!world.open) continue
                val shown = world.draw()
                // Only the last step is new: a shorter order already checked the ones before it.
                if (index == path.lastIndex) {
                    val expected = allowed(world.readings, world.computer, before)
                    assertEquals(path.joinToString(), expected, shown)
                    if (step == "open" && shown.models.toIntOrNull() != null) atOnce += 1
                    if (allowed(world.readings, world.computer, null) != expected) stoodStill += 1
                }
                before = shown
            }
            orders += 1
            if (path.size < 6) paths += world.next.map { path + it }
        }
        // The walk is not empty where it matters: openings found rows, and rows stood still under a changed answer.
        assertTrue("$orders orders", orders > 10_000)
        assertTrue("$atOnce openings at once", atOnce > 100)
        assertTrue("$stoodStill times rows stood still", stoodStill > 100)
    }

    /**
     * A revision of the card keeps its rows, and another card's stay when it leaves. A request that ran out of time counts
     * as failed: the menu says so instead of reading for good.
     */
    @Test fun aRevisionKeepsTheRowsAndATimeoutIsAFailure() {
        val drafts = drafts()
        drafts.cards(listOf(card("plan", "1"), card("other", "1")))
        val plan = drafts.menus.reader("plan", "approve") { answered(7) }
        plan.ask()
        drafts.cards(listOf(card("plan", "1")))
        assertEquals(answered(7), plan.view().rows)

        val late = CompletableDeferred<TimeoutCancellationException>()
        val critique = drafts.menus.reader("plan", "critique") { throw late.await() }
        critique.ask()
        assertNull(critique.view().read)
        late.complete(timeout())
        assertTrue(critique.view().read is PhoneMenuView.Read.Failed)
    }

    private fun timeout(): TimeoutCancellationException = kotlinx.coroutines.runBlocking {
        try { withTimeout(1) { kotlinx.coroutines.awaitCancellation() } } catch (caught: TimeoutCancellationException) { caught }
    }
}

package com.getinfinitary.kit

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonElement
import kotlin.coroutines.coroutineContext

/** One button's menu on one card. */
internal data class PhoneMenuKey(val card: String, val button: String)

internal data class PhoneMenuAnswer(val asked: Int, val said: JsonElement)

internal data class PhoneMenuReading(
    /** The newest time it was asked for, and whether that reading is still under way. */
    val asked: Int,
    val pending: Boolean = true,
    /** The computer's last word, and the time that asked for it. */
    val answer: PhoneMenuAnswer? = null,
    /** Why the newest reading brought no answer. */
    val failed: String? = null,
) {
    val rows: JsonElement? get() = answer?.said?.takeIf { it["ok"].flag }
    /** Only rows stand in for an answer to come: a menu that last heard there is nothing to list says it is reading. */
    val read: PhoneMenuView.Read?
        get() = when {
            pending && rows == null -> null
            answer != null -> PhoneMenuView.Read.Answered(answer.said)
            else -> failed?.let { PhoneMenuView.Read.Failed(it) }
        }
}

/** Each menu's readings by what each is about, such as the picked computer. */
@ConsistentCopyVisibility
data class PhoneMenuReadings internal constructor(internal val menus: Map<PhoneMenuKey, Map<String, PhoneMenuReading>> = emptyMap()) {
    internal fun view(menu: PhoneMenuKey, about: String): PhoneMenuView {
        val readings = menus[menu].orEmpty()
        val latest = readings.values.filter { it.rows != null }.maxByOrNull { it.answer?.asked ?: 0 }
        return PhoneMenuView(about, readings[about]?.read, latest?.rows)
    }

    internal fun with(menu: PhoneMenuKey, about: String, reading: PhoneMenuReading) =
        PhoneMenuReadings(menus + (menu to menus[menu].orEmpty() + (about to reading)))
}

/**
 * What each card's button menus last read from the computer (docs/ios.md, "The rows a card's menu keeps"): the rows a menu
 * opens on while it reads them again, as the iPhone's `PhoneMenuReads` keeps them. [PhoneCardDrafts] holds it, since the
 * rows leave with the card as its draft does.
 */
class PhoneMenuReads(private val scope: CoroutineScope) {
    private val _readings = MutableStateFlow(PhoneMenuReadings())
    val readings: StateFlow<PhoneMenuReadings> get() = _readings
    private var asks = 0
    /** The newest ask as each card last left. */
    private val left = mutableMapOf<String, Int>()

    /** Reads a menu's rows again behind the ones it has. */
    internal fun ask(menu: PhoneMenuKey, about: String, send: suspend () -> JsonElement): Job {
        asks += 1
        val asked = asks
        _readings.value = _readings.value.with(menu, about, PhoneMenuReading(asked, answer = _readings.value.menus[menu]?.get(about)?.answer))
        return scope.launch {
            try {
                val said = send()
                land(menu, about, asked) { if ((it.answer?.asked ?: 0) < asked) it.copy(answer = PhoneMenuAnswer(asked, said)) else it }
            } catch (caught: Exception) {
                // A request's own timeout is a cancellation too, and it must not leave the menu reading for good.
                coroutineContext.ensureActive()
                land(menu, about, asked) { if (it.asked == asked) it.copy(failed = caught.message ?: caught.toString()) else it }
            }
        }
    }

    /** An answer that comes after its card left fills nothing, even where the card is open anew under the same id. */
    private fun land(menu: PhoneMenuKey, about: String, asked: Int, change: (PhoneMenuReading) -> PhoneMenuReading) {
        if (asked <= (left[menu.card] ?: 0)) return
        val reading = _readings.value.menus[menu]?.get(about) ?: return
        _readings.value = _readings.value.with(menu, about, change(if (reading.asked == asked) reading.copy(pending = false) else reading))
    }

    /** Whether the menu was read before, but never about this. */
    internal fun owes(menu: PhoneMenuKey, about: String): Boolean = _readings.value.menus[menu]?.let { about !in it } ?: false

    internal fun drop(card: String) {
        val menus = _readings.value.menus
        if (menus.keys.none { it.card == card }) return
        left[card] = asks
        _readings.value = PhoneMenuReadings(menus.filterKeys { it.card != card })
    }

    /** One button's menu as its composable reads it. [about] is what the rows hold for, empty where nothing changes them. */
    fun reader(card: String, button: String, about: String = "", send: suspend () -> JsonElement) =
        PhoneMenuReader(this, PhoneMenuKey(card, button), about, send)
}

/** One button's menu: what it can draw from, and how it is read. */
class PhoneMenuReader internal constructor(
    private val reads: PhoneMenuReads, private val menu: PhoneMenuKey, val about: String, private val send: suspend () -> JsonElement,
) {
    val readings: StateFlow<PhoneMenuReadings> get() = reads.readings

    fun view(from: PhoneMenuReadings = readings.value): PhoneMenuView = from.view(menu, about)

    /** The menu opens: its rows are read again behind the ones it has. */
    fun ask(): Job = reads.ask(menu, about, send)

    /** Once the menu has been opened, a computer picked since is read as it is picked, before the next opening. */
    fun follow(): Job? = if (reads.owes(menu, about)) ask() else null
}

/** What a menu draws from. */
data class PhoneMenuView(
    val about: String,
    /** What was read about [about]; null while its first reading is under way. */
    val read: Read?,
    /** The newest rows read about anything, for what does not depend on [about]. */
    val latest: JsonElement?,
) {
    sealed interface Read {
        data class Answered(val said: JsonElement) : Read
        /** No answer came, and why. */
        data class Failed(val why: String) : Read
    }

    /** The rows read about [about]. */
    val rows: JsonElement? get() = (read as? Read.Answered)?.said?.takeIf { it["ok"].flag }
}

/**
 * One opening of a menu, a new one each time: a row already drawn stands still until the menu closes, since a finger may
 * be on its way to it, and only what was not read yet comes in. A newer answer shows at the next opening.
 */
class PhoneMenuDrawing {
    private var drawn: PhoneMenuView? = null

    fun draw(now: PhoneMenuView): PhoneMenuView {
        val before = drawn
        val view = if (before == null) now else PhoneMenuView(
            now.about, if (before.about == now.about && before.rows != null) before.read else now.read, before.latest ?: now.latest)
        drawn = view
        return view
    }
}

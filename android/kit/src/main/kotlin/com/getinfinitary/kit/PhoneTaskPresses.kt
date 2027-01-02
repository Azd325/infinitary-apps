package com.getinfinitary.kit

/**
 * The tasks' half of the intent table (src/shared/taskIntents.ts), the iPhone kit's `PhoneTaskPresses`: what one reading
 * of a task says of a press on it, and the task with that press drawn over it.
 */
internal object PhoneTaskPresses {
    /** The task a press changes on its row and record; a steer joins the transcript alone. */
    fun task(kind: PhoneIntent.Kind): String? = when (kind) {
        is PhoneIntent.Kind.Start -> kind.task
        is PhoneIntent.Kind.Finish -> kind.task
        is PhoneIntent.Kind.Drop -> kind.task
        is PhoneIntent.Kind.Queue -> kind.task
        is PhoneIntent.Kind.Unqueue -> kind.task
        is PhoneIntent.Kind.Pin -> kind.task
        is PhoneIntent.Kind.Interrupt -> kind.task
        else -> null
    }

    fun evidence(kind: PhoneIntent.Kind, task: PhoneTask): IntentEvidence {
        val closed = task.status == "done" || task.status == "dropped"
        val attempting = task.startAttempt?.phase == "preparing" || task.startAttempt?.phase == "checking"
        val started = task.status == "active"
        return when {
            kind is PhoneIntent.Kind.Finish -> when {
                kind.note != null && !closed -> held(task.answerNoteId != kind.note)
                !closed -> IntentEvidence.Lacks
                task.status == kind.ending.status && task.closedReason == kind.ending.reason -> IntentEvidence.Holds
                else -> IntentEvidence.Void
            }
            kind is PhoneIntent.Kind.Drop ->
                if (!closed) IntentEvidence.Lacks else if (task.status == "dropped") IntentEvidence.Holds else IntentEvidence.Void
            kind is PhoneIntent.Kind.Pin -> held((task.pinnedAt != null) == kind.on)
            closed -> IntentEvidence.Void
            kind is PhoneIntent.Kind.Start -> {
                val running = started && task.activity in setOf("starting", "running")
                held(attempting || running || task.moves?.get(kind.move)?.ok == false)
            }
            kind is PhoneIntent.Kind.Queue -> held(if (started) task.backlogSince == null else attempting || task.startPolicy == "when-ready")
            // A move can end a start that copies its project, and the task is there once that start has ended.
            kind is PhoneIntent.Kind.Unqueue -> held(
                if (started) task.backlogSince != null && task.copying != true && task.activity != "starting" else task.startPolicy == "on-request",
            )
            kind is PhoneIntent.Kind.Interrupt ->
                if (started) held(task.activity != "running" && task.copying != true) else IntentEvidence.Void
            else -> IntentEvidence.Lacks
        }
    }

    private fun held(holds: Boolean) = if (holds) IntentEvidence.Holds else IntentEvidence.Lacks

    fun draw(kind: PhoneIntent.Kind, at: Double, task: PhoneTask): PhoneTask {
        val drawn = when (kind) {
            // The host leaves the start wait out while an attempt stands (no wait line while Starting).
            is PhoneIntent.Kind.Start -> task.copy(startAttempt = PhoneTask.StartAttempt("preparing", at), queueWait = null, startNotice = null)
            is PhoneIntent.Kind.Finish ->
                if (kind.note != null) task.copy(answerNoteId = null, answerSince = null) else close(task, kind.ending.status, kind.ending.reason, at)
            is PhoneIntent.Kind.Drop -> close(task, "dropped", "cancelled", at)
            is PhoneIntent.Kind.Queue -> keepOtherWaits(task).copy(startPolicy = "when-ready", crewFiling = null)
            is PhoneIntent.Kind.Unqueue -> when {
                task.status != "active" -> keepOtherWaits(task).copy(startPolicy = "on-request")
                task.activity == "starting" -> neverBegan(task)
                else -> task.copy(backlogSince = at, copying = null)
            }
            is PhoneIntent.Kind.Interrupt -> task.copy(activity = "stopping")
            is PhoneIntent.Kind.Pin -> task.copy(pinnedAt = if (kind.on) at else null)
            else -> return task
        }
        // Its moves follow from its fields, so a press opens and shuts the ones the home's own rule would.
        return task.moves?.let { drawn.copy(moves = moves(drawn, it)) } ?: drawn
    }

    /** A closed task waits for nothing, asks nothing and moves nowhere, as the home's own reading says. */
    private fun close(task: PhoneTask, status: String, reason: String, at: Double) = task.copy(
        status = status, closedReason = reason, closedAt = at, activity = null,
        flags = PhoneTask.Flags(blocked = false, held = false, needsYou = false),
        startNotice = null, queueWait = null, waits = emptyList(), waitChain = null, blockedBy = emptyList(), blockedSince = null,
        backlogSince = null, copying = null, savedPlan = null, captainWait = null, answerNoteId = null, answerSince = null, crewFiling = null, filingNew = null,
    )

    /** A task whose start ended while it copied the project: its crewmate never began (`TaskStarts.returnStart`). */
    private fun neverBegan(task: PhoneTask) = task.copy(
        status = "open", startPolicy = "on-request", activity = null, assignee = null, model = null, startedAt = null,
        backlogSince = null, copying = null,
    )

    /** What unstarted work still waits on once its wait for Start or its failed start is over: other work, or a time. */
    private fun keepOtherWaits(task: PhoneTask): PhoneTask {
        val waits = task.waits?.filter { it.kind != "backlog" }
        // A failed start leads its line, so that line goes with it whatever else holds the task.
        val line = task.queueWait.takeUnless { waits.isNullOrEmpty() || task.startNotice != null }
        return task.copy(waits = waits, queueWait = line, startNotice = null)
    }

    /**
     * Which moves the task allows now (`taskMovesOf`, src/shared/taskMoves.ts), read from its own fields as the record's
     * bar is. A move that stays as it was keeps the home's reason; one a press just shut has none to give.
     */
    fun moves(task: PhoneTask, home: Map<String, PhoneMove>): Map<String, PhoneMove>? {
        if (task.status == "open" && (task.requiredAction != null || (task.kind == "decision" && task.waitingCardId != null))) return home
        if (task.kind != "work" || task.status !in setOf("open", "active", "dropped")) return null
        val bar = PhoneRecord.bar(task)
        val underway = task.status == "active"
        val starting = bar?.next == PhoneRecord.Next.starting
        val handed = task.status == "open" && task.firstmate == "handed"
        val held = starting || handed
        // A move to the backlog ends the copy of its project that a start waits for.
        val movable = !(starting && task.copying != true) && !handed && (underway || (PhoneRecord.unstartedWork(task) && (task.children?.total ?: 0) == 0))
        val offered = mapOf(
            "answer-done" to (task.answerNoteId != null),
            "dismiss-question" to false,
            "start-task" to (!held && bar?.next?.move == "start-task" && bar?.blocked == false),
            "start-again" to (bar?.next == PhoneRecord.Next.startAgain),
            "start-anyway" to (!held && bar?.next == PhoneRecord.Next.startAnyway),
            "stop-task" to (bar?.end == PhoneRecord.End.stopTask),
            "continue-task" to (bar?.next == PhoneRecord.Next.`continue`),
            "drop-task" to (bar?.end == PhoneRecord.End.dropTask),
            "queue-task" to (movable && !underway && task.startPolicy != "when-ready"),
            "unqueue-task" to (movable && (if (underway) task.backlogSince == null else task.startPolicy != "on-request")),
            "show-card" to (task.waitingCardId != null || task.awayCardId != null),
        )
        return offered.mapValues { (move, ok) -> home[move]?.takeIf { it.ok == ok } ?: PhoneMove(ok, null) }
    }
}

import Observation

/// What the bar, Home and the Filter read of the task board (docs/ios.md, "Smooth while the crew works"). A push of the
/// board replaces the session's `board` at every task write, and Observation redraws every view that read a property
/// each time it is set, even to the value it held. These readings are worked out here instead, whenever what they rest
/// on changes, and each is set only when it reads differently, so a push that changes none of them redraws none of them.
@MainActor @Observable final class PhoneHomeReadings {
    /// The project the phone is focused on now (`PhoneProjectFocus.held`), or nil for All projects.
    private(set) var projectFocus: String?
    /// The projects the Filter sheet offers; none before the board is read.
    private(set) var projectPills = PhoneProjectFocus.Pills.none
    /// Whether the bar offers Filter (`PhoneProjectFocus.Pills.shown`), apart from the counts, which change far more often.
    private(set) var projectFilterShown = false
    /// The open cards the project focus holds off Home now, by id.
    private(set) var heldBack: Set<String> = []
    /// The task each card the phone holds is about, as the card's head and thread read it.
    private var cardTasks: [String: PhoneCardTask] = [:]
    /// The tasks `cardTasks` was read for, including any the board does not list.
    @ObservationIgnored private var cardTaskIDs: Set<String> = []

    /// `open` is the session's open stack, `cards` every card it holds, open or past.
    func settle(board: PhoneBoard?, open: [PhoneCard], cards: [PhoneCard], saved: String?, letThrough: PhoneProjectFocus.LetThrough) {
        let pills = board.map(PhoneProjectFocus.pills) ?? .none
        if pills != projectPills { projectPills = pills }
        if pills.shown != projectFilterShown { projectFilterShown = pills.shown }
        let focus = PhoneProjectFocus.held(saved, pills: board == nil ? nil : pills)
        if focus != projectFocus { projectFocus = focus }
        let shown = Set(PhoneProjectFocus.shown(open, focus: focus, board: board, letThrough: letThrough).map(\.id))
        let held = Set(open.map(\.id)).subtracting(shown)
        if held != heldBack { heldBack = held }
        settleCardTasks(board: board, cards: cards)
    }

    /// The task `id` a card is about: kept for a card the phone holds, read from `board` for any other, such as a card a
    /// record shows. Only the second reads the board, so only such a card redraws at a push.
    func cardTask(_ id: String, board: () -> PhoneBoard?) -> PhoneCardTask? {
        if cardTaskIDs.contains(id) { return cardTasks[id] }
        return board()?.tasks.first { $0.id == id }.map(PhoneCardTask.init)
    }

    func settleCardTasks(board: PhoneBoard?, cards: [PhoneCard]) {
        let ids = Set(cards.compactMap(PhoneCardTask.taskID))
        var next: [String: PhoneCardTask] = [:]
        if let board, !ids.isEmpty {
            for task in board.tasks where ids.contains(task.id) { next[task.id] = PhoneCardTask(task) }
        }
        cardTaskIDs = ids
        if next != cardTasks { cardTasks = next }
    }
}

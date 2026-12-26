import InfinitaryKit
import Observation
import SwiftUI

/// What a card's pane keeps across a revision that builds it again (INF-2565): the side it shows, how much of its thread
/// the captain has read, and the offer the face last showed, so the back marks a revision that came while it showed.
/// A Keep that could not finish raises its card again with new passes, which builds the pane again, so the words saying
/// why are kept here too, until the card's next action.
struct PhoneCardSide: Equatable {
    var turned = false
    var readCount: Int?
    var faceOffer: String?
    var refused: String?
}

/// What one card's pane reads and writes of its card besides the card itself, the same object for as long as Home shows
/// (docs/ios.md, "What may run on the main thread"). A closure binding counts as changed at every redraw of the view that
/// makes it, so four of them drew the whole card again whenever anything on Home did.
@MainActor @Observable final class PhoneCardDesk {
    let id: String
    @ObservationIgnored private let session: ReadOnlySession
    /// INF-2565, the captain: "i don't think we should auto flip". A revision gives the card a new offer, so its pane is
    /// built again to draw the new body; the side it shows and the thread it has read live here and outlast that.
    var side = PhoneCardSide()
    /// INF-5608 piece 2: the field's photos, kept here past the pane, so a refused press brings them back to it.
    var photos: [PhonePhoto] = []
    /// INF-5445 piece 2: the words in the field and the queued notes are the card's draft, which the session shares with
    /// every other screen (docs/ios.md, "Unsent picks on the phone").
    var reply: String {
        get { session.cardDrafts.words[id] ?? "" }
        set { session.cardDrafts.type(id, words: newValue) }
    }
    /// INF-3296's phone piece: the notes waiting for this card's reply.
    var notes: [PhoneJSON] {
        get { session.cardDrafts.notes[id] ?? [] }
        set { session.cardDrafts.note(id, notes: newValue) }
    }

    init(id: String, session: ReadOnlySession) { self.id = id; self.session = session }
}

/// Every card's desk, made the first time Home draws the card. A desk stays after its card leaves, since a press the
/// computer refuses brings the card back with the photos it held.
@MainActor final class PhoneCardDesks {
    private var desks: [String: PhoneCardDesk] = [:]

    func desk(_ id: String, _ session: ReadOnlySession) -> PhoneCardDesk {
        if let desk = desks[id] { return desk }
        let desk = PhoneCardDesk(id: id, session: session)
        desks[id] = desk
        return desk
    }

    /// A card off the stack comes back on its face.
    func turnBack(except ids: Set<String>) {
        for (id, desk) in desks where !ids.contains(id) { desk.side = PhoneCardSide() }
    }
}

/// The pane as Home's row places it, drawn again only for another card or place. The pane itself is never `Equatable`: its
/// face, bar and foot each take the whole pane, so SwiftUI would pass over them too when only the pane's own state changed,
/// and leave the card at an old height.
struct PhoneCardPlaced: View, @MainActor Equatable {
    let pane: PhoneCardPane

    var body: some View { pane }

    /// Whether the pane would draw the same card in the same place. Its callbacks are left out: each reads only the card
    /// and what stays the same for as long as Home shows. What else the pane draws, it observes itself.
    static func == (placed: Self, other: Self) -> Bool {
        let a = placed.pane, b = other.pane
        return a.shown == b.shown && a.visible == b.visible && a.replyLeaves == b.replyLeaves && a.session === b.session
            && a.desk === b.desk && a.bodies === b.bodies && a.deckBridge === b.deckBridge && a.voice === b.voice && a.card == b.card
    }
}

/// Hears each time the app's root (`app`), the workspace (`workspace`), the card stage (`cards`), the shown card's pane
/// (`card`) or another card's (`next`) draws again, which the timed run and a test count.
@MainActor enum PhoneDraws {
    static var heard: ((String) -> Void)?
    static func drew(_ view: String) { heard?(view) }
}

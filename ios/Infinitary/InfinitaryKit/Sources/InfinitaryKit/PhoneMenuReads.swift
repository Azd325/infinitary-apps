import Foundation

/// What each card's button menus last read from the computer (docs/ios.md, "The rows a card's menu keeps"): the rows a menu
/// opens on while it reads them again, the Mac's `menuReads.ts`. `PhoneCardDrafts` holds it, since the rows leave with
/// the card as its draft does.
@MainActor public final class PhoneMenuReads {
    /// One button's menu on one card.
    struct Menu: Hashable {
        let card: String
        let button: String
    }

    private struct Reading {
        /// The newest time it was asked for, and whether that reading is still under way.
        var asked: Int
        var pending = true
        /// The computer's last word, and the time that asked for it.
        var answer: (asked: Int, said: PhoneJSON)?
        /// Why the newest reading brought no answer.
        var failed: String?
        var rows: PhoneJSON? { answer.flatMap { $0.said["ok"].flag ? $0.said : nil } }
        /// Only rows stand in for an answer to come: a menu that last heard there is nothing to list says it is reading.
        var read: PhoneMenuView.Read? {
            if pending, rows == nil { return nil }
            return answer.map { .answered($0.said) } ?? failed.map { .failed($0) }
        }
    }

    /// Each menu's readings by what each is about, such as the picked computer.
    private var menus: [Menu: [String: Reading]] = [:]
    private var asks = 0
    /// The newest ask as each card last left.
    private var left: [String: Int] = [:]
    private var waiting: [CheckedContinuation<Void, Never>] = []

    init() {}

    /// Reads a menu's rows again behind the ones it has.
    @discardableResult
    func ask(_ menu: Menu, _ about: String, send: @escaping @MainActor () async throws -> PhoneJSON) -> Task<Void, Never> {
        asks += 1
        let asked = asks
        menus[menu, default: [:]][about] = Reading(asked: asked, answer: menus[menu]?[about]?.answer)
        return Task {
            do {
                let said = try await send()
                land(menu, about, asked) { if $0.answer.map({ $0.asked < asked }) ?? true { $0.answer = (asked, said) } }
            } catch {
                land(menu, about, asked) { if $0.asked == asked { $0.failed = error.localizedDescription } }
            }
        }
    }

    /// An answer that comes after its card left fills nothing, even where the card is open anew under the same id.
    private func land(_ menu: Menu, _ about: String, _ asked: Int, _ change: (inout Reading) -> Void) {
        guard asked > left[menu.card, default: 0], var reading = menus[menu]?[about] else { return }
        if reading.asked == asked { reading.pending = false }
        change(&reading)
        menus[menu]?[about] = reading
        wake()
    }

    /// Whether the menu was read before, but never about this.
    func owes(_ menu: Menu, _ about: String) -> Bool { menus[menu].map { $0[about] == nil } ?? false }

    func view(_ menu: Menu, _ about: String) -> PhoneMenuView {
        let readings = menus[menu] ?? [:]
        let latest = readings.values.filter { $0.rows != nil }.max { ($0.answer?.asked ?? 0) < ($1.answer?.asked ?? 0) }
        return PhoneMenuView(about: about, read: readings[about]?.read, latest: latest?.rows)
    }

    /// Waits until something was read about `about`, or until its card left.
    func settled(_ menu: Menu, _ about: String) async {
        while menus[menu]?[about] != nil, view(menu, about).read == nil {
            await withCheckedContinuation { waiting.append($0) }
        }
    }

    func drop(card: String) {
        let read = menus.keys.filter { $0.card == card }
        if read.isEmpty { return }
        for menu in read { menus[menu] = nil }
        left[card] = asks
        wake()
    }

    private func wake() {
        let woken = waiting
        waiting = []
        for each in woken { each.resume() }
    }

    /// One button's menu as its view reads it. `about` is what the rows hold for, empty where nothing changes them.
    public func reader(card: String, button: String, about: String = "",
                       send: @escaping @MainActor () async throws -> PhoneJSON) -> PhoneMenuReader {
        PhoneMenuReader(reads: self, menu: Menu(card: card, button: button), about: about, send: send)
    }
}

/// One button's menu: what it can draw from, and how it is read.
@MainActor public struct PhoneMenuReader {
    let reads: PhoneMenuReads
    let menu: PhoneMenuReads.Menu
    public let about: String
    let send: @MainActor () async throws -> PhoneJSON

    public var view: PhoneMenuView { reads.view(menu, about) }

    /// The menu opens: its rows are read again behind the ones it has.
    @discardableResult public func ask() -> Task<Void, Never> { reads.ask(menu, about, send: send) }

    /// Once the menu has been opened, a computer picked since is read as it is picked, before the next opening.
    @discardableResult public func follow() -> Task<Void, Never>? { reads.owes(menu, about) ? ask() : nil }

    public func settled() async { await reads.settled(menu, about) }
}

/// What a menu draws from.
public struct PhoneMenuView: Equatable, Sendable {
    public enum Read: Equatable, Sendable {
        case answered(PhoneJSON)
        /// No answer came, and why.
        case failed(String)
    }
    public let about: String
    /// What was read about `about`; nil while its first reading is under way.
    public let read: Read?
    /// The newest rows read about anything, for what does not depend on `about`.
    public let latest: PhoneJSON?

    /// The rows read about `about`.
    public var rows: PhoneJSON? {
        if case .answered(let said) = read, said["ok"].flag { said } else { nil }
    }
}

/// One opening of a menu, a new value each time: a row already drawn stands still until the menu closes, since a finger
/// may be on its way to it, and only what was not read yet comes in. A newer answer shows at the next opening.
public struct PhoneMenuDrawing {
    private var drawn: PhoneMenuView?

    public init() {}

    public mutating func draw(_ now: PhoneMenuView) -> PhoneMenuView {
        guard let before = drawn else { drawn = now; return now }
        let view = PhoneMenuView(about: now.about, read: before.about == now.about && before.rows != nil ? before.read : now.read,
                                 latest: before.latest ?? now.latest)
        drawn = view
        return view
    }
}

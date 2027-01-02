import Foundation
import Testing
@testable import InfinitaryKit

/// What a card's button menus last read (docs/ios.md, "The rows a card's menu keeps"). The ask, made of the computer's
/// window: "right now the dropdown next to 'approve and build' seems to reload every single time i click it. why don't we
/// cache it per card, so if i need to adjust several settings in a row, i don't need to wait for the reload every single
/// time?", which the phones follow by these rules:
///
/// 1. A menu opened again shows the rows it last read about the picked computer at once.
/// 2. The models shown were read for the computer picked now, never for another.
/// 3. A row drawn since the menu opened does not change until it closes.
/// 4. A menu opens on the answer to the newest reading answered, whatever order the answers came in.
/// 5. A reading that fails takes no row away.
/// 6. The rows leave with the card, and an answer that comes later fills nothing.
@MainActor struct PhoneMenuReadsTests {
    private enum Outcome: String, CaseIterable { case waits, rows, nothing, failed }

    @MainActor private final class Reading {
        let computer: String
        var outcome = Outcome.waits
        /// Its card left since it was asked for.
        var gone = false
        var task: Task<Void, Never>?
        private var waiter: CheckedContinuation<Void, Never>?

        init(_ computer: String) { self.computer = computer }

        func answer(_ number: Int) async throws -> PhoneJSON {
            if outcome == .waits { await withCheckedContinuation { waiter = $0 } }
            switch outcome {
            case .rows: return PhoneMenuReadsTests.answer(number)
            case .nothing: return .object(["ok": .bool(false), "reason": .string("no-menu")])
            case .waits, .failed: throw PhoneError.unavailable
            }
        }

        func land(_ outcome: Outcome) async {
            self.outcome = outcome
            waiter?.resume()
            waiter = nil
            await task?.value
        }
    }

    /// What a menu shows: the number of the reading each part came from, or why it has none.
    private struct Shown: Equatable {
        let computer: String
        let models: String
        let others: String?
    }

    /// An answer that names the reading that brought it, so what is drawn says where it came from.
    private static func answer(_ number: Int) -> PhoneJSON {
        .object(["ok": .bool(true), "merging": .bool(true),
                 "computers": .array([.object(["id": .string("\(number)"), "name": .string("Mac mini")])]),
                 "models": .array([.object(["key": .string("\(number)"), "name": .string("Opus 5.6"), "level": .string("high")])])])
    }

    private static func card(_ opening: String, id: String = "plan") throws -> PhoneCard {
        try PhoneCard(.object(["id": .string(id), "lifecycleId": .string(opening), "title": .string("Plan"), "author": .string("crewmate"),
                               "body": .string("<p>Two parts.</p>"), "actions": .array([])]))
    }

    /// One phone and its computer, stepped as a person and the link would.
    @MainActor private final class World {
        private(set) var readings: [Reading] = []
        private(set) var computer = ""
        private(set) var open = false
        private let drafts = PhoneCardDrafts(send: { _, _ in .null }, canSend: { false })
        private var drawing = PhoneMenuDrawing()
        private var openings = 1

        init() throws { drafts.cards([try PhoneMenuReadsTests.card("1")]) }

        private var reader: PhoneMenuReader {
            let about = computer
            return drafts.menus.reader(card: "plan", button: "approve", about: about) { [weak self] in
                guard let self else { throw PhoneError.unavailable }
                let reading = Reading(about)
                self.readings.append(reading)
                self.started = reading
                return try await reading.answer(self.readings.count)
            }
        }
        private var started: Reading?

        /// Runs what asks, then lets the reading it started reach the computer.
        private func asking(_ ask: () -> Task<Void, Never>?) async {
            guard let task = ask() else { return }
            while started == nil { await Task.yield() }
            started?.task = task
            started = nil
        }

        func draw() -> Shown {
            let view = drawing.draw(reader.view)
            let models = switch view.read {
            case nil: "waits"
            case .failed: "failed"
            case .answered(let said): said["ok"].flag ? said["models"].list.first?["key"].text ?? "" : "nothing"
            }
            return Shown(computer: view.about, models: models, others: view.latest?["computers"].list.first?["id"].text)
        }

        /// Every step that can come next.
        var next: [String] {
            (open ? ["close"] : ["open"]) + ["pick another computer", "another screen picks a computer", "the card leaves"]
                + readings.indices.filter { readings[$0].outcome == .waits }.flatMap { index in
                    ["rows", "nothing", "failed"].map { "reading \(index + 1): \($0)" }
                }
        }

        func take(_ step: String) async throws {
            switch step {
            case "open":
                open = true
                drawing = PhoneMenuDrawing()
                await asking { reader.ask() }
            case "close": open = false
            case "pick another computer", "another screen picks a computer":
                if step == "pick another computer" { open = false }
                computer = computer.isEmpty ? "mini" : ""
                await asking { reader.follow() }
            case "the card leaves":
                open = false
                computer = ""
                openings += 1
                drafts.cards([try PhoneMenuReadsTests.card("\(openings)")])
                for reading in readings { reading.gone = true }
            default:
                let parts = step.dropFirst("reading ".count).components(separatedBy: ": ")
                await readings[Int(parts[0])! - 1].land(Outcome(rawValue: parts[1])!)
            }
        }

        func end() async { for reading in readings where reading.outcome == .waits { await reading.land(.failed) } }
    }

    /// What the rules let the menu show after these readings, `before` being what it drew since it opened.
    private static func allowed(_ readings: [Reading], _ computer: String, _ before: Shown?) -> Shown {
        func newest(_ counts: (Reading) -> Bool) -> Int? { readings.lastIndex { !$0.gone && counts($0) }.map { $0 + 1 } }
        func answered(_ about: String) -> Int? { newest { $0.computer == about && ($0.outcome == .rows || $0.outcome == .nothing) } }
        let last = answered(computer)
        let models: String
        if let last, readings[last - 1].outcome == .rows { models = "\(last)" }
        else if let asked = newest({ $0.computer == computer }), readings[asked - 1].outcome != .waits { models = last == nil ? "failed" : "nothing" }
        else { models = "waits" }
        let stood = before.map { $0.computer == computer && Int($0.models) != nil } ?? false
        let others = ["", "mini"].compactMap(answered).filter { readings[$0 - 1].outcome == .rows }.max()
        return Shown(computer: computer, models: stood ? before!.models : models, others: before?.others ?? others.map { "\($0)" })
    }

    /// Formal verification, bounded check (the six rules above): every order of up to six steps of one person, another
    /// screen and one computer, on the reads each menu uses and the drawing each opening does.
    /// Not reached: the buttons' own UIKit wiring, which the `cards-build` part drives, a third computer and a second card.
    @Test func everyOrderOfStepsKeepsTheRowsByTheRules() async throws {
        var orders = 0, atOnce = 0, stoodStill = 0
        var paths: [[String]] = [[]]
        while let path = paths.popLast() {
            let world = try World()
            var before: Shown?
            for (index, step) in path.enumerated() {
                try await world.take(step)
                guard world.open else { before = nil; continue }
                if step == "open" { before = nil }
                let shown = world.draw()
                // Only the last step is new: a shorter order already checked the ones before it.
                if index == path.count - 1 {
                    let expected = Self.allowed(world.readings, world.computer, before)
                    #expect(shown == expected, "\(path.joined(separator: ", "))")
                    if step == "open", Int(shown.models) != nil { atOnce += 1 }
                    if Self.allowed(world.readings, world.computer, nil) != expected { stoodStill += 1 }
                }
                before = shown
            }
            orders += 1
            if path.count < 6 { paths += world.next.map { path + [$0] } }
            await world.end()
        }
        // The walk is not empty where it matters: openings found rows, and rows stood still under a changed answer.
        #expect(orders > 10_000)
        #expect(atOnce > 100)
        #expect(stoodStill > 100)
    }

    /// The menu's reading row gives way as the first answer comes, and ends when the card leaves with none. A revision of
    /// the card keeps its rows, and another card's stay when it leaves.
    @Test func aWaitingMenuEndsWithItsAnswerOrItsCard() async throws {
        let drafts = PhoneCardDrafts(send: { _, _ in .null }, canSend: { false })
        drafts.cards([try Self.card("1"), try Self.card("1", id: "other")])
        let first = Reading("")
        let reader = { (card: String, reading: Reading) in
            drafts.menus.reader(card: card, button: "approve") { try await reading.answer(7) }
        }
        let plan = reader("plan", first)
        first.task = plan.ask()
        var ended: [String] = []
        Task { await plan.settled(); ended.append("answered") }
        for _ in 0..<20 { await Task.yield() }
        #expect(ended == [])
        await first.land(.rows)
        for _ in 0..<20 { await Task.yield() }
        #expect(ended == ["answered"])
        #expect(plan.view.rows == Self.answer(7))

        let held = Reading("")
        let leaving = reader("other", held)
        held.task = leaving.ask()
        Task { await leaving.settled(); ended.append("left") }
        for _ in 0..<20 { await Task.yield() }
        drafts.cards([try Self.card("1")])
        // Counted, never awaited: a wait that does not end would hang the whole run instead of failing here.
        for _ in 0..<20 { await Task.yield() }
        #expect(ended == ["answered", "left"])
        await held.land(.rows)
        #expect(leaving.view.rows == nil)
        #expect(plan.view.rows == Self.answer(7))
    }
}

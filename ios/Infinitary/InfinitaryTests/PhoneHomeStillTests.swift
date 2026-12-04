import Observation
import XCTest
@testable import Infinitary
@testable import InfinitaryKit

/// INF-8811, the captain: "the ios app i’m running right now jitters slightly almost every couple of seconds. this is
/// most obvious when scrolling a card body up and down, but also noticeable when panning center animation left and right
/// too." Each task board the computer pushed while its crew worked drew Home again from its root, because Home's
/// readings of the session read the whole board. A board update that changes nothing Home shows sets none of them
/// (`docs/ios.md`, "Smooth while the crew works"). Runs against the disposable real-core home, as `PhoneReopenTests` does.
@MainActor final class PhoneHomeStillTests: XCTestCase {
    private func home(_ command: String) async throws -> [String: Any] {
        let control = try XCTUnwrap(ProcessInfo.processInfo.environment["PHONE_TEST_HOME"])
        var request = URLRequest(url: try XCTUnwrap(URL(string: control + "/" + command)))
        request.httpMethod = "POST"
        let (data, response) = try await URLSession.shared.data(for: request)
        XCTAssertEqual((response as? HTTPURLResponse)?.statusCode, 200)
        return try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
    }

    private func until(_ what: String, _ done: () -> Bool) async throws {
        var deadline = PhoneWaitDeadline(30)
        while !done() {
            if deadline.expired() { throw PhoneError.refused("Never saw: \(what)") }
            try await Task.sleep(for: .seconds(PhoneWaitDeadline.tick))
        }
    }

    /// Every reading of the session Home's screens make: the card row, the project filter and the shown card's task.
    private func watchHome(_ session: ReadOnlySession, task: String, changed: @escaping @Sendable () -> Void) {
        withObservationTracking {
            _ = session.stack
            _ = session.projectFocus
            _ = session.projectFilterShown
            _ = session.projectPills
            _ = session.cardTask(task)
        } onChange: { changed() }
    }

    func testABoardUpdateHomeDoesNotShowSetsNoneOfHomesReadings() async throws {
        #if !targetEnvironment(simulator)
        throw PhoneError.refused("This check requires a disposable simulator.")
        #endif
        _ = try await home("remove")
        let invitation = try await home("link")
        let link = try JoinLink(XCTUnwrap(invitation["link"] as? String))
        let phone = try PhoneIdentity.loadOrCreate()
        let transport = PinnedTransport(pin: link.pin, phone: phone, purpose: .pairing)
        let mac = try await transport.pair(link, name: "Home still test phone")
        transport.close()
        let session = ReadOnlySession(mac: mac, phone: phone)
        session.start()
        defer { session.stop() }

        // A crewmate's card about its own task, so Home's card reads that task's row of the board.
        let fixture = try await home("answer-note-fixture")
        let task = try XCTUnwrap(fixture["taskId"] as? String)
        try await until("the crewmate's card on Home with its task") {
            session.stack.contains { $0.value["taskId"].text == task } && session.cardTask(task)?.key.isEmpty == false
        }
        // One board update the phone took after the card's own pushes, which arrive in order before it.
        let firstReply = try await home("board-task")
        let first = try XCTUnwrap(firstReply["id"] as? String)
        try await until("the first added task") { session.board?.tasks.contains { $0.id == first } == true }

        let changed = Changed()
        watchHome(session, task: task) { changed.mark() }
        let seq = session.board?.seq
        var added: [String] = []
        for _ in 0..<3 {
            let reply = try await home("board-task")
            added.append(try XCTUnwrap(reply["id"] as? String))
        }
        try await until("the board with the added tasks") {
            let ids = Set(session.board?.tasks.map(\.id) ?? [])
            return added.allSatisfy(ids.contains)
        }
        XCTAssertNotEqual(session.board?.seq, seq)
        XCTAssertFalse(changed.seen, "A board update Home does not show set one of Home's readings")
        // What Home kept is still what the newest board says.
        let board = try XCTUnwrap(session.board)
        XCTAssertEqual(session.cardTask(task), board.tasks.first { $0.id == task }.map(PhoneCardTask.init))
        XCTAssertEqual(session.projectPills, PhoneProjectFocus.pills(board))
        XCTAssertEqual(session.projectFocus, PhoneProjectFocus.held(session.savedProjectFocus, board: board))

        // A card the computer puts up is something Home shows, so the same watch sees it.
        watchHome(session, task: task) { changed.mark() }
        _ = try await home("answer-note-fixture")
        try await until("Home's readings changing for a new card") { changed.seen }
        _ = try await home("remove")
    }
}

/// Set from the observation's change handler, which may run on any thread.
private final class Changed: @unchecked Sendable {
    private let lock = NSLock()
    private var value = false
    var seen: Bool { lock.withLock { value } }
    func mark() { lock.withLock { value = true } }
}

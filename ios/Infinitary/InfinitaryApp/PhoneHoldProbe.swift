import Foundation
import InfinitaryKit

/// How long the app holds its main thread, for the timed run on request (docs/ios.md, "What may run on the main
/// thread"): each unbroken stretch of work between two waits of the main run loop, in the thread's own processor time,
/// which a busy Mac does not stretch, with what was drawn in it. Simulator builds with the run's switch only.
@MainActor final class PhoneHoldProbe {
    static let shared: PhoneHoldProbe? = {
        #if targetEnvironment(simulator)
        let environment = ProcessInfo.processInfo.environment
        guard environment["INFINITARY_ISOLATED_PHONE_TEST"] == "1", let path = environment["INFINITARY_TEST_HOLDS"],
              FileManager.default.createFile(atPath: path, contents: nil), let file = FileHandle(forWritingAtPath: path)
        else { return nil }
        return PhoneHoldProbe(file: file)
        #else
        nil
        #endif
    }()

    /// Throws the shown card toward its main choice as a finger's drag and flick do, asked for by a Darwin notification.
    var throwCard: (() -> Void)?

    private let file: FileHandle
    private let writes = DispatchQueue(label: "infinitary.hold-probe", qos: .utility)
    private var began: UInt64 = 0
    private var at: TimeInterval = 0
    private var drawn: [String: Int] = [:]

    private init(file: FileHandle) { self.file = file }

    /// Joins the link the run named, so a run starts from a fresh install with no tap.
    func start(join: @escaping (String) -> Void) {
        begin()
        PhoneDraws.heard = { self.drawn[$0, default: 0] += 1 }
        let main = CFRunLoopGetMain()
        // First after a wait and last before the next one, so Core Animation's commit, which runs before the wait, counts.
        CFRunLoopAddObserver(main, CFRunLoopObserverCreateWithHandler(nil, CFRunLoopActivity.afterWaiting.rawValue, true, CFIndex.min) { _, _ in
            MainActor.assumeIsolated { self.begin() }
        }, .commonModes)
        CFRunLoopAddObserver(main, CFRunLoopObserverCreateWithHandler(nil, CFRunLoopActivity.beforeWaiting.rawValue, true, CFIndex.max) { _, _ in
            MainActor.assumeIsolated { self.end() }
        }, .commonModes)
        CFNotificationCenterAddObserver(CFNotificationCenterGetDarwinNotifyCenter(), nil, { _, _, _, _, _ in
            MainActor.assumeIsolated { PhoneHoldProbe.shared?.throwCard?() }
        }, "com.getinfinitary.test.throw-card" as CFString, nil, .deliverImmediately)
        if let link = ProcessInfo.processInfo.environment["INFINITARY_TEST_HOLDS_JOIN"] {
            Task { try? await Task.sleep(for: .seconds(2)); join(link) }
        }
    }

    private func begin() {
        began = clock_gettime_nsec_np(CLOCK_THREAD_CPUTIME_ID)
        at = Date().timeIntervalSince1970
        drawn = [:]
    }

    private func end() {
        let held = Double(clock_gettime_nsec_np(CLOCK_THREAD_CPUTIME_ID) - began) / 1e6
        guard held >= 1 || !drawn.isEmpty else { return }
        let line = try? JSONSerialization.data(withJSONObject: ["at": at, "held": held, "drawn": drawn])
        writes.async { [file] in if let line { file.write(line + Data("\n".utf8)) } }
    }
}

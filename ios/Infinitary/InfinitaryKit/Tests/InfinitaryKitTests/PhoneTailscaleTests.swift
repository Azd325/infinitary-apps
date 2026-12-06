import Foundation
import Network
import os
import XCTest
@testable import InfinitaryKit
@testable import PhoneTestIdentity

/// INF-9620 part 2: unit tests and bounded formal verification checks for embedded Tailscale routing, store,
/// lifecycle serialization, and PinnedTransport over a SOCKS5 loopback proxy.
final class PhoneTailscaleTests: XCTestCase {
    private func makeDefaults() -> UserDefaults {
        let suite = "com.getinfinitary.tests.tailscale.\(UUID().uuidString)"
        let defaults = UserDefaults(suiteName: suite)!
        addTeardownBlock { UserDefaults(suiteName: suite)?.removePersistentDomain(forName: suite) }
        return defaults
    }

    @MainActor
    private func waitUntil(timeout: Duration = .seconds(5), _ condition: () async -> Bool) async -> Bool {
        let deadline = ContinuousClock.now + timeout
        while ContinuousClock.now < deadline {
            if await condition() { return true }
            try? await Task.sleep(for: .milliseconds(10))
        }
        return await condition()
    }

    func testStoreDefaultsOffAndPersistsToggle() {
        let defaults = makeDefaults()
        XCTAssertFalse(PhoneTailscaleStore.enabled(in: defaults), "Tailscale in this app must be off by default")
        PhoneTailscaleStore.saveEnabled(true, in: defaults)
        XCTAssertTrue(PhoneTailscaleStore.enabled(in: defaults))
        PhoneTailscaleStore.saveEnabled(false, in: defaults)
        XCTAssertFalse(PhoneTailscaleStore.enabled(in: defaults))
    }

    func testStateDirIsExcludedFromBackups() throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent("inf-ts-state-\(UUID().uuidString)", isDirectory: true)
        addTeardownBlock { try? FileManager.default.removeItem(at: root) }
        let dir = try PhoneTailscaleStore.stateDirURL(base: root)
        XCTAssertEqual(dir.lastPathComponent, "InfinitaryTailscale")
        let values = try dir.resourceValues(forKeys: [.isExcludedFromBackupKey])
        XCTAssertEqual(values.isExcludedFromBackup, true)
    }

    func testDeviceHostnameFormat() {
        XCTAssertEqual(PhoneTailscaleStore.deviceHostname(from: "Kun's iPhone 17 Pro"), "infinitary-kun-s-iphone-17-pro")
        XCTAssertEqual(PhoneTailscaleStore.deviceHostname(from: "   !!!  "), "infinitary-iphone")
        let longName = String(repeating: "a", count: 80)
        let host = PhoneTailscaleStore.deviceHostname(from: longName)
        XCTAssertLessThanOrEqual(host.count, 63)
        XCTAssertTrue(host.hasPrefix("infinitary-"))
    }

    /// Formal verification (bounded check, Rule 1):
    /// Direct saved addresses are always tried before the Tailscale proxy route, and a Tailscale fallback never
    /// alters direct-first order on the next reconnect. Checked exhaustively over every subset of 4 explicitly
    /// classified addresses (2 non-Tailscale, 2 Tailscale) x proxy nil/present against `PhoneTailscaleRoutePolicy.dialPlan`,
    /// the exact function `ReadOnlySession.dial` executes.
    func testBoundedRoutePrecedenceDirectFirst() {
        let pool: [(address: String, expectTailscale: Bool)] = [
            ("192.168.1.10:8443", false),
            ("mac-mini.local:8443", false),
            ("100.99.161.42:8443", true),
            ("infinitary-mac.tail1234.ts.net:8443", true),
        ]
        let proxy = PhoneTailscaleProxy(host: "127.0.0.1", port: 54321, password: "secret")
        var checked = 0
        for mask in 0..<(1 << pool.count) {
            let entries = pool.enumerated().compactMap { (idx, entry) in (mask & (1 << idx)) != 0 ? entry : nil }
            let subset = entries.map(\.address)
            let expectedTs = Set(entries.filter(\.expectTailscale).map(\.address))
            for maybeProxy in [nil, proxy] as [PhoneTailscaleProxy?] {
                checked += 1
                let plan1 = PhoneTailscaleRoutePolicy.dialPlan(addresses: subset, tailscaleProxy: maybeProxy)
                let plan2 = PhoneTailscaleRoutePolicy.dialPlan(addresses: subset, tailscaleProxy: maybeProxy)
                XCTAssertEqual(plan1, plan2, "Repeated reconnects must produce the exact same direct-first plan")
                if subset.isEmpty {
                    XCTAssertTrue(plan1.isEmpty)
                    continue
                }
                guard case .direct(let directAddrs) = plan1.first else {
                    XCTFail("First step must always be direct for subset \(subset)")
                    return
                }
                XCTAssertEqual(Set(directAddrs), Set(subset))
                if maybeProxy != nil && !expectedTs.isEmpty {
                    XCTAssertEqual(plan1.count, 2)
                    guard case .tailscale(let tsAddrs, let stepProxy, let delay) = plan1[1] else {
                        XCTFail("Second step must be Tailscale fallback for subset \(subset)")
                        return
                    }
                    XCTAssertEqual(stepProxy, proxy)
                    XCTAssertEqual(Set(tsAddrs), expectedTs)
                    XCTAssertEqual(delay, PhoneTailscaleRoutePolicy.tailscaleLead)
                    XCTAssertGreaterThan(delay, .zero, "Tailscale must start after direct attempts")
                } else {
                    XCTAssertEqual(plan1.count, 1)
                }
            }
        }
        XCTAssertEqual(checked, 32)
    }

    @MainActor func testControllerLifecycleStopStartSerializationAndSignInAgain() async throws {
        let defaults = makeDefaults()
        let root = FileManager.default.temporaryDirectory.appendingPathComponent("inf-ts-ctrl-\(UUID().uuidString)", isDirectory: true)
        addTeardownBlock { try? FileManager.default.removeItem(at: root) }
        let proxy = PhoneTailscaleProxy(host: "127.0.0.1", port: 51234, password: "pw")
        let standIn = PhoneTailscaleStandIn(state: .running(ip: "100.64.0.42", dnsName: "infinitary-iphone.tail.ts.net", keyExpiry: nil), proxy: proxy)
        let controller = PhoneTailscaleController(backend: standIn, hostname: "infinitary-iphone", defaults: defaults,
                                                  stateDirProvider: { try PhoneTailscaleStore.stateDirURL(base: root) })

        XCTAssertFalse(controller.enabled)
        let nilProxy = await controller.activeProxy()
        XCTAssertNil(nilProxy)

        controller.setEnabled(true)
        let started = await waitUntil { await standIn.startCount == 1 && controller.state.isRunning }
        XCTAssertTrue(started)
        let active = await controller.activeProxy()
        XCTAssertEqual(active, proxy)

        // Rapid background-then-foreground must serialize stop before the next start (f9).
        controller.deactivateForBackground()
        controller.activate()
        let restarted = await waitUntil {
            let stops = await standIn.stopCount
            let starts = await standIn.startCount
            return stops == 1 && starts == 2 && controller.state.isRunning
        }
        XCTAssertTrue(restarted)

        // Sign in again restarts the device to obtain a fresh AuthURL (f10).
        await standIn.setState(.needsLogin(url: "https://login.tailscale.com/a/reauth"))
        controller.signInAgain()
        let reauthReady = await waitUntil {
            let stops = await standIn.stopCount
            let starts = await standIn.startCount
            return stops == 2 && starts == 3 && controller.state == .needsLogin(url: "https://login.tailscale.com/a/reauth")
        }
        XCTAssertTrue(reauthReady)
    }

    /// Exercises `PinnedTransport` through a real in-process SOCKS5 loopback proxy with `tsnet` credentials:
    /// verifies the SOCKS5 proxy receives the authenticated CONNECT request for the Tailscale address.
    @MainActor func testPinnedTransportRoutesThroughSocks5Proxy() async throws {
        let (port, receivedHost) = try await LocalSocks5Stub.start(expectedPassword: "test-socks-password")
        let phone = try ScratchPhone.identity()
        let proxy = PhoneTailscaleProxy(host: "127.0.0.1", port: port, password: "test-socks-password")
        let transport = PinnedTransport(pin: String(repeating: "0", count: 64), phone: phone, purpose: .pairing, proxy: proxy)
        defer { transport.close() }

        let answered = await transport.answers(at: ["100.64.0.99:8443"])
        XCTAssertFalse(answered, "Stub closes after recording CONNECT so 426 is not returned")
        XCTAssertFalse(transport.preflightAnswered)
        let host = await receivedHost()
        XCTAssertEqual(host, "100.64.0.99:8443", "PinnedTransport must dial the Tailscale target through the authenticated SOCKS5 proxy")
    }
}

/// Minimal in-process RFC 1928/1929 SOCKS5 stub that verifies `tsnet` username/password auth and records the CONNECT target.
private actor LocalSocks5Stub {
    private var target: String?

    func record(_ hostPort: String) { target = hostPort }
    func recorded() -> String? { target }

    static func start(expectedPassword: String) async throws -> (UInt16, @Sendable () async -> String?) {
        let stub = LocalSocks5Stub()
        let listener = try NWListener(using: .tcp, on: .any)
        let queue = DispatchQueue(label: "infinitary.test.socks5")
        let readyPort: UInt16 = try await withCheckedThrowingContinuation { cont in
            let resumed = OSAllocatedUnfairLock(initialState: false)
            listener.stateUpdateHandler = { state in
                switch state {
                case .ready:
                    if resumed.withLock({ let was = $0; $0 = true; return !was }), let port = listener.port?.rawValue {
                        cont.resume(returning: port)
                    }
                case .failed(let error):
                    if resumed.withLock({ let was = $0; $0 = true; return !was }) {
                        cont.resume(throwing: error)
                    }
                default: break
                }
            }
            listener.newConnectionHandler = { conn in
                conn.start(queue: queue)
                Self.handle(conn, expectedPassword: expectedPassword, stub: stub)
            }
            listener.start(queue: queue)
        }
        return (readyPort, {
            defer { listener.cancel() }
            return await stub.recorded()
        })
    }

    private static func handle(_ conn: NWConnection, expectedPassword: String, stub: LocalSocks5Stub) {
        conn.receive(minimumIncompleteLength: 2, maximumLength: 256) { data, _, _, _ in
            guard let data, data.count >= 2, data[0] == 0x05 else { conn.cancel(); return }
            // Require username/password auth (method 0x02)
            conn.send(content: Data([0x05, 0x02]), completion: .contentProcessed { _ in
                conn.receive(minimumIncompleteLength: 4, maximumLength: 512) { auth, _, _, _ in
                    guard let auth, auth.count >= 4, auth[0] == 0x01 else { conn.cancel(); return }
                    let ulen = Int(auth[1])
                    guard auth.count >= 3 + ulen else { conn.cancel(); return }
                    let user = String(data: auth.subdata(in: 2..<(2 + ulen)), encoding: .utf8)
                    let plen = Int(auth[2 + ulen])
                    guard auth.count >= 3 + ulen + plen else { conn.cancel(); return }
                    let pass = String(data: auth.subdata(in: (3 + ulen)..<(3 + ulen + plen)), encoding: .utf8)
                    guard user == "tsnet", pass == expectedPassword else {
                        conn.send(content: Data([0x01, 0x01]), completion: .contentProcessed { _ in conn.cancel() })
                        return
                    }
                    conn.send(content: Data([0x01, 0x00]), completion: .contentProcessed { _ in
                        conn.receive(minimumIncompleteLength: 10, maximumLength: 512) { req, _, _, _ in
                            guard let req, req.count >= 10, req[0] == 0x05, req[1] == 0x01, req[3] == 0x01 else {
                                conn.cancel(); return
                            }
                            let ip = "\(req[4]).\(req[5]).\(req[6]).\(req[7])"
                            let port = (UInt16(req[8]) << 8) | UInt16(req[9])
                            Task {
                                await stub.record("\(ip):\(port)")
                                // Reply with connection refused (0x05) so URLSession fails cleanly after proving proxy traversal.
                                conn.send(content: Data([0x05, 0x05, 0x00, 0x01, 0, 0, 0, 0, 0, 0]), completion: .contentProcessed { _ in
                                    conn.cancel()
                                })
                            }
                        }
                    })
                }
            })
        }
    }
}

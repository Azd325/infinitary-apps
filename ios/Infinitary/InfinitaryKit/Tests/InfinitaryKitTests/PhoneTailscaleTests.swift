import Foundation
import XCTest
@testable import InfinitaryKit

/// INF-9620 part 2: unit tests and bounded formal verification checks for embedded Tailscale routing, store, and lifecycle.
final class PhoneTailscaleTests: XCTestCase {
    private func makeDefaults() -> UserDefaults {
        let suite = "com.getinfinitary.tests.tailscale.\(UUID().uuidString)"
        let defaults = UserDefaults(suiteName: suite)!
        addTeardownBlock { UserDefaults(suiteName: suite)?.removePersistentDomain(forName: suite) }
        return defaults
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
    /// alters direct-first order on the next reconnect. Checked exhaustively over every subset of 4 representative
    /// addresses (local IPv4, local mDNS, Tailscale CGNAT IPv4, Tailscale MagicDNS .ts.net) x proxy nil/present.
    func testBoundedRoutePrecedenceDirectFirst() {
        let pool = [
            "192.168.1.10:8443",
            "mac-mini.local:8443",
            "100.99.161.42:8443",
            "infinitary-mac.tail1234.ts.net:8443",
        ]
        let proxy = PhoneTailscaleProxy(host: "127.0.0.1", port: 54321, password: "secret")
        var checked = 0
        for mask in 0..<(1 << pool.count) {
            let subset = pool.enumerated().compactMap { (idx, addr) in (mask & (1 << idx)) != 0 ? addr : nil }
            for maybeProxy in [nil, proxy] as [PhoneTailscaleProxy?] {
                checked += 1
                let plan1 = PhoneTailscaleRoutePolicy.dialPlan(addresses: subset, tailscaleProxy: maybeProxy, forTakeOver: false)
                let plan2 = PhoneTailscaleRoutePolicy.dialPlan(addresses: subset, tailscaleProxy: maybeProxy, forTakeOver: false)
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
                let hasTs = subset.contains(where: PhoneTailscaleRoutePolicy.isTailscaleAddress)
                if maybeProxy != nil && hasTs {
                    XCTAssertEqual(plan1.count, 2)
                    guard case .tailscale(let tsAddrs, let stepProxy) = plan1[1] else {
                        XCTFail("Second step must be Tailscale fallback for subset \(subset)")
                        return
                    }
                    XCTAssertEqual(stepProxy, proxy)
                    XCTAssertTrue(tsAddrs.allSatisfy(PhoneTailscaleRoutePolicy.isTailscaleAddress))
                } else {
                    XCTAssertEqual(plan1.count, 1)
                }
            }
        }
        XCTAssertEqual(checked, 32)
    }

    /// Formal verification (bounded check, Rule 2):
    /// Take over always connects directly and never emits a Tailscale proxy step, even when Tailscale is enabled and running.
    func testBoundedTakeOverStaysDirect() {
        let pool = [
            "192.168.1.10:8443",
            "100.99.161.42:8443",
            "infinitary-mac.tail1234.ts.net:8443",
        ]
        let proxy = PhoneTailscaleProxy(host: "127.0.0.1", port: 54321, password: "secret")
        var checked = 0
        for mask in 0..<(1 << pool.count) {
            let subset = pool.enumerated().compactMap { (idx, addr) in (mask & (1 << idx)) != 0 ? addr : nil }
            for maybeProxy in [nil, proxy] as [PhoneTailscaleProxy?] {
                checked += 1
                let tsAllowed = PhoneTailscaleRoutePolicy.tailscaleAddresses(from: subset, allowTailscale: true, forTakeOver: true)
                XCTAssertTrue(tsAllowed.isEmpty, "Take over must never select Tailscale addresses")
                let plan = PhoneTailscaleRoutePolicy.dialPlan(addresses: subset, tailscaleProxy: maybeProxy, forTakeOver: true)
                for step in plan {
                    if case .tailscale = step {
                        XCTFail("Take over dial plan must never include a Tailscale step")
                    }
                }
            }
        }
        XCTAssertEqual(checked, 16)
    }

    @MainActor func testControllerLifecycleAndProxy() async throws {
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
        try await Task.sleep(for: .milliseconds(150))
        let active = await controller.activeProxy()
        XCTAssertEqual(active, proxy)
        let starts = await standIn.startCount
        XCTAssertEqual(starts, 1)

        controller.deactivateForBackground()
        try await Task.sleep(for: .milliseconds(50))
        XCTAssertEqual(controller.state, .stopped)
        let stops = await standIn.stopCount
        XCTAssertEqual(stops, 1)

        controller.activateForShortcut()
        try await Task.sleep(for: .milliseconds(150))
        let shortcutProxy = await controller.activeProxy()
        XCTAssertEqual(shortcutProxy, proxy)
    }
}

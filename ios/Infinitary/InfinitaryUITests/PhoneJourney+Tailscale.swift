import Foundation
import Network
import os
import XCTest

/// INF-9620 part 2: embedded Tailscale in this app on the phone, using the stand-in Tailscale backend and a real
/// local SOCKS5 proxy forwarding to the test home when direct addresses are bypassed.
extension PhoneJourney {
    /// Verifies Settings -> Devices -> Tailscale in this app: off by default with the free-account sign-up link,
    /// toggling on shows the signed-in device name and IP under the running stand-in with a real SOCKS5 proxy,
    /// and expired key shows Sign in again.
    func testTailscaleInApp() async throws {
        let proxyPort = try await TailscaleJourneySocks5Proxy.start(password: "journey-socks-pass")
        app.launchEnvironment["INFINITARY_TEST_TAILSCALE"] = "running"
        app.launchEnvironment["INFINITARY_TEST_TAILSCALE_PROXY"] = "127.0.0.1:\(proxyPort):journey-socks-pass"
        try await launchFresh()
        try await join()

        let settings = app.buttons["phone-settings"]
        XCTAssertTrue(settings.waitForPresence(timeout: 10), app.debugDescription)
        tapOnPhone(settings)
        let devices = app.buttons["phone-settings-devices"]
        XCTAssertTrue(devices.waitForPresence(timeout: 10), app.debugDescription)
        tapOnPhone(devices)

        let section = app.otherElements["tailscale-section"]
        XCTAssertTrue(section.waitForPresence(timeout: 10), app.debugDescription)
        let toggle = app.switches["tailscale-toggle"]
        XCTAssertTrue(toggle.waitForPresence(timeout: 10), app.debugDescription)
        XCTAssertEqual(toggle.value as? String, "0", "Tailscale in this app must start off by default")
        XCTAssertTrue(app.links["tailscale-signup"].exists, "Free Tailscale account sign-up link must show while off")
        picture("tailscale-settings-off")

        tapOnPhone(toggle)
        let state = app.staticTexts["tailscale-state"]
        XCTAssertTrue(state.waitForPresence(timeout: 10), app.debugDescription)
        XCTAssertEqual(
            waitForPhonePredicate(NSPredicate(format: "label CONTAINS '100.64.0.42'"), object: state, timeout: 10),
            .completed,
            "Turning on Tailscale in this app must show the signed-in device and IP: \(state.label)"
        )
        picture("tailscale-settings-on")

        // Relaunch with key-expired stand-in and confirm Sign in again shows.
        app.terminate()
        app.launchEnvironment["INFINITARY_TEST_TAILSCALE"] = "key-expired"
        app.launch()
        XCTAssertTrue(settings.waitForPresence(timeout: 15), app.debugDescription)
        tapOnPhone(settings)
        XCTAssertTrue(devices.waitForPresence(timeout: 10), app.debugDescription)
        tapOnPhone(devices)
        let signInAgain = app.buttons["tailscale-sign-in-again"]
        XCTAssertTrue(signInAgain.waitForPresence(timeout: 10), "Expired key must offer Sign in again: \(app.debugDescription)")
        picture("tailscale-settings-expired")
        closeComputerDetails()
    }
}

/// Minimal authenticated RFC 1928/1929 SOCKS5 proxy on 127.0.0.1 for the Tailscale stand-in journey.
private enum TailscaleJourneySocks5Proxy {
    static func start(password: String) async throws -> UInt16 {
        let listener = try NWListener(using: .tcp, on: .any)
        let queue = DispatchQueue(label: "infinitary.journey.socks5")
        return try await withCheckedThrowingContinuation { cont in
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
            listener.newConnectionHandler = { client in
                client.start(queue: queue)
                handle(client, password: password, queue: queue)
            }
            listener.start(queue: queue)
        }
    }

    private static func handle(_ client: NWConnection, password: String, queue: DispatchQueue) {
        client.receive(minimumIncompleteLength: 2, maximumLength: 256) { data, _, _, _ in
            guard let data, data.count >= 2, data[0] == 0x05 else { client.cancel(); return }
            client.send(content: Data([0x05, 0x02]), completion: .contentProcessed { _ in
                client.receive(minimumIncompleteLength: 4, maximumLength: 512) { auth, _, _, _ in
                    guard let auth, auth.count >= 4, auth[0] == 0x01 else { client.cancel(); return }
                    let ulen = Int(auth[1])
                    guard auth.count >= 3 + ulen else { client.cancel(); return }
                    let user = String(data: auth.subdata(in: 2..<(2 + ulen)), encoding: .utf8)
                    let plen = Int(auth[2 + ulen])
                    guard auth.count >= 3 + ulen + plen else { client.cancel(); return }
                    let pass = String(data: auth.subdata(in: (3 + ulen)..<(3 + ulen + plen)), encoding: .utf8)
                    guard user == "tsnet", pass == password else {
                        client.send(content: Data([0x01, 0x01]), completion: .contentProcessed { _ in client.cancel() })
                        return
                    }
                    client.send(content: Data([0x01, 0x00]), completion: .contentProcessed { _ in
                        client.receive(minimumIncompleteLength: 10, maximumLength: 512) { req, _, _, _ in
                            guard let req, req.count >= 10, req[0] == 0x05, req[1] == 0x01, req[3] == 0x01 else {
                                client.cancel(); return
                            }
                            let port = (UInt16(req[8]) << 8) | UInt16(req[9])
                            let upstream = NWConnection(host: .ipv4(.loopback), port: NWEndpoint.Port(rawValue: port)!, using: .tcp)
                            upstream.stateUpdateHandler = { state in
                                switch state {
                                case .ready:
                                    client.send(content: Data([0x05, 0x00, 0x00, 0x01, 127, 0, 0, 1, req[8], req[9]]), completion: .contentProcessed { _ in
                                        pipe(from: client, to: upstream)
                                        pipe(from: upstream, to: client)
                                    })
                                case .failed:
                                    client.cancel()
                                default: break
                                }
                            }
                            upstream.start(queue: queue)
                        }
                    })
                }
            })
        }
    }

    private static func pipe(from src: NWConnection, to dst: NWConnection) {
        src.receive(minimumIncompleteLength: 1, maximumLength: 65536) { data, _, isComplete, error in
            if let data, !data.isEmpty {
                dst.send(content: data, completion: .contentProcessed { sendErr in
                    if sendErr != nil { src.cancel(); dst.cancel(); return }
                    if isComplete || error != nil { dst.cancel() } else { pipe(from: src, to: dst) }
                })
            } else {
                src.cancel(); dst.cancel()
            }
        }
    }
}

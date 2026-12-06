import Foundation

extension ReadOnlySession {
    struct Dialed: @unchecked Sendable {
        let address: String
        let transport: PinnedTransport?
        let socket: any PhoneSocket
        let overTailscale: Bool
    }

    private enum Dial: Sendable { case opened(Dialed), failed(status: Int?), timedOut }
    private struct Attempt: Sendable {
        let address: String
        let transport: PinnedTransport
        let delay: Duration
        let overTailscale: Bool
    }

    private nonisolated static func open(_ attempt: Attempt) async -> Dial {
        if attempt.delay > .zero { try? await Task.sleep(for: attempt.delay) }
        if Task.isCancelled { attempt.transport.close(); return .failed(status: nil) }
        guard let socket = try? attempt.transport.socket(at: attempt.address) else {
            attempt.transport.close(); return .failed(status: nil)
        }
        do {
            try await attempt.transport.opened()
            return .opened(Dialed(address: attempt.address, transport: attempt.transport, socket: socket, overTailscale: attempt.overTailscale))
        } catch {
            return .failed(status: (socket.response as? HTTPURLResponse)?.statusCode)
        }
    }

    private nonisolated static func openTailscale(
        _ addresses: [String],
        pin: String,
        phone: PhoneIdentity,
        proxy: PhoneTailscaleProxy
    ) async -> Dial {
        let attempts = addresses.map {
            Attempt(
                address: $0,
                transport: PinnedTransport(pin: pin, phone: phone, purpose: .connection, proxy: proxy),
                delay: .zero,
                overTailscale: true
            )
        }
        guard !attempts.isEmpty else { return .failed(status: nil) }
        var kept: PinnedTransport?
        defer { for attempt in attempts where attempt.transport !== kept { attempt.transport.close() } }
        return await withTaskGroup(of: Dial.self) { group in
            for attempt in attempts { group.addTask { await Self.open(attempt) } }
            var lastStatus: Int?
            for await outcome in group {
                switch outcome {
                case .opened(let dialed):
                    group.cancelAll()
                    kept = dialed.transport
                    return .opened(dialed)
                case .failed(let status):
                    if let status { lastStatus = status }
                case .timedOut:
                    break
                }
            }
            return .failed(status: lastStatus)
        }
    }

    /// Executes `PhoneTailscaleRoutePolicy.dialPlan` in a single round bounded by `ReadOnlySession.dialLimit`:
    /// saved direct addresses start immediately (private first, rest after `privateLead`), and Tailscale proxy
    /// attempts join after `PhoneTailscaleRoutePolicy.tailscaleLead` (1.5 s) — asking for the proxy only when
    /// the Tailscale step starts so a device still starting at t=0 still dials in the same round.
    func dial(_ addresses: [String], generation current: Int) async -> Dialed? {
        guard let phone = dialPhone else { return nil }
        let tailscaleEnabled = tailscaleEnabledProvider?() ?? (tailscaleProxyProvider != nil)
        let steps = PhoneTailscaleRoutePolicy.dialPlan(addresses: addresses, tailscaleEnabled: tailscaleEnabled)
        var directAttempts: [Attempt] = []
        var tailscaleSteps: [([String], Duration)] = []
        for step in steps {
            switch step {
            case .direct(let directAddresses):
                let lead = directAddresses.contains(where: PhoneAddresses.isPrivate) ? Self.privateLead : .zero
                for address in directAddresses {
                    directAttempts.append(Attempt(
                        address: address,
                        transport: PinnedTransport(pin: mac.pin, phone: phone, purpose: .connection, proxy: nil),
                        delay: PhoneAddresses.isPrivate(address) ? .zero : lead,
                        overTailscale: false
                    ))
                }
            case .tailscale(let tsAddresses, let delay):
                tailscaleSteps.append((tsAddresses, delay))
            }
        }
        guard !directAttempts.isEmpty || !tailscaleSteps.isEmpty else { return nil }
        let pin = mac.pin
        let proxyProvider = tailscaleProxyProvider
        var kept: PinnedTransport?
        defer { for attempt in directAttempts where attempt.transport !== kept { attempt.transport.close() } }
        return await withTaskGroup(of: Dial.self) { group in
            for attempt in directAttempts { group.addTask { await Self.open(attempt) } }
            for (tsAddresses, delay) in tailscaleSteps {
                group.addTask {
                    if delay > .zero { try? await Task.sleep(for: delay) }
                    guard !Task.isCancelled, let proxy = await proxyProvider?() else { return .failed(status: nil) }
                    return await Self.openTailscale(tsAddresses, pin: pin, phone: phone, proxy: proxy)
                }
            }
            group.addTask { try? await Task.sleep(for: Self.dialLimit); return .timedOut }
            var left = directAttempts.count + tailscaleSteps.count
            for await outcome in group {
                guard alive(current) else { break }
                switch outcome {
                case .opened(let dialed):
                    group.cancelAll()
                    kept = dialed.transport
                    return dialed
                case .failed(let status):
                    if recordDialFailure(status: status) {
                        group.cancelAll()
                        return nil
                    }
                    left -= 1
                    if left == 0 { group.cancelAll(); return nil }
                case .timedOut:
                    group.cancelAll()
                    return nil
                }
            }
            group.cancelAll()
            return nil
        }
    }
}

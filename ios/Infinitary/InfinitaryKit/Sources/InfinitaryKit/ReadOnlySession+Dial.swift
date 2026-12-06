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

    /// Executes `PhoneTailscaleRoutePolicy.dialPlan` in a single round bounded by `ReadOnlySession.dialLimit`:
    /// saved direct addresses start immediately (private first, rest after `privateLead`), and Tailscale proxy
    /// attempts join after `PhoneTailscaleRoutePolicy.tailscaleLead` (1.5 s) so whichever opens first wins.
    func dial(_ addresses: [String], generation current: Int) async -> Dialed? {
        guard let phone = dialPhone else { return nil }
        let proxy = await tailscaleProxyProvider?()
        let steps = PhoneTailscaleRoutePolicy.dialPlan(addresses: addresses, tailscaleProxy: proxy)
        var attempts: [Attempt] = []
        for step in steps {
            switch step {
            case .direct(let directAddresses):
                let lead = directAddresses.contains(where: PhoneAddresses.isPrivate) ? Self.privateLead : .zero
                for address in directAddresses {
                    attempts.append(Attempt(
                        address: address,
                        transport: PinnedTransport(pin: mac.pin, phone: phone, purpose: .connection, proxy: nil),
                        delay: PhoneAddresses.isPrivate(address) ? .zero : lead,
                        overTailscale: false
                    ))
                }
            case .tailscale(let tsAddresses, let stepProxy, let delay):
                for address in tsAddresses {
                    attempts.append(Attempt(
                        address: address,
                        transport: PinnedTransport(pin: mac.pin, phone: phone, purpose: .connection, proxy: stepProxy),
                        delay: delay,
                        overTailscale: true
                    ))
                }
            }
        }
        guard !attempts.isEmpty else { return nil }
        var kept: PinnedTransport?
        defer { for attempt in attempts where attempt.transport !== kept { attempt.transport.close() } }
        return await withTaskGroup(of: Dial.self) { group in
            for attempt in attempts { group.addTask { await Self.open(attempt) } }
            group.addTask { try? await Task.sleep(for: Self.dialLimit); return .timedOut }
            var left = attempts.count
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

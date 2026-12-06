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

    /// Executes `PhoneTailscaleRoutePolicy.dialPlan` in order: saved direct addresses always dial first; only if
    /// none answers does the round try Tailscale addresses through the phone's own Tailscale device.
    func dial(_ addresses: [String], generation current: Int) async -> Dialed? {
        guard let phone = dialPhone else { return nil }
        let proxy = await tailscaleProxyProvider?()
        for step in PhoneTailscaleRoutePolicy.dialPlan(addresses: addresses, tailscaleProxy: proxy) {
            guard alive(current) else { return nil }
            switch step {
            case .direct(let directAddresses):
                if let dialed = await dialStep(directAddresses, phone: phone, proxy: nil, generation: current) {
                    return dialed
                }
            case .tailscale(let tsAddresses, let stepProxy):
                if let dialed = await dialStep(tsAddresses, phone: phone, proxy: stepProxy, generation: current) {
                    return dialed
                }
            }
        }
        return nil
    }

    private func dialStep(_ addresses: [String], phone: PhoneIdentity, proxy: PhoneTailscaleProxy?, generation current: Int) async -> Dialed? {
        let lead = proxy == nil && addresses.contains(where: PhoneAddresses.isPrivate) ? Self.privateLead : .zero
        let attempts = addresses.map { address in
            Attempt(address: address, transport: PinnedTransport(pin: mac.pin, phone: phone, purpose: .connection, proxy: proxy),
                    delay: (proxy == nil && PhoneAddresses.isPrivate(address)) ? .zero : lead,
                    overTailscale: proxy != nil)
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

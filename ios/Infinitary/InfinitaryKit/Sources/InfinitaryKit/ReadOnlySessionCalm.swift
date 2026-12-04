import Foundation

extension ReadOnlySession {
    /// Reads the computer's calm first mate at each welcome; a look push carries each later change.
    func readCalmFirstmate() {
        guard homeCalmsFirstmate, contact == "in-reach" else { return }
        Task { [weak self] in
            guard let value = try? await self?.request(.calmFirstmate, as: PhoneJSON.self), let self, self.homeCalmsFirstmate,
                  case .bool(let on) = value["on"] else { return }
            self.calmFirstmate = on
        }
    }

    /// The phone's calm first mate switch: the computer's own look changes, and every screen of it follows.
    public func setCalmFirstmate(_ on: Bool) async throws {
        let value = try await request(.calmFirstmateSet, args: [["on": on]], as: PhoneJSON.self)
        calmFirstmate = value["on"].flag
    }
}

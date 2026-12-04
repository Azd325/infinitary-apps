import Foundation

/// The calm first mate (calm.ts, docs/ios.md, "The calm first mate"), from the desktop's own numbers: the rings rest
/// as on the app icon while listening, every other state turns no faster than the idle drift, and a light rises from
/// off to full in no less than `riseS` and falls in no less than `fallS`, so nothing flashes.
struct CharacterCalm: Sendable, Equatable {
    static var tuning: [String: Double] { CharacterCatalog.shared.calm }
    static var riseS: Double { tuning["riseS"]! }
    static var fallS: Double { tuning["fallS"]! }
    static var breathS: Double { tuning["breathS"]! }
    static var breathMax: Double { tuning["breathMax"]! }
    static var driftSa: Double { tuning["driftSa"]! }
    static var driftSb: Double { tuning["driftSb"]! }
    /// The rings' rest angles (outer, inner): outer point up, inner flat side up.
    static var rest: [Double] { [tuning["restOuter"]!, tuning["restInner"]!] }

    /// The rings' own light while listening, the reply's glow and the cinch's lift, each moved only at the fade rates.
    var ring = 0.0, replyGlow = 0.0, lift = 0.0
    /// When listening began, seconds on the scene's clock, for the slow breath's phase.
    var listenAt = 0.0
    var wasListening = false

    /// One frame's step of a light toward where it is going, bounded by the fade rates.
    static func fade(_ from: Double, toward target: Double, dt: Double) -> Double {
        from + max(-dt / fallS, min(dt / riseS, target - from))
    }

    /// The slow breath's ring light `since` seconds after listening began.
    static func breath(_ since: Double) -> Double {
        breathMax * (0.5 - 0.5 * cos(since / breathS * 2 * .pi))
    }

    static func drift(_ rate: Double, limit: Double) -> Double { max(-limit, min(limit, rate)) }

    mutating func step(listening: Bool, replyGlow: Double, lift: Double, dt: Double, now: Double) {
        if listening && !wasListening { listenAt = now }
        wasListening = listening
        ring = Self.fade(ring, toward: listening ? Self.breath(now - listenAt) : 0, dt: dt)
        self.replyGlow = Self.fade(self.replyGlow, toward: replyGlow, dt: dt)
        self.lift = Self.fade(self.lift, toward: lift, dt: dt)
    }

    /// The light on ring `ring` (0 outer, 1 inner).
    func light(ring index: Int) -> Double { ring * (index == 0 ? 1 : 0.85) }
}

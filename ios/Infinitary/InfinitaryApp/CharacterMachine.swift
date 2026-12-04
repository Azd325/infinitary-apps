import Foundation

/// Native counterpart of character/machine.ts. Real inputs win; emotes never invent activity. Like the desktop's, it
/// starts no fidget of its own (the calm first mate, CharacterCalm): a fidget plays only when a caller names its variant.
struct CharacterMachine {
    enum Mode: String, CaseIterable, Sendable {
        case idle, listening, working, greet, celebrate, ponder, confused, fidget, nod, salute, tick, tuck, aww
        var reply: Bool { [.nod, .salute, .tick, .tuck, .aww].contains(self) }
    }
    typealias Emote = Mode
    enum Fidget: String, CaseIterable, Sendable { case roll, yawn, orbit, orion, dipper, saturn, galaxy, algol, tunnel, sphere, corkscrew, supernova, shower, storm, fireball, blackhole }
    static func seconds(_ mode: Mode) -> Double? { CharacterCatalog.shared.durations[mode.rawValue].map { $0 / 1000 } }
    private(set) var mode = Mode.idle
    private(set) var variant: Fidget?
    private var busy = false
    private var enteredAt: Double
    private var heldReply: Emote?

    init(now: Double) { enteredAt = now }
    private mutating func go(_ to: Mode, _ now: Double) {
        mode = to; enteredAt = now
        if to != .fidget { variant = nil }
    }
    mutating func setInputs(listening: Bool, busy: Bool, now: Double) {
        let fell = !busy && self.busy
        self.busy = busy
        let reply = fell ? heldReply : nil
        if fell { heldReply = nil }
        if listening { if mode != .listening { go(.listening, now) }; return }
        if mode == .listening { go(busy ? .working : .idle, now); return }
        if Self.seconds(mode) != nil { return }
        if let reply { go(reply, now); return }
        if mode == .idle && busy { go(.working, now) }
        if mode == .working && !busy { go(.idle, now) }
    }
    @discardableResult mutating func request(_ emote: Emote, now: Double, variant: Fidget? = nil) -> Bool {
        guard Self.seconds(emote) != nil else { return false }
        if busy && emote.reply {
            if let heldReply { return heldReply == emote }
            heldReply = emote; return true
        }
        guard mode == .idle || mode == .working else { return false }
        if emote == .fidget {
            guard let variant else { return false }
            self.variant = variant
        }
        go(emote, now); return true
    }
    private var duration: Double? {
        if mode == .fidget { return (CharacterCatalog.shared.fidgets[(variant ?? .roll).rawValue] ?? 2300) / 1000 }
        return Self.seconds(mode)
    }
    mutating func update(now: Double) -> (mode: Mode, progress: Double) {
        if let duration, now - enteredAt >= duration {
            go(busy ? .working : .idle, now)
        }
        return (mode, duration.map { min(1, max(0, now - enteredAt) / $0) } ?? 0)
    }
}

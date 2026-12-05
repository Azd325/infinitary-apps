import Foundation
import Observation

/// Opening Usage's Wrapped picture on the phone (docs/ios.md, "Settings pages in the computer's words"): asks the
/// computer for the 1080 x 1350 PNG drawn with its saved options (`inf:usage:wrapped-picture`), writes a temporary
/// copy into `PhoneCardFileStore`, and hands it to the system viewer (Quick Look), where Share posts it. The copy
/// goes when the viewer closes (`shown` set to nil) and when this view leaves; a start of the app sweeps any left
/// behind (`PhoneCardFileStore.shared.sweep`).
@MainActor @Observable public final class PhoneWrappedPictureOpening {
    private static let pngSignature: [UInt8] = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]

    public private(set) var loading = false
    public private(set) var failure: String?
    /// The viewer's binding: its close sets nil, which removes the temporary copy it showed.
    public var shown: URL? {
        didSet {
            guard let oldValue, oldValue != shown else { return }
            store.remove(oldValue)
            if leftovers.copy == oldValue { leftovers.copy = nil }
        }
    }

    @ObservationIgnored private let store: PhoneCardFileStore
    @ObservationIgnored private let leftovers: PhoneWrappedPictureLeftovers

    public init(store: PhoneCardFileStore = .shared) {
        self.store = store
        leftovers = PhoneWrappedPictureLeftovers(store: store)
    }

    /// The running fetch, for a test to await.
    var pending: Task<Void, Never>? { leftovers.fetch }

    /// Asks the computer for the Wrapped PNG and opens it in the system viewer.
    public func open(read: @escaping @Sendable () async throws -> PhoneJSON) {
        guard !loading, shown == nil else { return }
        let store = store
        failure = nil
        loading = true
        leftovers.fetch = Task { [weak self] in
            do {
                let answer = try await read()
                try Task.checkCancellation()
                let copy = try Self.writeCopy(from: answer, into: store)
                guard !Task.isCancelled, let self else { store.remove(copy); return }
                loading = false; leftovers.fetch = nil
                leftovers.copy = copy
                shown = copy
            } catch {
                guard !Task.isCancelled, let self else { return }
                loading = false; leftovers.fetch = nil
                failure = error.localizedDescription
            }
        }
    }

    /// Decodes `{ name, data }` from `inf:usage:wrapped-picture`, checks the PNG header and writes a temporary copy.
    public static func writeCopy(from answer: PhoneJSON, into store: PhoneCardFileStore) throws -> URL {
        guard let name = answer["name"].text, !name.isEmpty,
              let encoded = answer["data"].text, !encoded.isEmpty,
              let bytes = Data(base64Encoded: encoded),
              bytes.count >= pngSignature.count,
              bytes.prefix(pngSignature.count).elementsEqual(pngSignature)
        else { throw PhoneCardFileRefusal.mismatch }
        let manager = FileManager.default
        let folder = store.root.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try manager.createDirectory(at: folder, withIntermediateDirectories: true, attributes: protection)
        do {
            let copy = folder.appendingPathComponent(PhoneCardFileStore.copyName(name))
            guard manager.createFile(atPath: copy.path, contents: bytes, attributes: protection) else {
                throw CocoaError(.fileWriteUnknown)
            }
            return copy
        } catch {
            try? manager.removeItem(at: folder)
            throw error
        }
    }

    private static var protection: [FileAttributeKey: Any]? {
        #if os(iOS)
        [.protectionKey: FileProtectionType.completeUnlessOpen]
        #else
        nil
        #endif
    }
}

/// What a Wrapped open leaves behind, ended with its owner: the read stops and the temporary copy goes.
private final class PhoneWrappedPictureLeftovers {
    let store: PhoneCardFileStore
    var fetch: Task<Void, Never>?
    var copy: URL?
    init(store: PhoneCardFileStore) { self.store = store }
    deinit {
        fetch?.cancel()
        if let copy { store.remove(copy) }
    }
}

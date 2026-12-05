import Foundation

/// Why opening Usage's Wrapped picture stopped before a PNG could be shown.
public enum PhoneWrappedPictureRefusal: LocalizedError, Equatable, Sendable {
    /// The reply from `inf:usage:wrapped-picture` was missing a name or valid PNG bytes.
    case invalid
    public var errorDescription: String? {
        switch self {
        case .invalid: PhoneMessages.phoneWrappedPictureInvalid()
        }
    }
}

/// Decodes `{ name, data }` from `inf:usage:wrapped-picture`, checks the PNG signature and writes a temporary copy
/// into `PhoneCardFileStore` for `PhoneCardFileOpening` to hand to Quick Look (docs/ios.md, "Settings pages in the
/// computer's words").
public enum PhoneWrappedPicture {
    public static let id = "usage-wrapped"
    private static let pngSignature: [UInt8] = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]

    public static func writeCopy(from answer: PhoneJSON, into store: PhoneCardFileStore) throws -> URL {
        guard let name = answer["name"].text, !name.isEmpty,
              let encoded = answer["data"].text, !encoded.isEmpty,
              let bytes = Data(base64Encoded: encoded),
              bytes.count >= pngSignature.count,
              bytes.prefix(pngSignature.count).elementsEqual(pngSignature)
        else { throw PhoneWrappedPictureRefusal.invalid }
        let manager = FileManager.default
        let folder = store.root.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try manager.createDirectory(at: folder, withIntermediateDirectories: true, attributes: PhoneCardFileStore.fileProtection)
        do {
            let safeName = PhoneCardFileStore.copyName(name)
            let fileName = safeName.lowercased().hasSuffix(".png") ? safeName : "\(safeName).png"
            let copy = folder.appendingPathComponent(fileName)
            guard manager.createFile(atPath: copy.path, contents: bytes, attributes: PhoneCardFileStore.fileProtection) else {
                throw CocoaError(.fileWriteUnknown)
            }
            return copy
        } catch {
            try? manager.removeItem(at: folder)
            throw error
        }
    }
}

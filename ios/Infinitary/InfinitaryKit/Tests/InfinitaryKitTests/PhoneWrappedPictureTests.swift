import Foundation
import Testing
@testable import InfinitaryKit

/// INF-8916 part wrapped-phone: opening Usage's Wrapped picture asks the computer for the PNG drawn with its saved
/// options, writes a temporary copy inside `PhoneCardFileStore`, hands it to Quick Look via `PhoneCardFileOpening`,
/// and removes the copy when the viewer closes or the page leaves.
struct PhoneWrappedPictureTests {
    /// Minimal valid 1x1 PNG bytes.
    private static let pngBase64 =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYGCQAAAABQAB/4k6eQAAAABJRU5ErkJggg=="

    private static func store() throws -> PhoneCardFileStore {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("wrapped-tests-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return PhoneCardFileStore(root: dir)
    }

    @Test @MainActor func writesCopyForViewerAndRemovesOnClose() async throws {
        let store = try Self.store()
        defer { store.sweep() }
        let opening = PhoneCardFileOpening(store: store)
        opening.open(id: PhoneWrappedPicture.id) { store in
            try PhoneWrappedPicture.writeCopy(
                from: .object(["name": .string("Infinitary Wrapped 2026.png"), "data": .string(Self.pngBase64)]),
                into: store)
        }
        await opening.pending?.value

        let copy = try #require(opening.shown)
        #expect(copy.lastPathComponent == "Infinitary Wrapped 2026.png")
        #expect(FileManager.default.fileExists(atPath: copy.path))
        #expect(opening.failures[PhoneWrappedPicture.id] == nil)
        #expect(opening.reading == nil)

        opening.shown = nil
        #expect(!FileManager.default.fileExists(atPath: copy.path))
        let remaining = (try? FileManager.default.contentsOfDirectory(atPath: store.root.path)) ?? []
        #expect(remaining.isEmpty)
    }

    @Test @MainActor func removesCopyWhenOwnerLeavesWhileViewerIsOpen() async throws {
        let store = try Self.store()
        defer { store.sweep() }
        var opening: PhoneCardFileOpening? = PhoneCardFileOpening(store: store)
        opening?.open(id: PhoneWrappedPicture.id) { store in
            try PhoneWrappedPicture.writeCopy(
                from: .object(["name": .string("Infinitary Wrapped 2026.png"), "data": .string(Self.pngBase64)]),
                into: store)
        }
        await opening?.pending?.value
        let copy = try #require(opening?.shown)
        #expect(FileManager.default.fileExists(atPath: copy.path))

        opening = nil
        #expect(!FileManager.default.fileExists(atPath: copy.path))
    }

    @Test @MainActor func refusesNonPngDataAndLeavesNoFolderBehind() async throws {
        let store = try Self.store()
        defer { store.sweep() }
        let opening = PhoneCardFileOpening(store: store)
        opening.open(id: PhoneWrappedPicture.id) { store in
            try PhoneWrappedPicture.writeCopy(
                from: .object(["name": .string("Infinitary Wrapped 2026.png"), "data": .string(Data("not a png".utf8).base64EncodedString())]),
                into: store)
        }
        await opening.pending?.value

        #expect(opening.shown == nil)
        #expect(opening.failures[PhoneWrappedPicture.id] == PhoneWrappedPictureRefusal.invalid.localizedDescription)
        #expect(opening.failures[PhoneWrappedPicture.id]?.contains("card") == false)
        let remaining = (try? FileManager.default.contentsOfDirectory(atPath: store.root.path)) ?? []
        #expect(remaining.isEmpty)
    }

    @Test @MainActor func surfacesComputerRefusalWords() async throws {
        struct Refused: LocalizedError { var errorDescription: String? { "Nothing to draw yet." } }
        let store = try Self.store()
        defer { store.sweep() }
        let opening = PhoneCardFileOpening(store: store)
        opening.open(id: PhoneWrappedPicture.id) { _ in throw Refused() }
        await opening.pending?.value

        #expect(opening.shown == nil)
        #expect(opening.reading == nil)
        #expect(opening.failures[PhoneWrappedPicture.id] == "Nothing to draw yet.")
    }
}

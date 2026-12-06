import XCTest

/// INF-9620 part 2: embedded Tailscale in this app on the phone, using the stand-in Tailscale backend.
extension PhoneJourney {
    /// Verifies Settings -> Devices -> Tailscale in this app: off by default with the free-account sign-up link,
    /// toggling on shows the signed-in device name and IP under the running stand-in, and expired key shows Sign in again.
    func testTailscaleInApp() async throws {
        app.launchEnvironment["INFINITARY_TEST_TAILSCALE"] = "running"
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

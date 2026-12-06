import XCTest

/// The cards-swipe part (scripts/phone-test-plan.ts): INF-9611 Swipe to decide on iPhone and iPad.
/// Result: Settings -> Appearance shows Swipe to decide off by default; turning it on switches Home to a deck where
/// throwing right presses the main choice with 4-second Undo, throwing left presses one non-danger other button or opens
/// the popover menu for 2+ other buttons or a red choice, a tap elsewhere closes the menu without sending, an unanswered
/// required question resists until answered, and a note thrown left is put aside.
extension PhoneJourney {
    func testCardsSwipeToDecide() async throws {
        try await launchJoined()
        let fixture = try await home("swipe-decide-fixture")
        let direct = try XCTUnwrap(fixture["direct"] as? String)
        let menu = try XCTUnwrap(fixture["menu"] as? String)
        let red = try XCTUnwrap(fixture["red"] as? String)
        let question = try XCTUnwrap(fixture["question"] as? String)
        let note = try XCTUnwrap(fixture["note"] as? String)

        // 1. Settings -> Appearance: Swipe to decide starts off by default; turn it on.
        tapOnPhone(app.buttons["phone-settings"])
        let appearanceRow = app.buttons["phone-settings-appearance"]
        XCTAssertTrue(appearanceRow.waitForPresence(timeout: 10), app.debugDescription)
        tapOnPhone(appearanceRow)
        let toggle = app.switches["phone-swipe-to-decide"].firstMatch
        XCTAssertTrue(toggle.waitForPresence(timeout: 10), app.debugDescription)
        XCTAssertEqual(toggle.value as? String, "0", "Swipe to decide must start off by default")
        picture("swipe-settings-off")
        tapOnPhone(toggle)
        XCTAssertEqual(waitForPhonePredicate(NSPredicate(format: "value == '1'"), object: toggle, timeout: 10),
                       .completed, "Swipe to decide did not turn on")
        picture("swipe-settings-on")
        closeComputerDetails()

        // 2. Deck on Home: throw right on `direct`, see Undo capsule, tap Undo -> card returns unsent.
        showCard(direct)
        waitForShownBodyRevealed()
        picture("swipe-deck")
        throwCard(right: true, from: cardHeading(direct))
        let undo = app.buttons["swipe-undo"].firstMatch
        XCTAssertTrue(undo.waitForPresence(timeout: 10), "Throw right must show the Undo capsule: \(app.debugDescription)")
        picture("swipe-undo-capsule")
        tapOnPhone(undo)
        XCTAssertTrue(cardHeading(direct).waitForPresence(timeout: 10), "Undo must return the card to the deck")

        // 3. Throw left on `direct`: single non-danger other button (`Not now`) is pressed directly.
        waitForShownBodyRevealed()
        throwCard(right: false, from: cardHeading(direct))
        XCTAssertTrue(undo.waitForPresence(timeout: 10), "Direct left throw must enter Undo hold")

        // 4. Multi-button card (`menu`): throw left opens popover menu; tap elsewhere closes without sending;
        //    throw left again and pick a row -> enters Undo hold.
        showCard(menu)
        waitForShownBodyRevealed()
        throwCard(right: false, from: cardHeading(menu))
        let deferRow = app.buttons["swipe-menu-row-defer"].firstMatch
        let abandonRow = app.buttons["swipe-menu-row-abandon"].firstMatch
        XCTAssertTrue(deferRow.waitForPresence(timeout: 10), "Multi-button left throw must open the popover menu: \(app.debugDescription)")
        XCTAssertTrue(abandonRow.exists, "Menu must include the card's no row")
        XCTAssertLessThan(deferRow.frame.minY, abandonRow.frame.minY, "Card's no must sit lowest, nearest the thumb")
        picture("swipe-menu-open")

        // Tap outside the popover (near top of screen) to dismiss without sending.
        tapOnPhone(app.windows.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)))
        XCTAssertTrue(deferRow.waitForAbsence(timeout: 10), "Outside tap must close the menu")
        XCTAssertTrue(cardHeading(menu).waitForPresence(timeout: 10), "Closing the menu must keep the card on Home")

        // Throw left again and pick Save and defer (after 300ms wake delay).
        throwCard(right: false, from: cardHeading(menu))
        XCTAssertTrue(deferRow.waitForPresence(timeout: 10), app.debugDescription)
        try await Task.sleep(for: .milliseconds(400))
        tapOnPhone(deferRow)
        XCTAssertTrue(undo.waitForPresence(timeout: 10), "Picking a menu row must enter Undo hold")

        // 5. Red-only other button (`red`): throw left opens a 1-row red menu instead of pressing directly.
        showCard(red)
        waitForShownBodyRevealed()
        throwCard(right: false, from: cardHeading(red))
        let discardRow = app.buttons["swipe-menu-row-discard"].firstMatch
        XCTAssertTrue(discardRow.waitForPresence(timeout: 10), "Red-only other button must open a one-row menu: \(app.debugDescription)")
        picture("swipe-menu-red")
        tapOnPhone(app.windows.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)))
        XCTAssertTrue(discardRow.waitForAbsence(timeout: 10), app.debugDescription)
        XCTAssertTrue(cardHeading(red).waitForPresence(timeout: 10), "Dismissing red menu must keep the card")

        // 6. Required question (`question`): throw right resists and keeps card; answering enables throw right.
        showCard(question)
        waitForShownBodyRevealed()
        throwCard(right: true, from: cardHeading(question))
        XCTAssertTrue(cardHeading(question).waitForPresence(timeout: 5), "Unanswered required question must resist a right throw")
        let option = app.webViews.matching(identifier: "card-body").firstMatch.staticTexts["Every 15 minutes"].firstMatch
        XCTAssertTrue(option.waitForPresence(timeout: 10), app.debugDescription)
        tapOnPhone(option)
        throwCard(right: true, from: cardHeading(question))
        XCTAssertTrue(undo.waitForPresence(timeout: 10), "Answered required question must allow right throw")

        // 7. Note (`note`): throw left puts aside.
        showCard(note)
        waitForShownBodyRevealed()
        throwCard(right: false, from: cardHeading(note))
        XCTAssertTrue(undo.waitForPresence(timeout: 10), "Left throw on a note must put it aside with Undo")
    }

    /// Drags the shown card past the 40% / 160 pt decide line toward right (`right: true`) or left (`right: false`).
    private func throwCard(right: Bool, from title: XCUIElement) {
        let startX: CGFloat = right ? 0.15 : 0.85
        let endX: CGFloat = right ? 0.90 : 0.10
        title.coordinate(withNormalizedOffset: CGVector(dx: startX, dy: 0.5))
            .press(forDuration: 0.05, thenDragTo: title.coordinate(withNormalizedOffset: CGVector(dx: endX, dy: 0.5)),
                   withVelocity: .fast, thenHoldForDuration: 0)
    }
}

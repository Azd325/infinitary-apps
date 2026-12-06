import Foundation
import Testing
@testable import InfinitaryKit

@Suite struct PhoneSwipeToDecideTests {
    private func makeCard(
        id: String = "card-1",
        author: String = "crewmate",
        actions: [PhoneJSON] = [],
        noteDoneLabel: String? = nil,
        isPast: Bool = false,
        offerID: String? = "offer-1"
    ) throws -> PhoneCard {
        var obj: [String: PhoneJSON] = [
            "id": .string(id),
            "title": .string("Test card"),
            "author": .string(author),
            "body": .string("<p>Body</p>"),
            "actions": .array(actions),
        ]
        if let offerID { obj["offerId"] = .string(offerID) }
        if let noteDoneLabel {
            obj["noteDone"] = .object(["label": .string(noteDoneLabel), "restWords": .string(""), "closesTask": .bool(false)])
        }
        if isPast {
            obj["ending"] = .object(["how": .string("acted"), "actionId": .string("ok")])
        }
        return try PhoneCard(.object(obj))
    }

    private func action(
        _ id: String,
        label: String,
        default isDefault: Bool = false,
        declines: Bool = false,
        danger: Bool = false,
        variant: String? = nil,
        effect: PhoneJSON? = nil
    ) -> PhoneJSON {
        var obj: [String: PhoneJSON] = ["id": .string(id), "label": .string(label)]
        if isDefault { obj["default"] = .bool(true) }
        if declines { obj["declines"] = .bool(true) }
        if danger { obj["danger"] = .bool(true) }
        if let variant { obj["variant"] = .string(variant) }
        if let effect { obj["effect"] = effect }
        return .object(obj)
    }

    @Test func switchDefaultsToOffAndSavesLocally() {
        let suite = "PhoneSwipeToDecideTests-\(UUID().uuidString)"
        let defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }

        #expect(PhoneSwipeToDecide.saved(in: defaults) == false)
        PhoneSwipeToDecide.save(true, in: defaults)
        #expect(PhoneSwipeToDecide.saved(in: defaults) == true)
        PhoneSwipeToDecide.save(false, in: defaults)
        #expect(PhoneSwipeToDecide.saved(in: defaults) == false)
    }

    @Test func motionThresholdsFollowSubmittedSettings() {
        // 40% of 320 pt = 128 pt (below 160 pt cap)
        #expect(PhoneSwipeDecideMotion.decideDistance(cardWidth: 320) == 128)
        // 40% of 560 pt = 224 pt -> capped at 160 pt
        #expect(PhoneSwipeDecideMotion.decideDistance(cardWidth: 560) == 160)

        // Past decide line decides even with zero velocity
        #expect(PhoneSwipeDecideMotion.decides(offset: 128, velocity: 0, cardWidth: 320))
        #expect(!PhoneSwipeDecideMotion.decides(offset: 127, velocity: 0, cardWidth: 320))

        // Flick >= 800 pt/s in same direction with >= 10% travel decides
        #expect(PhoneSwipeDecideMotion.decides(offset: 32, velocity: 800, cardWidth: 320))
        // Under 10% travel does not decide even with fast flick
        #expect(!PhoneSwipeDecideMotion.decides(offset: 31, velocity: 1200, cardWidth: 320))
        // Opposite velocity does not decide
        #expect(!PhoneSwipeDecideMotion.decides(offset: 40, velocity: -1000, cardWidth: 320))
        // Cancelled drag (nil velocity) under line does not decide
        #expect(!PhoneSwipeDecideMotion.decides(offset: 100, velocity: nil, cardWidth: 320))
    }

    @Test func sidesMirrorInRightToLeftLayouts() {
        #expect(PhoneSwipeSide.from(horizontalDelta: 20, rightToLeft: false) == .towardMain)
        #expect(PhoneSwipeSide.from(horizontalDelta: -20, rightToLeft: false) == .towardOther)
        #expect(PhoneSwipeSide.from(horizontalDelta: -20, rightToLeft: true) == .towardMain)
        #expect(PhoneSwipeSide.from(horizontalDelta: 20, rightToLeft: true) == .towardOther)
        #expect(PhoneSwipeSide.from(horizontalDelta: 0, rightToLeft: false) == nil)
    }

    @Test func mergeCardWithDiscardOpensOneRowRedMenuOnOtherSide() throws {
        let discard = action("discard", label: "Discard", declines: true, danger: true, variant: "danger")
        let merge = action("merge", label: "Merge", default: true, effect: .object(["kind": .string("merge")]))
        let card = try makeCard(actions: [discard, merge])

        #expect(PhoneSwipeDecision.resolve(card, side: .towardMain, state: PhoneSwipeCardState()) == .pressAction(merge))
        #expect(PhoneSwipeDecision.resolve(card, side: .towardOther, state: PhoneSwipeCardState())
            == .openMenu([PhoneSwipeMenuRow(action: discard, isDanger: true)]))
    }

    @Test func mergeCardWithNotNowAndReviewCarefullyOrdersNoLast() throws {
        let notNow = action("not-now", label: "Not now")
        let review = action("review-carefully", label: "Review carefully")
        let merge = action("merge", label: "Merge", default: true, effect: .object(["kind": .string("merge")]))
        let card = try makeCard(actions: [notNow, review, merge])

        #expect(PhoneSwipeDecision.resolve(card, side: .towardMain, state: PhoneSwipeCardState()) == .pressAction(merge))
        #expect(PhoneSwipeDecision.resolve(card, side: .towardOther, state: PhoneSwipeCardState())
            == .openMenu([
                PhoneSwipeMenuRow(action: review, isDanger: false),
                PhoneSwipeMenuRow(action: notNow, isDanger: false),
            ]))
    }

    @Test func planCardOrdersDeferAboveAbandon() throws {
        let abandon = action("abandon", label: "Abandon", declines: true)
        let deferAction = action("defer", label: "Save and defer")
        let approve = action("approve", label: "Approve and build", default: true)
        let card = try makeCard(actions: [abandon, deferAction, approve])

        #expect(PhoneSwipeDecision.resolve(card, side: .towardMain, state: PhoneSwipeCardState()) == .pressAction(approve))
        #expect(PhoneSwipeDecision.resolve(card, side: .towardOther, state: PhoneSwipeCardState())
            == .openMenu([
                PhoneSwipeMenuRow(action: deferAction, isDanger: false),
                PhoneSwipeMenuRow(action: abandon, isDanger: false),
            ]))
    }

    @Test func noteCardPressesNoteOnMainAndPutsAsideOnOther() throws {
        let card = try makeCard(actions: [], noteDoneLabel: "Got it")
        #expect(PhoneSwipeDecision.resolve(card, side: .towardMain, state: PhoneSwipeCardState()) == .pressNote(label: "Got it"))
        #expect(PhoneSwipeDecision.resolve(card, side: .towardOther, state: PhoneSwipeCardState()) == .putAside)
    }

    @Test func consentCardWithAppDeclinePressesDeclineDirectlyAndGuardsRequiredQuestion() throws {
        let decline = action("app-decline", label: "Decline", declines: true, variant: "ghost")
        let use = action("use", label: "Use this length", default: true)
        let card = try makeCard(actions: [decline, use])

        #expect(PhoneSwipeDecision.resolve(card, side: .towardMain, state: PhoneSwipeCardState(requiredUnanswered: true))
            == .resist(.answerFirst))
        #expect(PhoneSwipeDecision.resolve(card, side: .towardMain, state: PhoneSwipeCardState(requiredUnanswered: false))
            == .pressAction(use))
        #expect(PhoneSwipeDecision.resolve(card, side: .towardOther, state: PhoneSwipeCardState(requiredUnanswered: true))
            == .pressAction(decline))
    }

    @Test func secretsApprovalNeverPressesOnThrowAlone() throws {
        let deny = action("deny:p1", label: "Not now", declines: true,
                          effect: .object(["kind": .string("host"), "op": .string("secrets-decision")]))
        let allow = action("allow-once:p1", label: "Only this time", default: true,
                           effect: .object(["kind": .string("host"), "op": .string("secrets-decision")]))
        let card = try makeCard(author: "host", actions: [deny, allow])
        let state = PhoneSwipeCardState(isSecretsApproval: true)

        #expect(PhoneSwipeDecision.resolve(card, side: .towardMain, state: state) == .resist(.takesATap))
        #expect(PhoneSwipeDecision.resolve(card, side: .towardOther, state: state)
            == .openMenu([PhoneSwipeMenuRow(action: deny, isDanger: false)]))
    }

    @Test func onMacMainResistsWithOnComputerWhileOtherPressesNotNow() throws {
        let notNow = action("later", label: "Not now", declines: true)
        let openSettings = action("open", label: "Open Settings", default: true,
                                  effect: .object(["kind": .string("open"), "target": .string("settings")]))
        let card = try makeCard(author: "host", actions: [notNow, openSettings])

        #expect(PhoneSwipeDecision.resolve(card, side: .towardMain, state: PhoneSwipeCardState()) == .resist(.onComputer))
        #expect(PhoneSwipeDecision.resolve(card, side: .towardOther, state: PhoneSwipeCardState()) == .pressAction(notNow))
    }

    @Test func menuPlacesDangerFirstThenMiddleThenNo() throws {
        let no = action("not-now", label: "Not now", declines: true)
        let middle = action("review", label: "Review carefully")
        let danger = action("discard", label: "Discard", danger: true)
        let main = action("merge", label: "Merge", default: true, effect: .object(["kind": .string("merge")]))
        let card = try makeCard(actions: [no, middle, danger, main])

        #expect(PhoneSwipeDecision.resolve(card, side: .towardOther, state: PhoneSwipeCardState())
            == .openMenu([
                PhoneSwipeMenuRow(action: danger, isDanger: true),
                PhoneSwipeMenuRow(action: middle, isDanger: false),
                PhoneSwipeMenuRow(action: no, isDanger: false),
            ]))
    }

    /// Formal verification — Bounded check for INF-9611 Rule 1:
    /// "A throw alone sends only a choice that a tap on the same card could send at that moment,
    /// and never one marked danger; a menu row sends exactly what a tap on its button sends."
    @Test func formalRule1ThrowAndMenuSafetyBoundedCheck() throws {
        let actionKinds: [(String, Bool, Bool, Bool, String?, PhoneJSON?)] = [
            // (tag, isDefault, declines, danger, variant, effect)
            ("def", true, false, false, nil, nil),
            ("def-danger", true, false, true, "danger", nil),
            ("def-mac", true, false, false, nil, .object(["kind": .string("open"), "target": .string("settings")])),
            ("def-keep", true, false, false, nil, .object(["kind": .string("host"), "op": .string("secrets-keep")])),
            ("def-bring", true, false, false, nil, .object(["kind": .string("host"), "op": .string("secrets-bring")])),
            ("other", false, false, false, nil, nil),
            ("no", false, true, false, "ghost", nil),
            ("danger-other", false, true, true, "danger", nil),
            ("mac-other", false, false, false, nil, .object(["kind": .string("open"), "target": .string("settings")])),
        ]

        // Build representative cards covering notes and all 1..3-action combinations of distinct kinds (bounded at 3 actions)
        var cards: [PhoneCard] = [
            try makeCard(id: "note-live", actions: [], noteDoneLabel: "Got it"),
            try makeCard(id: "note-past", actions: [], noteDoneLabel: "Got it", isPast: true),
            try makeCard(id: "note-no-done", actions: [], noteDoneLabel: nil),
        ]
        for i in actionKinds.indices {
            let a = actionKinds[i]
            let aJSON = action("a-\(i)", label: a.0, default: a.1, declines: a.2, danger: a.3, variant: a.4, effect: a.5)
            cards.append(try makeCard(id: "c1-\(i)", actions: [aJSON]))
            for j in actionKinds.indices where j != i {
                let b = actionKinds[j]
                let bJSON = action("b-\(j)", label: b.0, default: b.1, declines: b.2, danger: b.3, variant: b.4, effect: b.5)
                cards.append(try makeCard(id: "c2-\(i)-\(j)", actions: [aJSON, bJSON]))
            }
        }
        // Plus 3-action cards covering danger + middle + no + default
        let triples: [[Int]] = [[0, 5, 6], [0, 5, 7], [0, 6, 7], [0, 7, 8], [1, 5, 6], [2, 6, 7]]
        for (idx, t) in triples.enumerated() {
            let acts = t.enumerated().map { pos, k in
                let spec = actionKinds[k]
                return action("t-\(pos)-\(k)", label: spec.0, default: spec.1, declines: spec.2, danger: spec.3, variant: spec.4, effect: spec.5)
            }
            cards.append(try makeCard(id: "c3-\(idx)", actions: acts))
        }

        // Sweep all relevant state flag combinations
        let states: [PhoneSwipeCardState] = [
            PhoneSwipeCardState(),
            PhoneSwipeCardState(canChange: false),
            PhoneSwipeCardState(changing: true),
            PhoneSwipeCardState(revealed: false),
            PhoneSwipeCardState(showsBack: true),
            PhoneSwipeCardState(requiredUnanswered: true),
            PhoneSwipeCardState(carryHolds: true),
            PhoneSwipeCardState(isSecretsApproval: true),
            PhoneSwipeCardState(bringsNothing: true),
            PhoneSwipeCardState(requiredUnanswered: true, isSecretsApproval: true),
        ]

        var checkedCases = 0
        for card in cards {
            let ordered = PhoneSwipeDecision.footerOrder(of: card)
            let others = ordered.filter { !$0["default"].flag }
            for state in states {
                for side in [PhoneSwipeSide.towardMain, .towardOther] {
                    checkedCases += 1
                    let outcome = PhoneSwipeDecision.resolve(card, side: side, state: state)
                    switch outcome {
                    case .pressAction(let chosen):
                        #expect(PhoneSwipeDecision.tapCanSend(chosen, on: card, state: state),
                                "Throw pressed an action a tap could not send: \(card.id) \(chosen)")
                        #expect(!PhoneSwipeDecision.isDanger(chosen),
                                "Throw alone pressed a danger action: \(card.id) \(chosen)")
                        #expect(!PhoneSwipeDecision.isSecretAction(chosen, isSecretsApproval: state.isSecretsApproval),
                                "Throw alone pressed a secret action: \(card.id) \(chosen)")
                        #expect(card.actions.contains(chosen),
                                "Throw pressed an action not on the card: \(card.id)")
                    case .pressNote:
                        #expect(PhoneSwipeDecision.tapCanSendNote(on: card, state: state),
                                "Throw pressed note when tap could not: \(card.id)")
                    case .putAside:
                        #expect(PhoneSwipeDecision.tapCanPutAside(on: card, state: state),
                                "Throw put aside when tap could not: \(card.id)")
                        #expect(card.actions.isEmpty,
                                "Put aside only applies to a note with no footer actions: \(card.id)")
                    case .openMenu(let rows):
                        #expect(side == .towardOther, "Menu only opens on towardOther side")
                        #expect(!rows.isEmpty, "Menu must never be empty")
                        #expect(rows.count == others.count, "Menu must contain every other footer button")
                        // Every menu row maps 1-to-1 to an exact footer action on the card
                        for row in rows {
                            #expect(others.contains(row.action), "Menu row must be an exact non-default footer action")
                            #expect(row.isDanger == PhoneSwipeDecision.isDanger(row.action))
                        }
                        // Danger rows come before non-danger rows
                        var seenNonDanger = false
                        for row in rows {
                            if !row.isDanger { seenNonDanger = true }
                            else { #expect(!seenNonDanger, "Danger rows must precede non-danger rows") }
                        }
                        // If a non-danger card's no exists, it must be last
                        if let noIdx = PhoneSwipeDecision.noActionIndex(in: others, on: card),
                           !PhoneSwipeDecision.isDanger(others[noIdx]) {
                            #expect(rows.last?.action == others[noIdx], "Non-danger card's no must sit last")
                        }
                    case .resist:
                        break
                    }
                }
            }
        }
        #expect(checkedCases > 1000)
    }

    /// Formal verification — Bounded check for INF-9611 Rule 2:
    /// "A held choice is sent at most once, and never after Undo, after its card changed,
    /// or after the phone lost its computer."
    @Test func formalRule2HeldChoiceAtMostOnceAndCancellationBoundedCheck() {
        enum Event: CaseIterable {
            case holdNew
            case undo
            case timerCurrent
            case timerStale
            case flush
            case cardChanged
            case cardClosed
            case connectionLost
        }

        struct Tracker {
            var sentCount = 0
            var undone = false
            var invalidated = false
            var lostConnection = false
        }

        let maxDepth = 5
        var sequencesChecked = 0

        func explore(
            depth: Int,
            machine: PhoneSwipeHold<String>,
            trackers: [UInt64: Tracker],
            lastToken: UInt64?,
            staleToken: UInt64?,
            nextCardNum: Int
        ) {
            if depth == maxDepth {
                sequencesChecked += 1
                return
            }

            for event in Event.allCases {
                var m = machine
                var t = trackers
                var curToken = lastToken
                var oldToken = staleToken
                var cardNum = nextCardNum

                let effect: PhoneSwipeHold<String>.Effect
                switch event {
                case .holdNew:
                    let v = PhoneSwipeCardVersion(cardID: "c-\(cardNum)", offerID: "o-1", body: "b-1")
                    cardNum += 1
                    let res = m.hold(version: v, label: "Merge", payload: v.cardID)
                    oldToken = curToken
                    curToken = res.token
                    t[res.token] = Tracker()
                    effect = res.effect
                case .undo:
                    if let active = m.current?.token { t[active]?.undone = true }
                    effect = m.undo()
                case .timerCurrent:
                    effect = curToken.map { m.timerFired(token: $0) } ?? .none
                case .timerStale:
                    effect = oldToken.map { m.timerFired(token: $0) } ?? .none
                case .flush:
                    effect = m.flush()
                case .cardChanged:
                    if let held = m.current {
                        t[held.token]?.invalidated = true
                        let mutated = PhoneSwipeCardVersion(cardID: held.version.cardID, offerID: "o-2", body: "b-changed")
                        effect = m.stackChanged([mutated])
                    } else {
                        effect = m.stackChanged([])
                    }
                case .cardClosed:
                    if let held = m.current { t[held.token]?.invalidated = true }
                    effect = m.stackChanged([])
                case .connectionLost:
                    if let held = m.current { t[held.token]?.lostConnection = true }
                    effect = m.reachChanged(canChange: false)
                }

                if case .send(let entry) = effect {
                    t[entry.token]?.sentCount += 1
                    let record = t[entry.token]!
                    #expect(record.sentCount <= 1, "Held choice sent more than once for token \(entry.token)")
                    #expect(!record.undone, "Held choice sent after Undo for token \(entry.token)")
                    #expect(!record.invalidated, "Held choice sent after card changed or closed for token \(entry.token)")
                    #expect(!record.lostConnection, "Held choice sent after connection lost for token \(entry.token)")
                }

                explore(
                    depth: depth + 1,
                    machine: m,
                    trackers: t,
                    lastToken: curToken,
                    staleToken: oldToken,
                    nextCardNum: cardNum
                )
            }
        }

        explore(depth: 0, machine: PhoneSwipeHold<String>(), trackers: [:], lastToken: nil, staleToken: nil, nextCardNum: 1)
        // 8^5 = 32,768 complete event sequences of length 5 checked exhaustively
        #expect(sequencesChecked == 32_768)
    }
}

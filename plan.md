# Plan

> EDITING DIRECTIVE: DEVELOPER AND AGENT EDIT THIS FILE COLLABORATIVELY. THE DEVELOPER MUST REVIEW AND APPROVE ITS CONTENT.

Purpose: Track the five-week map, the next build checkpoints, testing, and simplification reviews.

## Working agreement

Developer: Choose priorities, plan only the next few checkpoints in detail, test results directly, and keep the map current.

Agent: Read the project documents and inspect the project. Where practical, keep each checkpoint small enough to run and judge. Do not expand scope or mark the Developer's verification complete.

When you begin this step, start a fresh chat so its transcript stays clean. For example:

`Read the project documents, inspect the project, and help me complete the next checkpoint.`

## Five-week map

The current plan for each phase, starting from the map in your pitch. Update it as the project evolves.

Status as of 2026-11-16 (end of Phase 3). DRAFT: the Developer has not yet reviewed this summary.

| Phase | Dates | Plan | Status |
|---|---|---|---|
| 1. Ideate and pitch | to Nov 2 | Pitch approved | Pitch written (`pitch.md`). Developer to confirm the review outcome. |
| 2. Prove the core | Nov 2 to 9 | Composite filling MVP, deployed | Built: start screen, menu, timed filling procedure with cues, scoring, popups and the disclaimer. Live on GitHub Pages (Developer to confirm). Started behind schedule: no game code existed on Nov 9. |
| 3. Revise, expand | Nov 9 to 16 | Sterilization minigame, crown prep, real art for the filling scene | Sterilization minigame done. Filling art and UI restyled. Crown prep is now playable (11 steps, from the Developer's office workflow, with the same close-up zoom as the filling); its close-up pictures and some tool art are still to be made. Filling scene pictures still placeholders. |
| 4. Revise, expand | Nov 16 to 30 | Remaining modes, branding and polish, content review, user testing, ending with a version ready for peer review | Not started. |
| 5. Finish and showcase | Nov 30 to Dec 7 | Peer-review fixes, final verification, breakdown, debrief | Not started. |

If time runs short, floss, polish and the last procedure are cut first (from the pitch).

### Completed so far

**Phase 2 (Nov 2 to 9)**
- Plain HTML, CSS and JS app with no build step. Two engines (procedure and sort) with rules kept separate from drawing, plus shared countdown and tool-flight code.
- Composite filling: 14 steps with hints, popups, a cure wait that cannot be skipped, and a score out of 100 based on time.
- Opening, selection, intro, game, pause, end and settings screens. Overall accuracy and best scores saved in the browser.
- Browser tests (`tests/index.html`) and a click-through smoke test (`tests/smoke.html`).

**Phase 3 (Nov 9 to 16)**
- Neumorphic lavender style, final logo and tooth mascot. Music and sound settings.
- Real art for the patients, hands, tools and tray. The dentist hand is now anchored to the patient's center so the fingertip lands in the mouth at any screen shape. The drill hand has its own height.
- Filling tray enlarged, respaced and made a stretchable frame, so tools and tap areas are larger on phones. Etchant sits next to the bonding agent. Scene background is a deeper blue so the glove is visible.
- Message box holds one size, so words changing never resize the scene. It shows "Pass the correct next instrument to the dentist." while waiting.
- Procedures guide (study aid): what a filling is, what happens before, the steps, and what happens after. All text is DRAFT.
- Sterilization sort: 10 tools (6 ultrasonic cleaner, 4 heat sterilization), bin pictures, a sterile-room backdrop with a dark layer, one white message box, and one hint per bin instead of one per tool. Procedures guide explains each bin and proper sterile technique (drafted from CDC guidance, marked DRAFT).
- All images load in the background at startup so they appear instantly.

### Decisions this phase
- Sort has two bins, ultrasonic cleaner and heat sterilization. The ultrasonic scaler goes to heat sterilization (Developer's call; no source found).
- The tool being sorted and the bins sit straight on the room picture, with no cards or boxes.
- Stays a browser game on GitHub Pages. No installable app (Developer's call, Nov 16).

## Checkpoints

The next few results to build, each with what it should produce and how you will test it against the acceptance checks in `spec.md`. Test each result before moving on, including related behavior that already worked, and commit meaningful working checkpoints.

### To do now (close out Phase 3)
1. **Snapshot paperwork:** save this week's transcript, export `commit-log.txt` (stale since Nov 9), commit, push, download the ZIP from GitHub and submit it. The untracked file `transcripts/2026-11-10_0023-ui-restyle-and-art.md` needs a keep-or-delete decision.
2. **Phase 3 simplification review** (see below).
3. **Decide crown prep:** tell the Studio director it moves to Phase 4, or adjust the map.

### Phase 4 (Nov 16 to 30), in order
1. **Remaining procedures** (none left to build: crown prep and extraction are playable drafts that wait on art). Crown seat and root canal are cut from this build and saved for later development; they stay on the menu as "coming soon" tiles, so no code change. Each needs the Developer's tools and steps. Then a data file (copy the filling file's structure), tool pictures, and a guide section. No engine change is expected. Test: each is playable start to finish, scoring matches the written test list, and the guide lists its steps.
2. **Layered tooth close-up with zoom in and out** (from the dentist playtest), replacing the placeholder scene labels. Filling first, then add layers for each new procedure.
3. **Content review:** have a reviewer or published source check the filling steps, the sterilization routes and the sterile-technique text. Remove the DRAFT labels as each is reviewed.
4. **Sterilization loose ends:** confirm the low-speed handpiece and prophy angle pictures are not swapped. Check the ultrasonic scaler placement.
5. **User testing** on a phone and a laptop with first-time players. Record results below. Fix what they find. First finding (dentist playtest): show the tooth changing after each step instead of the patient and hand.
6. **Polish:** check the drill hand and other hand positions on a real phone. Check the laptop layout. Consider a softer panel behind the sort text (cabinet seam shows behind it). Update the spec's Settings line, which still says "coming soon" although settings now has volume controls and credits.
7. **Version ready for peer review** by Nov 30.

### Phase 5 (Nov 30 to Dec 7)
- Peer-review fixes, final verification, simplification review, `breakdown/breakdown.pdf`, and the provided `debrief.md`.

## Testing and evidence

Record what you tested and what happened. For peer testing, note what people did or said separately from your interpretation, keep it non-identifying, and record the revisions you made and how you verified them.

**Automated (headless Chrome, 2026-11-16, after the last change):**
- `tests/index.html` (scoring and engine rules): ALL PASS.
- `tests/smoke.html` (clicks through the real app): ALL PASS (51 checks).
- These were re-run after each change this week.

**Visual checks:** the Agent checked screenshots at 390×844 and 360×740 phone sizes in headless Chrome for the tray, the hand positions, the sort screen and the guide. This is not the same as a real phone.

**Developer testing:** the Developer played on a phone on about Nov 16 and reported that right-side tools (especially the placement instrument) were hard to tap. The tray was enlarged and respaced in response. Verification on a phone after the change: not yet recorded.

**Playtest with a dentist (non-identifying, date to confirm):**
- *What she said:* it would help to have a visual showing which step of the procedure the game is currently on, because she was confused about where they were. Her suggestion: instead of showing the patient and the dentist's hand, show the tooth being worked on, changing after each step. Filling example: after the matrix and wedge pick, show a prepped tooth with the matrix and wedge in place; after etch, show it rinsed and dried; then bonding, and so on.
- *Interpretation (to confirm):* the current scene does not show the state of the tooth, so players cannot tell where they are in the procedure. A tooth image per step would double as the progress indicator. The procedure data already names a scene state for each step (for example `matrix-placed`, `tooth-etched`, `tooth-bonded`), so this extends the existing "real scene art" item.
- *Revision:* not yet made. Agreed design: start wide on the patient and dentist, zoom into the mouth after the first correct pick, show a side cross-section molar built from reusable layers that changes each step, and zoom back out after the final step. Filling first. Other procedures reuse the layers. Written into `spec.md` as planned. Open: placeholder SVG layers or Developer art, a "Step n of N" label, and whether the hand shows in the close-up.
- *Verification:* not yet done. Retest with a first-time player after the change.

**Not yet done:** peer testing beyond the dentist playtest above, a real-phone check of the latest layout, laptop layout check, the check that the hint at 5 seconds shows the right one of the two sort hints, and the written test list for the 74-point run.

## Simplification reviews

A project this size invites Agents to pile on code. Redirect them away from bloat, stacked patches, obsolete features, and edge cases that a simpler design or code-structure rule would prevent. At the end of Phases 3, 4, and 5, have the Agent identify these problems, then decide yourself what to change. Record what it found, what you decided and why, and the result. Update the architecture in `spec.md` if the structure changes.

### Phase 3 (due now): not yet run
Candidates the Agent already noticed, for the Developer to judge:
- Several hand-position variables (`--hand-offset`, `--hand-top`, `--working-top`, `--drill-top`) could be one rule.
- The sort screen has its own overrides for shadows, text colors and the timer that sit on top of the shared styles.
- The Procedures guide code has two builders (procedure and sort) that could share more.
- Old assets are unused (`assets/music/` earlier tracks, extra patient and hand images).

Record here after the review: what was found, what the Developer decided and why, and the result.

### Phase 4: not yet run
### Phase 5: not yet run

# Project Breakdown

> EDITING DIRECTIVE: THE DEVELOPER WRITES THIS FILE AND MAY ASK THE AGENT FOR HELP. THE DEVELOPER MUST REVIEW AND APPROVE ITS CONTENT.

*Status: reviewed by the Developer. `breakdown.html` is the brochure layout of this text, and `breakdown.pdf` is exported from it. Written with help from the Agent, which drafted from the project documents, the commit history, the transcripts and the running project.*

---

![Going Chairside logo](images/going-chairside-logo.png)

# Going Chairside

A dental procedure study game

Neela Farzin
AET 330T AI Explorations, Fall 2026
December 2026

Try it: https://neelafarz.github.io/project5/
Repository: https://github.com/neelafarz/project5

![The filling close-up and the instrument tray](images/filling-close.png)

## Overview

Going Chairside is a browser game that puts you in the dental assistant's seat. The dentist holds out a gloved hand and you have ten seconds to pass the right instrument from the tray. It is for pre-dental students, dental students and dental assistants who need to learn the general order of common procedures. I built it because I worked about a year as a registered dental assistant in a general practice, and the hardest part of starting out was not any one instrument. It was learning the flow of a procedure: what comes next, and when. It is a study aid, not clinical training, and it says so on every screen you start from.

Four modes are playable: Filling (12 timed handoffs), Crown Prep (9), Extraction (5) and a Sterilization sort (10 tools). A Procedures guide lists every step with source links, and a Tools screen explains 28 instruments. It runs in a phone or laptop browser with no install and no account.

## Goals

**Experience goals (from the pitch).** Players notice the dentist's hand, the tray and the ticking countdown, and feel the pace of real chairside work. They can recall a procedure's steps in order and hand over the right item quickly. They always know the game is a study aid.

**Technical goals (from the pitch).**
- Two reusable engines, a procedure scene and a sort game, with every step as data so a new procedure needs no new code.
- Countdown scoring: each step runs 10 seconds and scores the whole seconds left, full marks for a handoff in the first 2 seconds, a score out of 100.
- Learning support: feedback on a wrong pick, a hint at timeout, and a guide that lists the steps in order.
- A first-person scene made from a reusable set of AI-generated images, with a cure wait that is not timed against the player.
- Touch-friendly play on phones and laptops.

**How the goals changed after the pitch.**
- *Added a goal: show where you are.* A dentist who playtested said she lost track of which step the game was on. The scene now zooms into a tooth close-up that changes after every step.
- *Sterilization became a named sort.* The pitch said "cold sterile or not." The finished mode sorts each tool into the ultrasonic cleaner or heat sterilization, with 10 seconds per tool, a hint at 5 seconds and an automatic answer at 10.
- *Fewer modes.* Extraction replaced floss and polish (Nov 9), and Crown Seat and Root Canal were cut (Dec 6). They stay on the menu as "coming soon."
- *Added without planning:* a Tools screen and source links in each guide.
- The learning claim did not change. The pitch claims no learning gain, and the finished project does not either.

## Starting point and tech stack

**Starting point.** From scratch. The repository began from the Project 5 template (first commit Nov 1). No outside code libraries are used.

**Stack, and why.**
- *Plain HTML, CSS and JavaScript (ES modules), no framework, no build step, no backend.* So every part can be explained in a sentence, and the game is just static files.
- *Content as JSON files in `data/`.* A new procedure is a data file plus pictures, not new engine code.
- *Tap, not drag.* Simpler and more reliable on a phone. The chosen tool then flies to the dentist's hand, as if passed across.
- *Best scores in the browser's localStorage.* No account or server, and the game still works if storage is blocked.
- *GitHub Pages.* Free public hosting for static files.
- *Web Audio API for sound effects.* They are synthesized in the browser, so there are no sound files to license.
- *Tests run in the browser.* Node is not installed, so the scoring and engine tests and a click-through smoke test are web pages that headless Chrome can run.

**AI tools.** Claude Code wrote and revised code, tests and documents under my direction (every commit lists it as co-author). ChatGPT image generation made the tool, dentist hand and tooth close-up art and the sterile-room backdrop; I gave it tool images I found on Google and told it to create images based on them. Canva made the logo, tooth mascot, tray and patients.

**Size.** About 1,160 lines of JavaScript in nine files, a 271-line stylesheet, and five JSON data files.

## Design

**Look.** The interface is a soft "neumorphic" lavender style taken from the logo: raised shapes lit from the upper left, pressed-in text panels, pill-shaped buttons, set in Nunito. The palette is a handful of CSS variables, so a color changes in one place. The people and tray are flat illustrations. The tooth close-ups are realistic, so a player can see what the step did.

**Keeping it consistent.**
- One shared cast (patients and hands) is listed in `data/app.json` and used by every procedure.
- One tray frame stretches to fit, and each tool's position on it is data, so each procedure lays out its own tray without code.
- The message box holds one size, so changing words never resizes the scene. I asked for this after the first version jumped around.
- The dentist's hand is anchored to the patient's center, so the fingertip lands in the mouth on any screen shape.
- Everything sits in one portrait column about 480 px wide, centered on a laptop.

**Interaction design.**
- The tray has no words, because real trays have no captions. Names are read to screen readers, and the Tools screen teaches them.
- Tap a tool and it flies to the dentist's hand. A wrong tool shakes. At zero the correct tool is hinted and play moves on.
- The scene starts wide on the patient and dentist, zooms into the mouth after the first correct pick, shows a close-up that changes each step, and zooms back out.
- Popups mark steps that vary by dentist. The disclaimer is on the opening, selection and intro screens, and the countdown does not start until you tap Start.

Images: the opening screen, the wide scene, a close-up, the sterilization sort, an extraction close-up, and a strip of six filling close-ups (matrix, etch, bonding brush, bond light, composite placed, finished).

## How the system works

**The parts.** A small app shell (`index.html`, `app.js`) switches screens, shows the menu and the disclaimer, builds the study guide and saves best scores. Two engines do the playing: a procedure engine for the handoff modes and a sort engine for sterilization. Each engine is split in two: a rules file with no drawing code (`procedureRun.js`, `sortRun.js`) and a view file that draws it (`procedureView.js`, `sortView.js`). Three small files are shared: `score.js` (the only scoring rules), `pickClock.js` (the countdown, with pause) and `fly.js` (the tool animation).

**Data and state.** Content lives in JSON: for a procedure, the tray's tools and each step's correct tool, hint, popup and result picture; for the sort, the bins and each item's correct bin. The engine owns the run state in memory (current step, seconds left, points so far, a locked flag during animations). The only saved state is each mode's best score in localStorage.

**The core loop.** A step loads and the dentist's hand is held out. The countdown starts. The player taps a tool and the engine checks it against the step's data. Correct: lock input, fly the tool, score the seconds left, show any popup, load the next step. Wrong: shake and show feedback, and the clock keeps running. Timeout: score 0, hint the right tool, move on. After the last step the score screen shows. The sort is the same cycle with a bin tap instead of a tool tap.

**Keeping it lean.**
- Scoring rules live in one file, and timing values are named constants.
- Rules and drawing are separate, so the rules are tested without a screen.
- A new mode is new data. If a mode needs engine changes, the engine is revisited instead of adding a special case.
- Pictures preload in the background so nothing pops in late.

(Diagram: app shell above the two engines, the JSON data files below them, shared files across the bottom; and a strip showing the loop.)

## Process and key decisions

**Timeline (from the commit history, 68 commits).**
- Nov 1: pitch drafted and logo made (5 commits).
- Nov 9: no game code existed that morning. By the end of the day the filling MVP was live on GitHub Pages (26 commits).
- Nov 10 and 16: restyle, real art, and the sterilization sort (16 commits).
- Nov 17 to Dec 5: one commit (Nov 30, the plan). I was not ready to push during that time.
- Dec 6 and 7: crown prep, extraction, the tooth close-ups, the Tools screen and the tabbed guide (20 commits).

**Five decisions.**
1. *Which idea.* I weighed eight ideas, including a flight route comparer, a lyric search, an AI image detector and a food-combining game. I set the flight idea aside because the route data was too large and too hard to get, and chose the dental game because I had lived the problem and it needed no outside data.
2. *How the player plays.* An early idea of dragging step cards into order was dropped as too plain. I chose tapping a tool that flies to the dentist's hand, with two engines and content as data, so more modes are cheap to add.
3. *A tray with no words.* The alternative was captioned tool buttons. I wanted a realistic tray because there are no descriptions on a real one. To keep the names learnable, I later added a Tools screen with a picture, name and use for every instrument.
4. *Cutting modes.* On Nov 9 I replaced floss and polish with extraction, because floss and polish uses few tools and gives the tray little to do. On Dec 6 I cut Crown Seat and Root Canal because I did not have time, and kept them as "coming soon" tiles. The pitch's rule was to cut modes before quality.
5. *Show the tooth.* After the dentist playtest I could have added a "Step n of N" label or drawn a layered cross-section. I chose a close-up picture of the tooth that changes after each step, using my own pictures (18 for the filling), because it shows the state of the work.

**Where I redirected the Agent.**
- *Close-ups cropped.* The Agent's first close-up zoomed in so far that it cut off the tools. I told it the whole picture must stay the same size on screen, and it was reworked to a fixed-size picture.
- *Missing scene.* After the first deployed build I reported that I could not see the dentist's hand or the patient, and that the tray was not laid out as I had asked. The Agent rebuilt it.
- *Handpieces on the tray.* The Agent put the handpieces on the tray. I said they should not be there, because drilling just happens. They became automatic steps.
- *Wording.* The Agent wrote that etching "happens automatically." I corrected it: the dentist applies and rinses the etch.
- *A missing step.* I noticed crown prep had no etch step before the build-up and asked about it. The Agent added an etch and bond step.

## Testing and results

**How I verified it.**
- *Rule tests* (`tests/index.html`): scoring and engine rules, including the pitch's test run (9, 10, 5, 10, 3, 6, 7, 8, 10, 6 totals 74), a timeout, a wrong pick then a correct one, and the cure wait that cannot be skipped. All pass.
- *Click-through test* (`tests/smoke.html`): clicks through the real app. 59 checks, all pass. Both pages were re-run in headless Chrome on Dec 9 for this document.
- *Screenshot checks* at 390×844 and 360×740 phone sizes in headless Chrome. This is not a real phone.
- *My phone test* (about Nov 16): right-side tools were hard to tap. The tray was enlarged and respaced. I checked again on my phone on Dec 7 and it passes.

**What peer review revealed.**
- *Dentist playtest.* She said it would help to see which step the game was on, and suggested showing the tooth changing after each step instead of the patient and hand. I made the close-ups.
- *Music.* Players mistook an audible clicking pulse in the first background track for a timer, so I replaced it.
- *A professor from another class* playtested the game and suggested expanding it into an educational game for kids. I added that idea to Future developments in Settings. It is not built.

**Goals compared with the finished project.**

| Goal from the pitch | Status | What the finished project shows |
|---|---|---|
| Two reusable engines, content as data | Met | Procedure and sort engines; every mode is a data file. Crown Prep and Extraction reused the filling's engine, with one small addition (a tool that appears on the tray after a step) |
| Countdown scoring out of 100 | Met | One scoring file, covered by the rule tests |
| Learning support | Met | Hints, wrong-pick feedback, a Procedures guide, a Tools screen |
| First-person scene with close-ups | Partly | Close-ups work in three procedures; some step pictures are still placeholders |
| Touch-friendly on phones | Met | Tray enlarged after my first phone test; the Dec 7 phone check passes |
| Five procedures plus the sort | Partly | Three procedures and the sort; Crown Seat and Root Canal cut |

**Stretch goals.** Crown Seat and Root Canal: cut, saved for later. Replaying missed steps: not built. A tray-setup mode: not built. A daily procedure with a streak: not built. The third sterilization bin: cut, because the second bin covered it.

**Left unfinished.** I reviewed every data file myself, but no outside reviewer has checked the steps, and the files' status lines still say DRAFT. The guide text rests on the sources listed under Credits and on my experience. No test of whether the game improves learning. A laptop layout check of the final layout. The simplification reviews planned for the end of each phase are not recorded as run.

## Reflection

**What I learned.**
- Keeping the rules separate from the drawing, and keeping content in data, paid off: Crown Prep and Extraction were built in about two days on the Filling's structure.
- The AI could draft steps, but the corrections that mattered came from my experience: the missing etch step, handpieces that happen automatically, an impression or a digital scan depending on the office.
- A study game has to show the state of the work, not only the hand. I only learned that when a real dentist played it.

**What I would do differently.**
- Start building by Nov 2 instead of Nov 9, so testing is not squeezed into the last two weeks.
- Get peer testers in earlier and record what they say as it happens.
- Record the art tools, terms and prompts as I go (they are still missing from `research.md`), and run the simplification reviews at the end of each phase.

**Where it could go next.**
- A dental education game for kids, so they understand the importance of brushing and flossing (suggested by a professor who playtested the game, and listed under Future developments in Settings).
- Crown Seat and Root Canal, the remaining step pictures, a reviewer's check of the content, and more user testing.

## Credits and sources

- **Code:** no external libraries. Game created by Neela Farzin and Claude Code.
- **Logo, tooth mascot, tray and patients:** made in Canva. Canva's help pages restrict some library elements from standalone use; the terms have not been checked against these specific files.
- **Tool, dentist hand and tooth close-up art, sterile-room backdrop:** AI-generated with ChatGPT image generation, from tool images I found on Google and gave it as references. The reference pages, the terms and the prompts are not recorded in `research.md`.
- **Font:** Nunito, Google Fonts, SIL Open Font License (license text not yet checked). This brochure is set in Source Sans 3, also SIL Open Font License.
- **Music:** "Dental Clinic" by the_mountain, from Pixabay, under the Pixabay Content License (the source page needs confirming).
- **Sound effects:** generated in the browser with the Web Audio API.
- **Guide sources:** ADA MouthHealthy (fillings, extractions, dry socket); JADA patient pages (tooth-colored fillings, wearing a crown); Cleveland Clinic, Dental Crowns; CDC, Best Practices for Dental Handpieces; CDC, Guidelines for Infection Control in Dental Health-Care Settings, 2003; CDC, Sterilization and Disinfection; ADA, Infection Control and Sterilization.
- **Layout:** adapted from the UT Austin brochure template. The UT Austin logo is from that template.

---

## Exporting the PDF

When the breakdown is complete, work with the Agent to export it as `breakdown.pdf` in this folder. Check every page of the PDF before submitting.

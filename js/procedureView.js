// Procedure engine view: draws a ProcedureRun into the game screen.
// It owns no rules. Scoring, waits and popups are enforced by procedureRun.js.

import { ProcedureRun, FLY_MS, HINT_MS } from './procedureRun.js';
import { timeLabel } from './pickClock.js';
import { flyTo } from './fly.js';
import { play } from './sound.js';

// Returns 0, 1, 2, ... in turn (wrapping at `count`), remembering the position in localStorage.
function nextPatientIndex(count) {
  let turn = 0;
  try { turn = Number(localStorage.getItem('patient-turn')) || 0; } catch { /* storage unavailable */ }
  try { localStorage.setItem('patient-turn', String(turn + 1)); } catch { /* ignore */ }
  return turn % count;
}

export class ProcedureView {
  // `screen` is the <section data-screen="game"> element; `onFinish(score)` is called at the end.
  // `cast` (from data/app.json) lists the patients and hands shared by every procedure.
  constructor(screen, data, onFinish, cast) {
    this.screen = screen;
    this.data = data;
    this.onFinish = onFinish;
    this.cast = { patients: [], openHands: [], workingHand: '', drillHand: '', ...cast };
    this.run = new ProcedureRun(data);
    this.timeouts = [];
    this.frame = null;
    this.slot = (name) => screen.querySelector(`[data-slot="${name}"]`);
  }

  start() {
    this.#buildTray();
    this.#chooseCast();
    // The screen is shared by every procedure, so a run quit mid close-up leaves it zoomed in.
    // Every run begins wide, with the patient and hand showing.
    this.#setView('wide');
    this.#preloadScenes();
    this.#setScene(this.data.startScene);
    this.run.start(performance.now());
    this.#showStep();
    this.#loop();
  }

  // Stops all timers so a finished or abandoned run leaves nothing running.
  destroy() {
    this.slot('pause').hidden = true;
    this.slot('popup').hidden = true;
    cancelAnimationFrame(this.frame);
    this.timeouts.forEach(clearTimeout);
    this.timeouts = [];
    this.screen.querySelectorAll('.flying').forEach((el) => el.remove());
  }

  #later(fn, ms) {
    this.timeouts.push(setTimeout(fn, ms));
  }

  #buildTray() {
    const tray = this.slot('tray');
    tray.replaceChildren();
    // Tools with layout data lie where the data puts them; otherwise the tray is a plain grid.
    tray.classList.toggle('free', this.data.tray.every((tool) => tool.layout));
    for (const tool of this.data.tray) {
      const button = document.createElement('button');
      button.className = 'tool';
      button.dataset.tool = tool.id;
      button.setAttribute('aria-label', tool.label);
      const img = document.createElement('img');
      img.src = tool.image;
      img.alt = '';
      // A real tray has no captions. The label is spoken by screen readers (aria-label) and
      // only shown as a stand-in when a tool's image is missing.
      const label = document.createElement('span');
      label.className = 'tool-label';
      label.textContent = tool.label;
      label.hidden = true;
      img.onerror = () => { img.remove(); label.hidden = false; };
      button.append(img, label);
      if (tool.layout) this.#place(button, tool.layout);
      // A tool with `appearsAfter` (a step id) is not on the tray until that step is done.
      button.classList.toggle('absent', Boolean(tool.appearsAfter));
      button.addEventListener('click', () => this.#onTap(tool.id));
      tray.append(button);
    }
  }

  // Lays a tool on the tray: center (x, y) and length (h) in % of the tray, tilted by rot degrees.
  #place(button, { x, y, h, rot }) {
    button.classList.add('positioned');
    Object.assign(button.style, { left: `${x}%`, top: `${y}%`, height: `${h}%`, rotate: `${rot}deg` });
  }

  #toolButton(id) {
    return this.slot('tray').querySelector(`[data-tool="${id}"]`);
  }

  #setTrayEnabled(enabled) {
    this.slot('tray').querySelectorAll('.tool').forEach((b) => {
      b.disabled = !enabled;
      b.classList.remove('hint', 'wrong');
    });
  }

  // Patients take turns in list order, one per run, and the count is remembered between visits.
  // The dentist's hand is the opposite skin tone to the patient's (a random one if several match).
  // Each patient and hand is { image, skin } (see data/app.json). A hand with no skin listed (a glove with
  // no skin showing) suits every patient.
  #chooseCast() {
    const { patients, openHands } = this.cast;
    const patient = this.screen.querySelector('.patient');
    patient.hidden = patients.length === 0;
    this.openHand = '';
    if (!patient.hidden) {
      const chosen = patients[nextPatientIndex(patients.length)];
      patient.src = chosen.image;
      const opposite = openHands.filter((hand) => hand.skin !== chosen.skin);
      const candidates = opposite.length ? opposite : openHands; // no opposite tone available: any hand
      this.openHand = candidates.length ? candidates[Math.floor(Math.random() * candidates.length)].image : '';
    }
    this.#setHand('open');
  }

  // The open hand waits for a tool; the working hand shows while the dentist works.
  // `variant` 'drill' (a step's result.hand) shows the hand holding the drill, used for drilling and polishing.
  #setHand(state, variant) {
    const hand = this.slot('hand');
    const working = variant === 'drill' && this.cast.drillHand ? this.cast.drillHand : this.cast.workingHand;
    const src = state === 'open' ? this.openHand : working;
    hand.hidden = !src;
    if (src) hand.src = src;
    hand.classList.toggle('working', state === 'working');
    hand.classList.toggle('drill', state === 'working' && variant === 'drill'); // the drill hand has its own height
  }

  // Loads every close-up picture up front, so a picture never pops in late between two steps.
  #preloadScenes() {
    this.preloaded = [];
    for (const { result } of this.data.steps) {
      for (const name of [...(result.lead ?? []).map((frame) => frame.scene), result.scene]) {
        const img = new Image();
        img.src = `assets/scenes/${name}.png`;
        this.preloaded.push(img);
      }
    }
  }

  #setScene(scene) {
    const art = this.screen.querySelector('.scene-art');
    const label = this.screen.querySelector('.scene-label');
    art.hidden = false;
    label.hidden = false;
    art.onload = () => { label.hidden = true; }; // a real picture needs no stand-in label
    art.onerror = () => { art.hidden = true; }; // no image yet: the placeholder label shows
    art.src = `assets/scenes/${scene}.png`;
    label.textContent = scene;
  }

  // 'close' zooms into the mouth and shows the close-up pictures; 'wide' zooms back out to the patient and hand.
  // CSS does the zoom and crossfade (the .close class on the scene).
  #setView(view) {
    if (view) this.slot('scene').classList.toggle('close', view === 'close');
  }

  #setMessage(text) {
    this.slot('message').textContent = text;
  }

  // Sets up the screen for the step the run just entered.
  #showStep() {
    this.#setView(this.run.step.view); // a step may zoom the view in or out as it begins
    // While waiting for a pick the box tells the player what to do; a result step sets its own message.
    this.#setMessage(this.run.phase === 'pick' ? (this.data.prompt ?? '') : '');
    if (this.run.phase === 'pick') {
      this.#setHand('open');
      this.#setTrayEnabled(true);
    } else if (this.run.phase === 'result') {
      this.#setTrayEnabled(false);
      this.#later(() => this.#showResult(), this.run.resultStartsAt - performance.now());
    }
  }

  #onTap(toolId) {
    const outcome = this.run.tap(toolId, performance.now());
    if (outcome.ignored) return;
    play(outcome.correct ? 'correct' : 'wrong');
    if (!outcome.correct) {
      const button = this.#toolButton(toolId);
      button.classList.remove('wrong');
      void button.offsetWidth; // restart the shake
      button.classList.add('wrong');
      this.#setMessage(outcome.hint || 'Not that one. Think about what comes next.');
      return;
    }
    this.#setTrayEnabled(false);
    this.#flyToHand(toolId);
    this.#later(() => this.#showResult(), FLY_MS);
  }

  // The tool flies from the tray to the dentist's hand.
  #flyToHand(toolId) {
    // In the close-up the hand is out of view, so the tool flies to the mouth (the scene's center).
    const closeUp = this.slot('scene').classList.contains('close');
    flyTo(this.#toolButton(toolId), closeUp ? this.slot('scene') : this.slot('hand'), this.screen, FLY_MS);
  }

  // Puts on the tray any tool that appears after this step. If it `replaces` another tool, that tool leaves
  // (for example the bitten impression takes the place of the empty tray that was just used).
  #updateTrayAfter(stepId) {
    for (const tool of this.data.tray.filter((t) => t.appearsAfter === stepId)) {
      this.#toolButton(tool.id).classList.remove('absent');
      if (tool.replaces) this.#toolButton(tool.replaces).classList.add('absent');
    }
  }

  #showResult() {
    const { result, popup } = this.run.step;
    this.#updateTrayAfter(this.run.step.id);
    this.#setView(result.view);
    this.#setHand('working', result.hand);
    this.#setMessage(result.message || '');
    // Lead pictures show first (the tool at work), then the scene itself stays as the lasting picture.
    let delay = 0;
    for (const frame of result.lead ?? []) {
      this.#later(() => this.#setScene(frame.scene), delay);
      delay += frame.ms;
    }
    if (delay === 0) this.#setScene(result.scene);
    else this.#later(() => this.#setScene(result.scene), delay);
    if (popup) this.#showPopup(popup);
  }

  #showPopup(text) {
    const box = this.slot('popup');
    box.querySelector('p').textContent = text;
    box.hidden = false;
    box.querySelector('button').onclick = () => {
      box.hidden = true;
      this.run.dismissPopup();
    };
  }

  #loop = () => {
    const now = performance.now();
    if (this.run.tick(now) === 'timeout') this.#onTimeout();
    this.#updateTimer(now);
    if (this.run.canAdvance(now)) {
      this.run.next(now);
      if (this.run.phase === 'done') {
        this.destroy();
        this.onFinish(this.run.score());
        return;
      }
      this.#showStep();
    }
    this.frame = requestAnimationFrame(this.#loop);
  };

  // Time ran out: point at the correct tool, then hand it over for the player.
  #onTimeout() {
    const { pick, hint } = this.run.step;
    play('timeout');
    this.#setTrayEnabled(false);
    this.#toolButton(pick).classList.add('hint');
    this.#setMessage(hint || 'Time is up. This is the next tool.');
    this.#later(() => this.#flyToHand(pick), HINT_MS);
    this.#later(() => this.#showResult(), HINT_MS + FLY_MS);
  }

  #updateTimer(now) {
    const picking = this.run.phase === 'pick';
    this.slot('timer').textContent = picking ? timeLabel(this.run.remainingMs(now)) : '';
    // Only a timed pick can be paused (see ProcedureRun.pause).
    this.screen.querySelector('[data-action="pause"]').disabled = !picking;
  }

  // Freezes the countdown and covers the tray, so the player cannot tap while paused.
  pause() {
    if (!this.run.pause(performance.now())) return false;
    this.slot('pause').hidden = false;
    return true;
  }

  resume() {
    this.run.resume(performance.now());
    this.slot('pause').hidden = true;
  }
}

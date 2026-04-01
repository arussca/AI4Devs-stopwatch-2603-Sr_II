# Stopwatch & Countdown — Implementation Plan

> **For agentic workers:** Use `superpowers:subagent-driven-development` or `superpowers:executing-plans`
> to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static web application providing a stopwatch and a countdown timer, mutually exclusive,
with audio alarm and visual feedback on completion.

**Architecture:** Multiple ES6 modules orchestrated by a central `App` class. A generic `FSM` class drives
three finite state machines (App, Stopwatch, Countdown). The `UIController` owns all DOM creation and
rendering; `App` owns all business logic transitions and the `requestAnimationFrame` display loop.

**Tech Stack:** HTML5, CSS3 (custom properties, keyframe animations), JavaScript ES6 Modules, Web Audio API.
No external libraries or build tools. Served via `python3 -m http.server` (required for ES6 modules).

---

## Context

This is an AI4Devs exercise requiring a functional stopwatch + countdown web app following:
- A precise finite-state machine (see state diagrams in `architecture.md`)
- Design spec images in `ai-specs/*.png`
- SOLID / Clean Architecture / DDD principles in vanilla JS
- Unit tests and user documentation

The application must not be runnable simultaneously for both modes (mutual exclusion enforced by the
App FSM). The user selects a mode from the main menu, operates it, then returns to the main menu.

---

## File Structure

```
stopwatch-ARC/
├── index.html          — Minimal HTML shell; loads script.js as type="module"
├── styles.css          — Full CSS: custom properties, layout, buttons, animations
├── script.js           — Entry point: App class, requestAnimationFrame loop, module wiring
├── state-machine.js    — FSM base class + AppFSM, StopwatchFSM, CountdownFSM + state enums
├── stopwatch.js        — StopwatchTimer: elapsed-time logic using performance.now()
├── countdown.js        — CountdownTimer: digit buffer + remaining-time logic
├── audio-manager.js    — AudioManager: Web Audio API beep alarm
├── ui-controller.js    — UIController: DOM creation, state rendering, event binding
├── tests.html          — Browser test runner (no npm)
├── tests.js            — Unit test suite (FSM, timers, digit buffer)
└── ai-specs/
    ├── plan.md         — This file
    ├── task.md         — Checkbox task list
    ├── architecture.md — C4 diagrams + class diagrams in Mermaid
    └── user-manual.md  — User guide
```

---

## Class API Reference

### `state-machine.js`

```js
// State enums (frozen objects)
const AppState       = { MAIN: 'MAIN', STOPWATCH: 'STOPWATCH', COUNTDOWN: 'COUNTDOWN' }
const StopwatchState = { READY: 'READY', RUNNING: 'RUNNING', PAUSED: 'PAUSED', FINISHED: 'FINISHED' }
const CountdownState = { SETUP: 'SETUP', READY: 'READY', RUNNING: 'RUNNING', PAUSED: 'PAUSED', FINISHED: 'FINISHED' }

// Actions (string constants)
const AppAction       = { SELECT_STOPWATCH: 'SELECT_STOPWATCH', SELECT_COUNTDOWN: 'SELECT_COUNTDOWN', BACK: 'BACK' }
const StopwatchAction = { START: 'START', PAUSE: 'PAUSE', CONTINUE: 'CONTINUE', CLEAR: 'CLEAR', MAX_REACHED: 'MAX_REACHED' }
const CountdownAction = { SET: 'SET', START: 'START', PAUSE: 'PAUSE', CONTINUE: 'CONTINUE', CLEAR: 'CLEAR', MIN_REACHED: 'MIN_REACHED' }

class FSM {
  constructor(initialState, transitions)  // transitions: { STATE: { ACTION: NEXT_STATE } }
  transition(action): string              // returns new state; throws if invalid
  canTransition(action): boolean
  getState(): string
  reset(): void                           // returns to initial state
}

class AppFSM extends FSM {}
class StopwatchFSM extends FSM {}
class CountdownFSM extends FSM {}
```

### `stopwatch.js`

```js
const MAX_STOPWATCH_MS = (999 * 3600 + 59 * 60 + 59) * 1000 + 999  // 999:59:59.999

class StopwatchTimer {
  start(): void          // record performance.now() as start reference
  pause(): void          // accumulate elapsed, clear start reference
  resume(): void         // record new performance.now() as start reference
  clear(): void          // reset all to zero
  tick(): TimeComponents // compute current time; marks isFinished if MAX reached
  isFinished(): boolean
  getElapsedMs(): number
  formatTime(ms): TimeComponents  // static-like helper: ms → { hours, minutes, seconds, milliseconds }
}

// TimeComponents = { hours: number, minutes: number, seconds: number, milliseconds: number }
```

### `countdown.js`

```js
const MAX_COUNTDOWN_SECONDS = 999 * 3600 + 59 * 60 + 59  // 999:59:59

class CountdownTimer {
  // SETUP-state digit input
  pushDigit(digit: number): void   // adds digit to buffer (max 6 digits, ignores if full)
  clearDigits(): void              // empties the digit buffer
  getSetupDisplay(): TimeComponents // interprets buffer as HHMMSS without normalizing

  // Commit setup → transition to READY
  set(): void   // normalizes buffer → total seconds → HH:MM:SS; defaults to 10s if 0; stores as targetMs

  // Timer control (READY/RUNNING/PAUSED states)
  start(): void
  pause(): void
  resume(): void
  clear(): void       // resets remainingMs back to targetMs, clears start reference

  tick(): TimeComponents  // compute remaining time; marks isFinished if 0 reached
  isFinished(): boolean
  getRemainingMs(): number
  getTargetMs(): number
}
```

### `audio-manager.js`

```js
class AudioManager {
  playAlarm(durationSeconds: number = 10): void  // repeating 440Hz beeps via AudioContext
  stopAlarm(): void
  isPlaying(): boolean
}
```

### `ui-controller.js`

```js
class UIController {
  constructor(app: App)

  init(): void        // creates all DOM elements, appends to document.body

  // Called by App after any state change
  render(snapshot: AppSnapshot): void

  // Called by App every rAF tick while timer is running
  updateDisplay(time: TimeComponents): void

  // Called by App when entering/leaving FINISHED state
  setFinishedMode(active: boolean): void
}

// AppSnapshot = { app: string, stopwatch: string, countdown: string }
```

### `script.js`

```js
class App {
  constructor()

  init(): void   // creates modules, calls ui.init(), renders initial state, starts rAF loop

  // User action handlers (called by UIController event bindings)
  onSelectStopwatch(): void
  onSelectCountdown(): void
  onBack(): void
  onStart(): void
  onPause(): void
  onContinue(): void
  onClear(): void
  onCountdownDigit(digit: number): void
  onCountdownSet(): void

  // Internal
  _getSnapshot(): AppSnapshot
  _tick(): void        // called each rAF frame; updates display if timer running
  _onFinished(): void  // triggers alarm + finished UI mode
}
```

---

## Implementation Tasks

See `task.md` for the checkbox checklist. The tasks proceed in this dependency order:

```
Task 1 (docs) → independent
Task 2 (CSS)  → independent
Task 3 (HTML) → independent
Task 4 (state-machine) → Task 10 (tests)
Task 5 (stopwatch)     → Task 10 (tests)
Task 6 (countdown)     → Task 10 (tests)
Task 7 (audio)         → Task 10 (tests)
Task 8 (ui-controller) → depends on Tasks 4–7
Task 9 (script.js)     → depends on Tasks 4–8
Task 10 (tests)        → depends on Tasks 4–7
Task 11 (user manual)  → independent (written last)
```

---

## Verification

After completing all tasks, verify end-to-end:

1. **Serve the app:**
   ```bash
   cd stopwatch-ARC
   python3 -m http.server 8080
   # Open http://localhost:8080 in browser
   ```

2. **Smoke test — Stopwatch:**
   - Main menu appears with two arrow buttons
   - Click "Stopwatch" → Ready state (green Start + red Clear buttons)
   - Click "Start" → Running state; display increments HH:MM:SS.mmm
   - Click "Pause" → Paused state (cyan Continue + red Clear buttons)
   - Click "Continue" → Running state resumes from paused time
   - Click "Clear" → Ready state, display resets to 00:00:00 / 000
   - Click "Back" → Main menu

3. **Smoke test — Countdown:**
   - Click "Countdown" → Setup state (numeric keypad visible)
   - Press [1][0] → display shows 00:00:10
   - Click "Set" → Ready state, display shows 00:00:10
   - Click "Start" → Running state; display decrements toward 00:00:00
   - When reaches 00:00:00: Finished state; alarm sounds; display blinks salmon
   - Click "Clear" → Ready state, display shows 00:00:10 (restored to set value)

4. **Run tests:**
   ```bash
   # Open http://localhost:8080/tests.html
   # All tests should show green PASS
   ```

5. **Mutual exclusion check:** Starting Stopwatch and clicking "Back" then entering Countdown
   should not show any residual stopwatch state.

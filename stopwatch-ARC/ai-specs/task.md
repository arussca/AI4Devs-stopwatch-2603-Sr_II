# Stopwatch & Countdown — Task List

## 1. Project Documentation

- [x] 1.1 Write `ai-specs/plan.md` with implementation plan, class API, and verification steps
- [x] 1.2 Write `ai-specs/task.md` (this file) with full task checklist
- [x] 1.3 Write `ai-specs/architecture.md` with C4 model diagrams and class diagrams in Mermaid

## 2. Style Guide — `styles.css`

- [x] 2.1 Define CSS custom properties (color palette, fonts, spacing, border-radius)
- [x] 2.2 Implement global reset and base styles
- [x] 2.3 Implement header and footer layout (navy bar)
- [x] 2.4 Implement main menu layout (two-column, arrow icons)
- [x] 2.5 Implement timer display area (lavender rounded rectangle, digital font, milliseconds)
- [x] 2.6 Implement button styles (green Start/Pause, red Clear, cyan Continue)
- [x] 2.7 Implement countdown numeric keypad layout (2 rows × 6 buttons)
- [x] 2.8 Implement finished-state blink animation (`@keyframes`)
- [x] 2.9 Implement back button style (blue pill-shaped button with arrow)

## 3. HTML Entry Point — `index.html`

- [x] 3.1 Update `<script src="script.js">` to `<script type="module" src="script.js">`
- [x] 3.2 Keep `<link rel="stylesheet" href="styles.css">` in `<head>`
- [x] 3.3 Remove `<h1>Timer and Countdown</h1>` placeholder

## 4. State Machine Module — `state-machine.js`

- [x] 4.1 Implement `FSM` base class with `transition()`, `canTransition()`, `getState()`, `reset()`
- [x] 4.2 Define and export `AppState`, `StopwatchState`, `CountdownState` frozen enums
- [x] 4.3 Define and export `AppAction`, `StopwatchAction`, `CountdownAction` frozen enums
- [x] 4.4 Implement `AppFSM` (MAIN ↔ STOPWATCH, MAIN ↔ COUNTDOWN with BACK transition)
- [x] 4.5 Implement `StopwatchFSM` (READY→RUNNING→PAUSED, CLEAR→READY, MAX_REACHED→FINISHED)
- [x] 4.6 Implement `CountdownFSM` (SETUP→READY→RUNNING→PAUSED, MIN_REACHED→FINISHED, CLEAR transitions)

## 5. Stopwatch Timer Module — `stopwatch.js`

- [x] 5.1 Implement `StopwatchTimer` with `start()`, `pause()`, `resume()`, `clear()`
- [x] 5.2 Implement `tick()` using `performance.now()` for precise elapsed time
- [x] 5.3 Enforce MAX_STOPWATCH_MS (999:59:59.999); set `isFinished()` flag when reached
- [x] 5.4 Implement `formatTime(ms)` → `{ hours, minutes, seconds, milliseconds }`

## 6. Countdown Timer Module — `countdown.js`

- [x] 6.1 Implement digit buffer: `pushDigit(digit)`, `clearDigits()`, `getSetupDisplay()`
- [x] 6.2 Implement `set()`: normalize buffer (buffer as HHMMSS raw → total seconds → canonical HH:MM:SS); default 10s if 0; clamp to MAX
- [x] 6.3 Implement `start()`, `pause()`, `resume()`, `clear()` (resets to `targetMs`)
- [x] 6.4 Implement `tick()` using `performance.now()`; mark `isFinished()` when remaining reaches 0
- [x] 6.5 Ensure milliseconds display is 0 in SETUP state; show remaining ms in other states

## 7. Audio Manager Module — `audio-manager.js`

- [x] 7.1 Implement `AudioManager` class with lazy `AudioContext` creation
- [x] 7.2 Implement `playAlarm(durationSeconds)`: repeated 440Hz oscillator beeps for the given duration
- [x] 7.3 Implement `stopAlarm()` and `isPlaying()` flag

## 8. UI Controller Module — `ui-controller.js`

- [x] 8.1 Implement `init()`: create full DOM tree (header, main area, footer); append to `document.body`
- [x] 8.2 Implement `_renderMain()`: two-column layout with upward-green arrow (Stopwatch) and downward-red arrow (Countdown)
- [x] 8.3 Implement `_renderStopwatch(state)`: time display + appropriate button pair per state (Ready/Running/Paused/Finished)
- [x] 8.4 Implement `_renderCountdown(state)`: numeric keypad for SETUP; time display + buttons for other states
- [x] 8.5 Implement `render(snapshot)`: dispatches to the appropriate sub-renderer
- [x] 8.6 Implement `updateDisplay(time)`: updates only the time digits without full re-render
- [x] 8.7 Implement `setFinishedMode(active)`: adds/removes CSS class that triggers blink animation
- [x] 8.8 Bind all event listeners and forward to `app.*` action methods

## 9. Application Entry Point — `script.js`

- [x] 9.1 Import all modules
- [x] 9.2 Implement `App` class with constructor wiring all modules
- [x] 9.3 Implement `init()`: calls `ui.init()`, renders MAIN state, starts rAF loop
- [x] 9.4 Implement `onSelectStopwatch()`, `onSelectCountdown()`, `onBack()` (resets timers and FSMs on Back)
- [x] 9.5 Implement `onStart()`, `onPause()`, `onContinue()`, `onClear()` delegating to active timer + FSM
- [x] 9.6 Implement `onCountdownDigit(digit)` and `onCountdownSet()`
- [x] 9.7 Implement `_tick()` in the rAF loop: update display, detect FINISHED, trigger alarm
- [x] 9.8 Instantiate `App` and call `app.init()` at module top-level

## 10. Browser Test Suite — `tests.js` + `tests.html`

- [x] 10.1 Write `tests.html`: minimal page that loads `tests.js` as a module and renders results
- [x] 10.2 Write a minimal `assert()` helper with pass/fail display
- [x] 10.3 Test `FSM`: valid transitions, invalid transition throws, `canTransition`, `reset`
- [x] 10.4 Test `StopwatchFSM`: all defined transitions succeed; undefined transitions throw
- [x] 10.5 Test `CountdownFSM`: all defined transitions succeed; undefined transitions throw
- [x] 10.6 Test `StopwatchTimer`: `tick()` increments time, `pause()`/`resume()` preserves elapsed, `clear()` resets
- [x] 10.7 Test `CountdownTimer` digit buffer: push digits, `getSetupDisplay()` correct, `clearDigits()` works
- [x] 10.8 Test `CountdownTimer.set()` normalization: `[9,0]` → 01:30, `[9,9,9,9,9,9]` → 100:40:39, empty → 00:00:10
- [x] 10.9 Test `CountdownTimer`: `tick()` decrements, `clear()` restores target, `isFinished()` at 0

## 11. User Manual — `ai-specs/user-manual.md`

- [x] 11.1 Write introduction section explaining the two modes
- [x] 11.2 Document Stopwatch: how to start, pause, continue, clear, and what Finished means
- [x] 11.3 Document Countdown: how to enter time (digit input), Set, start, pause, continue, clear
- [x] 11.4 Document time format (HHH:MM:SS + milliseconds) and limits
- [x] 11.5 Document how to run the application (`python3 -m http.server`)

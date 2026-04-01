# Stopwatch & Countdown — Architecture Documentation

## C4 Model

### Level 1 — System Context

```mermaid
C4Context
  title System Context — Stopwatch & Countdown

  Person(user, "User", "Interacts via browser on desktop or mobile")

  System(app, "Stopwatch & Countdown App", "Static web application providing a stopwatch and a countdown timer. Served via any HTTP server.")

  Rel(user, app, "Opens in browser, clicks buttons")
```

---

### Level 2 — Container

```mermaid
C4Container
  title Container — Stopwatch & Countdown App

  Person(user, "User")

  Container(browser, "Web Browser", "Chrome / Firefox / Safari", "Renders the application")

  Container_Boundary(app, "Stopwatch & Countdown App") {
    Container(html, "index.html", "HTML5", "Entry point; loads CSS and JS module")
    Container(css, "styles.css", "CSS3", "Visual styles, layout, animations")
    Container(js, "script.js (+ modules)", "ES6 Modules", "All application logic")
  }

  Rel(user, browser, "Uses")
  Rel(browser, html, "Requests")
  Rel(html, css, "Links")
  Rel(html, js, "Loads as module")
```

---

### Level 3 — Component

```mermaid
C4Component
  title Component — JavaScript Modules

  Person(user, "User")

  Component(ui, "UIController", "ui-controller.js", "Creates and manages all DOM elements; renders current state; forwards user events to App")
  Component(app, "App", "script.js", "Orchestrates all modules; owns rAF loop; handles user action methods")
  Component(fsm, "FSM Classes", "state-machine.js", "AppFSM, StopwatchFSM, CountdownFSM — enforce valid state transitions")
  Component(sw, "StopwatchTimer", "stopwatch.js", "Tracks elapsed time using performance.now(); detects max-time reached")
  Component(cd, "CountdownTimer", "countdown.js", "Manages digit buffer for setup; tracks remaining time; detects zero reached")
  Component(audio, "AudioManager", "audio-manager.js", "Synthesises alarm beep via Web Audio API")

  Rel(user, ui, "Clicks buttons")
  Rel(ui, app, "Calls action methods (onStart, onPause, etc.)")
  Rel(app, fsm, "Calls transition(action)")
  Rel(app, sw, "Calls start/pause/resume/clear/tick")
  Rel(app, cd, "Calls pushDigit/set/start/pause/resume/clear/tick")
  Rel(app, audio, "Calls playAlarm / stopAlarm")
  Rel(app, ui, "Calls render(snapshot) and updateDisplay(time)")
```

---

### Level 4 — Class Diagram

```mermaid
classDiagram
  class FSM {
    -_state: string
    -_initialState: string
    -_transitions: object
    +constructor(initialState, transitions)
    +transition(action) string
    +canTransition(action) boolean
    +getState() string
    +reset() void
  }

  class AppFSM {
    +constructor()
  }

  class StopwatchFSM {
    +constructor()
  }

  class CountdownFSM {
    +constructor()
  }

  FSM <|-- AppFSM
  FSM <|-- StopwatchFSM
  FSM <|-- CountdownFSM

  class StopwatchTimer {
    -_startTime: number|null
    -_elapsed: number
    -_finished: boolean
    +start() void
    +pause() void
    +resume() void
    +clear() void
    +tick() TimeComponents
    +isFinished() boolean
    +getElapsedMs() number
    +formatTime(ms) TimeComponents
  }

  class CountdownTimer {
    -_digitBuffer: number[]
    -_targetMs: number
    -_remainingMs: number
    -_startTime: number|null
    -_finished: boolean
    +pushDigit(digit) void
    +clearDigits() void
    +getSetupDisplay() TimeComponents
    +set() void
    +start() void
    +pause() void
    +resume() void
    +clear() void
    +tick() TimeComponents
    +isFinished() boolean
    +getRemainingMs() number
    +getTargetMs() number
    -_normalizeSeconds(totalSec) TimeComponents
  }

  class AudioManager {
    -_context: AudioContext|null
    -_playing: boolean
    -_stopHandle: any
    +playAlarm(durationSeconds) void
    +stopAlarm() void
    +isPlaying() boolean
  }

  class UIController {
    -_app: App
    -_elements: object
    +constructor(app)
    +init() void
    +render(snapshot) void
    +updateDisplay(time) void
    +setFinishedMode(active) void
    -_renderMain() void
    -_renderStopwatch(state) void
    -_renderCountdown(state) void
    -_buildHeader() HTMLElement
    -_buildFooter() HTMLElement
    -_buildTimeDisplay() HTMLElement
    -_buildButton(label, cssClass, handler) HTMLElement
    -_buildNumericKeypad() HTMLElement
  }

  class App {
    -_appFSM: AppFSM
    -_swFSM: StopwatchFSM
    -_cdFSM: CountdownFSM
    -_swTimer: StopwatchTimer
    -_cdTimer: CountdownTimer
    -_audio: AudioManager
    -_ui: UIController
    -_rafId: number|null
    +constructor()
    +init() void
    +onSelectStopwatch() void
    +onSelectCountdown() void
    +onBack() void
    +onStart() void
    +onPause() void
    +onContinue() void
    +onClear() void
    +onCountdownDigit(digit) void
    +onCountdownSet() void
    -_getSnapshot() AppSnapshot
    -_tick() void
    -_onFinished() void
    -_loop() void
  }

  App --> AppFSM
  App --> StopwatchFSM
  App --> CountdownFSM
  App --> StopwatchTimer
  App --> CountdownTimer
  App --> AudioManager
  App --> UIController
  UIController --> App : calls action methods
```

---

## State Machine Diagrams

### App State Machine

```mermaid
stateDiagram-v2
  direction LR
  [*] --> MAIN
  MAIN --> STOPWATCH : SELECT_STOPWATCH
  MAIN --> COUNTDOWN : SELECT_COUNTDOWN
  STOPWATCH --> MAIN : BACK
  COUNTDOWN --> MAIN : BACK
```

### Stopwatch State Machine

```mermaid
stateDiagram-v2
  direction LR
  [*] --> READY
  READY --> RUNNING : START
  RUNNING --> PAUSED : PAUSE
  PAUSED --> RUNNING : CONTINUE
  RUNNING --> READY : CLEAR
  PAUSED --> READY : CLEAR
  RUNNING --> FINISHED : MAX_REACHED
  FINISHED --> READY : CLEAR
```

### Countdown State Machine

```mermaid
stateDiagram-v2
  direction LR
  [*] --> SETUP
  SETUP --> SETUP : CLEAR (resets digit buffer)
  SETUP --> READY : SET
  READY --> RUNNING : START
  RUNNING --> PAUSED : PAUSE
  PAUSED --> RUNNING : CONTINUE
  RUNNING --> READY : CLEAR (resets to target)
  PAUSED --> READY : CLEAR (resets to target)
  RUNNING --> FINISHED : MIN_REACHED
  FINISHED --> READY : CLEAR (resets to target)
```

---

## Sequence Diagram — Stopwatch Happy Path

```mermaid
sequenceDiagram
  actor User
  participant UI as UIController
  participant App
  participant FSM as StopwatchFSM
  participant Timer as StopwatchTimer
  participant RAF as requestAnimationFrame loop

  User->>UI: Click "Stopwatch"
  UI->>App: onSelectStopwatch()
  App->>App._appFSM: transition(SELECT_STOPWATCH)
  App->>UI: render({ app: STOPWATCH, sw: READY })

  User->>UI: Click "Start"
  UI->>App: onStart()
  App->>Timer: start()
  App->>FSM: transition(START)
  App->>UI: render({ app: STOPWATCH, sw: RUNNING })

  loop rAF tick
    RAF->>App: _tick()
    App->>Timer: tick()
    App->>UI: updateDisplay(time)
  end

  User->>UI: Click "Pause"
  UI->>App: onPause()
  App->>Timer: pause()
  App->>FSM: transition(PAUSE)
  App->>UI: render({ app: STOPWATCH, sw: PAUSED })
```

---

## Countdown Digit Buffer Logic

```
Input digits: [1, 2, 3, 8, 4, 5]
Display raw:   HH=12  MM=38  SS=45  → "12:38:45"

Input digits: [9, 0]
Display raw:   HH=00  MM=00  SS=90  → "00:00:90"
After Set() normalization:
  total_seconds = 0*3600 + 0*60 + 90 = 90
  normalized → HH=00 MM=01 SS=30   → "00:01:30"

Input digits: [9, 9, 9, 9, 9, 9]
Display raw:   HH=99  MM=99  SS=99  → "99:99:99"
After Set() normalization:
  total_seconds = 99*3600 + 99*60 + 99 = 356400 + 5940 + 99 = 362439
  normalized → HH=100 MM=40 SS=39  → "100:40:39"

Empty buffer:
  After Set() → default 10 seconds → "00:00:10"
```

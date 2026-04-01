/**
 * script.js  — Application entry point
 *
 * The App class orchestrates all modules:
 *   - AppFSM / StopwatchFSM / CountdownFSM   track current states
 *   - StopwatchTimer / CountdownTimer         track elapsed / remaining time
 *   - AudioManager                            plays the alarm
 *   - UIController                            owns the DOM
 *
 * The requestAnimationFrame loop runs continuously; it only advances the
 * active timer when the relevant FSM is in its RUNNING state.
 *
 * Mutual exclusion is enforced by the AppFSM: only one mode (STOPWATCH or
 * COUNTDOWN) can be active at any time, and entering a mode resets the
 * other mode's FSM and timer.
 *
 * Exposed on the global TimerApp namespace (IIFE pattern, no ES6 modules).
 */

(function(ns) {
  'use strict';

  const {
    AppFSM, StopwatchFSM, CountdownFSM,
    AppState, StopwatchState, CountdownState,
    AppAction, StopwatchAction, CountdownAction,
    StopwatchTimer,
    CountdownTimer,
    AudioManager,
    UIController,
  } = ns;

  class App {
    constructor() {
      this._appFSM = new AppFSM();
      this._swFSM  = new StopwatchFSM();
      this._cdFSM  = new CountdownFSM();

      this._swTimer = new StopwatchTimer();
      this._cdTimer = new CountdownTimer();
      this._audio   = new AudioManager();

      this._ui = new UIController(this);

      /** @type {number|null} rAF handle */
      this._rafId = null;
    }

    /** Bootstrap: build DOM, render initial state, start the display loop. */
    init() {
      this._ui.init();
      this._ui.render(this._snapshot());
      this._loop();
    }

    // ------------------------------------------------------------------
    // User action handlers (called by UIController)
    // ------------------------------------------------------------------

    onSelectStopwatch() {
      this._cdFSM.reset();
      this._cdTimer.clearDigits();

      this._appFSM.transition(AppAction.SELECT_STOPWATCH);
      this._ui.render(this._snapshot());
    }

    onSelectCountdown() {
      this._swFSM.reset();
      this._swTimer.clear();

      this._appFSM.transition(AppAction.SELECT_COUNTDOWN);
      this._ui.render(this._snapshot());
    }

    onBack() {
      this._audio.stopAlarm();

      const appState = this._appFSM.getState();
      if (appState === AppState.STOPWATCH) {
        this._swFSM.reset();
        this._swTimer.clear();
        this._ui.setFinishedMode(false);
      } else if (appState === AppState.COUNTDOWN) {
        this._cdFSM.reset();
        this._cdTimer.clearDigits();
        this._ui.setFinishedMode(false);
      }

      this._appFSM.transition(AppAction.BACK);
      this._ui.render(this._snapshot());
    }

    onStart() {
      const appState = this._appFSM.getState();
      if (appState === AppState.STOPWATCH) {
        this._swTimer.start();
        this._swFSM.transition(StopwatchAction.START);
      } else if (appState === AppState.COUNTDOWN) {
        this._cdTimer.start();
        this._cdFSM.transition(CountdownAction.START);
      }
      this._ui.render(this._snapshot());
    }

    onPause() {
      const appState = this._appFSM.getState();
      if (appState === AppState.STOPWATCH) {
        this._swTimer.pause();
        this._swFSM.transition(StopwatchAction.PAUSE);
        this._ui.render(this._snapshot());
        // Show the frozen time on the freshly rendered display
        this._ui.updateDisplay(this._swTimer.tick());
      } else if (appState === AppState.COUNTDOWN) {
        this._cdTimer.pause();
        this._cdFSM.transition(CountdownAction.PAUSE);
        this._ui.render(this._snapshot());
        this._ui.updateDisplay(this._cdTimer.tick());
      }
    }

    onContinue() {
      const appState = this._appFSM.getState();
      if (appState === AppState.STOPWATCH) {
        this._swTimer.resume();
        this._swFSM.transition(StopwatchAction.CONTINUE);
      } else if (appState === AppState.COUNTDOWN) {
        this._cdTimer.resume();
        this._cdFSM.transition(CountdownAction.CONTINUE);
      }
      this._ui.render(this._snapshot());
    }

    onClear() {
      this._audio.stopAlarm();
      this._ui.setFinishedMode(false);

      const appState = this._appFSM.getState();
      if (appState === AppState.STOPWATCH) {
        this._swTimer.clear();
        this._swFSM.transition(StopwatchAction.CLEAR);
        this._ui.render(this._snapshot());
        this._ui.updateDisplay(this._swTimer.tick());
      } else if (appState === AppState.COUNTDOWN) {
        const cdState = this._cdFSM.getState();
        if (cdState === CountdownState.SETUP) {
          // In Setup: clear digit buffer only, FSM self-loop stays in SETUP
          this._cdTimer.clearDigits();
          this._cdFSM.transition(CountdownAction.CLEAR);
          this._ui.render(this._snapshot());
          this._ui.updateDisplay(this._cdTimer.getSetupDisplay());
        } else {
          // Ready/Running/Paused/Finished: reset to target time
          this._cdTimer.clear();
          this._cdFSM.transition(CountdownAction.CLEAR);
          this._ui.render(this._snapshot());
          this._ui.updateDisplay(this._cdTimer.tick());
        }
      }
    }

    onCountdownDigit(digit) {
      this._cdTimer.pushDigit(digit);
      this._ui.updateDisplay(this._cdTimer.getSetupDisplay());
    }

    /** Called by the "Clear" button inside the countdown SETUP keypad. */
    onCountdownClear() {
      this._cdTimer.clearDigits();
      this._ui.updateDisplay(this._cdTimer.getSetupDisplay());
    }

    onCountdownSet() {
      this._cdTimer.set();
      this._cdFSM.transition(CountdownAction.SET);
      this._ui.render(this._snapshot());
      this._ui.updateDisplay(this._cdTimer.tick());
    }

    // ------------------------------------------------------------------
    // Internal
    // ------------------------------------------------------------------

    _snapshot() {
      return {
        app:       this._appFSM.getState(),
        stopwatch: this._swFSM.getState(),
        countdown: this._cdFSM.getState(),
      };
    }

    _tick() {
      const appState = this._appFSM.getState();

      if (appState === AppState.STOPWATCH &&
          this._swFSM.getState() === StopwatchState.RUNNING) {

        const time = this._swTimer.tick();
        this._ui.updateDisplay(time);

        if (this._swTimer.isFinished()) {
          this._swFSM.transition(StopwatchAction.MAX_REACHED);
          this._onFinished();
        }

      } else if (appState === AppState.COUNTDOWN &&
                 this._cdFSM.getState() === CountdownState.RUNNING) {

        const time = this._cdTimer.tick();
        this._ui.updateDisplay(time);

        if (this._cdTimer.isFinished()) {
          this._cdFSM.transition(CountdownAction.MIN_REACHED);
          this._onFinished();
        }
      }
    }

    _onFinished() {
      this._ui.render(this._snapshot());
      this._ui.setFinishedMode(true);
      this._audio.playAlarm(10);
    }

    _loop() {
      this._tick();
      this._rafId = requestAnimationFrame(() => this._loop());
    }
  }

  // ============================================================
  // Bootstrap
  // ============================================================
  const app = new App();
  app.init();

})(window.TimerApp = window.TimerApp || {});

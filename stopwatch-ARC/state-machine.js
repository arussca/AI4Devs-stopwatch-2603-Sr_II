/**
 * state-machine.js
 *
 * Generic Finite State Machine (FSM) base class plus three concrete FSMs:
 *   - AppFSM          — top-level mode selection (MAIN / STOPWATCH / COUNTDOWN)
 *   - StopwatchFSM    — stopwatch lifecycle
 *   - CountdownFSM    — countdown lifecycle
 *
 * Exposed on the global TimerApp namespace (IIFE pattern, no ES6 modules).
 */

(function(ns) {
  'use strict';

  // ============================================================
  // State Enums
  // ============================================================

  /** Top-level application states. */
  const AppState = Object.freeze({
    MAIN:      'MAIN',
    STOPWATCH: 'STOPWATCH',
    COUNTDOWN: 'COUNTDOWN',
  });

  /** Stopwatch operational states. */
  const StopwatchState = Object.freeze({
    READY:    'READY',
    RUNNING:  'RUNNING',
    PAUSED:   'PAUSED',
    FINISHED: 'FINISHED',
  });

  /** Countdown operational states. */
  const CountdownState = Object.freeze({
    SETUP:    'SETUP',
    READY:    'READY',
    RUNNING:  'RUNNING',
    PAUSED:   'PAUSED',
    FINISHED: 'FINISHED',
  });

  // ============================================================
  // Action Enums
  // ============================================================

  const AppAction = Object.freeze({
    SELECT_STOPWATCH: 'SELECT_STOPWATCH',
    SELECT_COUNTDOWN: 'SELECT_COUNTDOWN',
    BACK:             'BACK',
  });

  const StopwatchAction = Object.freeze({
    START:       'START',
    PAUSE:       'PAUSE',
    CONTINUE:    'CONTINUE',
    CLEAR:       'CLEAR',
    MAX_REACHED: 'MAX_REACHED',
  });

  const CountdownAction = Object.freeze({
    SET:         'SET',
    START:       'START',
    PAUSE:       'PAUSE',
    CONTINUE:    'CONTINUE',
    CLEAR:       'CLEAR',
    MIN_REACHED: 'MIN_REACHED',
  });

  // ============================================================
  // Generic FSM
  // ============================================================

  /**
   * A simple deterministic finite state machine.
   *
   * @example
   * const fsm = new FSM('IDLE', {
   *   IDLE: { START: 'RUNNING' },
   *   RUNNING: { STOP: 'IDLE' },
   * });
   * fsm.transition('START'); // → 'RUNNING'
   */
  class FSM {
    /**
     * @param {string} initialState
     * @param {Record<string, Record<string, string>>} transitions
     *   Map of { STATE: { ACTION: NEXT_STATE } }
     */
    constructor(initialState, transitions) {
      this._initialState = initialState;
      this._state        = initialState;
      this._transitions  = transitions;
    }

    /**
     * Attempt a state transition via the given action.
     * @param {string} action
     * @returns {string} The new state.
     * @throws {Error} If the transition is not defined for the current state.
     */
    transition(action) {
      const stateMap = this._transitions[this._state];
      if (!stateMap || !(action in stateMap)) {
        throw new Error(
          `FSM: invalid transition "${action}" from state "${this._state}"`
        );
      }
      this._state = stateMap[action];
      return this._state;
    }

    /**
     * Returns true if `action` is a valid transition from the current state.
     * @param {string} action
     * @returns {boolean}
     */
    canTransition(action) {
      const stateMap = this._transitions[this._state];
      return Boolean(stateMap && action in stateMap);
    }

    /** @returns {string} Current state. */
    getState() {
      return this._state;
    }

    /** Resets the FSM to its initial state. */
    reset() {
      this._state = this._initialState;
    }
  }

  // ============================================================
  // Concrete FSMs
  // ============================================================

  /**
   * Top-level FSM: controls which mode is active (or if the main menu is shown).
   *
   * Transitions:
   *   MAIN      → STOPWATCH  (SELECT_STOPWATCH)
   *   MAIN      → COUNTDOWN  (SELECT_COUNTDOWN)
   *   STOPWATCH → MAIN       (BACK)
   *   COUNTDOWN → MAIN       (BACK)
   */
  class AppFSM extends FSM {
    constructor() {
      super(AppState.MAIN, {
        [AppState.MAIN]: {
          [AppAction.SELECT_STOPWATCH]: AppState.STOPWATCH,
          [AppAction.SELECT_COUNTDOWN]: AppState.COUNTDOWN,
        },
        [AppState.STOPWATCH]: {
          [AppAction.BACK]: AppState.MAIN,
        },
        [AppState.COUNTDOWN]: {
          [AppAction.BACK]: AppState.MAIN,
        },
      });
    }
  }

  /**
   * Stopwatch FSM.
   *
   * Transitions:
   *   READY    → RUNNING   (START)
   *   RUNNING  → PAUSED    (PAUSE)
   *   PAUSED   → RUNNING   (CONTINUE)
   *   RUNNING  → READY     (CLEAR)
   *   PAUSED   → READY     (CLEAR)
   *   RUNNING  → FINISHED  (MAX_REACHED)
   *   FINISHED → READY     (CLEAR)
   */
  class StopwatchFSM extends FSM {
    constructor() {
      super(StopwatchState.READY, {
        [StopwatchState.READY]: {
          [StopwatchAction.START]: StopwatchState.RUNNING,
        },
        [StopwatchState.RUNNING]: {
          [StopwatchAction.PAUSE]:       StopwatchState.PAUSED,
          [StopwatchAction.CLEAR]:       StopwatchState.READY,
          [StopwatchAction.MAX_REACHED]: StopwatchState.FINISHED,
        },
        [StopwatchState.PAUSED]: {
          [StopwatchAction.CONTINUE]: StopwatchState.RUNNING,
          [StopwatchAction.CLEAR]:    StopwatchState.READY,
        },
        [StopwatchState.FINISHED]: {
          [StopwatchAction.CLEAR]: StopwatchState.READY,
        },
      });
    }
  }

  /**
   * Countdown FSM.
   *
   * Transitions:
   *   SETUP    → SETUP    (CLEAR  — resets digit buffer only, no state change)
   *   SETUP    → READY    (SET)
   *   READY    → RUNNING  (START)
   *   RUNNING  → PAUSED   (PAUSE)
   *   PAUSED   → RUNNING  (CONTINUE)
   *   RUNNING  → READY    (CLEAR  — resets to target time)
   *   PAUSED   → READY    (CLEAR  — resets to target time)
   *   RUNNING  → FINISHED (MIN_REACHED)
   *   FINISHED → READY    (CLEAR  — resets to target time)
   */
  class CountdownFSM extends FSM {
    constructor() {
      super(CountdownState.SETUP, {
        [CountdownState.SETUP]: {
          [CountdownAction.CLEAR]: CountdownState.SETUP,
          [CountdownAction.SET]:   CountdownState.READY,
        },
        [CountdownState.READY]: {
          [CountdownAction.START]: CountdownState.RUNNING,
        },
        [CountdownState.RUNNING]: {
          [CountdownAction.PAUSE]:       CountdownState.PAUSED,
          [CountdownAction.CLEAR]:       CountdownState.READY,
          [CountdownAction.MIN_REACHED]: CountdownState.FINISHED,
        },
        [CountdownState.PAUSED]: {
          [CountdownAction.CONTINUE]: CountdownState.RUNNING,
          [CountdownAction.CLEAR]:    CountdownState.READY,
        },
        [CountdownState.FINISHED]: {
          [CountdownAction.CLEAR]: CountdownState.READY,
        },
      });
    }
  }

  // ============================================================
  // Exports onto namespace
  // ============================================================

  ns.AppState       = AppState;
  ns.StopwatchState = StopwatchState;
  ns.CountdownState = CountdownState;
  ns.AppAction      = AppAction;
  ns.StopwatchAction = StopwatchAction;
  ns.CountdownAction = CountdownAction;
  ns.FSM            = FSM;
  ns.AppFSM         = AppFSM;
  ns.StopwatchFSM   = StopwatchFSM;
  ns.CountdownFSM   = CountdownFSM;

})(window.TimerApp = window.TimerApp || {});

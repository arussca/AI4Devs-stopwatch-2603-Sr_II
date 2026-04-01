/**
 * stopwatch.js
 *
 * StopwatchTimer — measures elapsed time using performance.now() for
 * sub-millisecond accuracy. The timer accumulates elapsed time across
 * pause/resume cycles and signals completion when the maximum allowed
 * time (999:59:59.999) is reached.
 *
 * Exposed on the global TimerApp namespace (IIFE pattern, no ES6 modules).
 */

(function(ns) {
  'use strict';

  /** Maximum allowed elapsed time in milliseconds: 999:59:59.999 */
  const MAX_STOPWATCH_MS =
    (999 * 3600 + 59 * 60 + 59) * 1000 + 999;

  /**
   * @typedef {Object} TimeComponents
   * @property {number} hours        0–999
   * @property {number} minutes      0–59
   * @property {number} seconds      0–59
   * @property {number} milliseconds 0–999
   */

  /**
   * Measures elapsed time with pause/resume support.
   *
   * Lifecycle:
   *   start()  — begin timing from 0
   *   pause()  — freeze the elapsed total
   *   resume() — continue from the frozen total
   *   clear()  — reset everything to 0
   *   tick()   — read the current elapsed time (call on every animation frame)
   */
  class StopwatchTimer {
    constructor() {
      /** @type {number|null} performance.now() timestamp of the last start/resume */
      this._startTime = null;
      /** @type {number} Accumulated ms elapsed before the last pause */
      this._elapsed = 0;
      /** @type {boolean} Set to true once MAX_STOPWATCH_MS is reached */
      this._finished = false;
    }

    /** Start timing from zero. */
    start() {
      this._elapsed   = 0;
      this._finished  = false;
      this._startTime = performance.now();
    }

    /** Freeze the elapsed counter. Safe to call only while running. */
    pause() {
      if (this._startTime !== null) {
        this._elapsed  += performance.now() - this._startTime;
        this._startTime = null;
      }
    }

    /** Resume timing from the frozen elapsed total. */
    resume() {
      if (this._startTime === null) {
        this._startTime = performance.now();
      }
    }

    /** Reset all state to zero. */
    clear() {
      this._startTime = null;
      this._elapsed   = 0;
      this._finished  = false;
    }

    /**
     * Compute the current elapsed time.
     *
     * If the maximum time is reached, `isFinished()` becomes true and the
     * elapsed value is clamped to MAX_STOPWATCH_MS.
     *
     * @returns {TimeComponents}
     */
    tick() {
      let total = this._elapsed;
      if (this._startTime !== null) {
        total += performance.now() - this._startTime;
      }

      if (total >= MAX_STOPWATCH_MS) {
        this._elapsed   = MAX_STOPWATCH_MS;
        this._startTime = null;
        this._finished  = true;
        total           = MAX_STOPWATCH_MS;
      }

      return this.formatTime(total);
    }

    /** @returns {boolean} True once the maximum time has been reached. */
    isFinished() {
      return this._finished;
    }

    /** @returns {number} Total elapsed milliseconds (frozen + running). */
    getElapsedMs() {
      let total = this._elapsed;
      if (this._startTime !== null) {
        total += performance.now() - this._startTime;
      }
      return Math.min(total, MAX_STOPWATCH_MS);
    }

    /**
     * Convert a raw millisecond value to its time components.
     *
     * @param {number} ms  Non-negative millisecond total.
     * @returns {TimeComponents}
     */
    formatTime(ms) {
      const totalMs  = Math.max(0, Math.floor(ms));
      const totalSec = Math.floor(totalMs / 1000);
      return {
        hours:        Math.floor(totalSec / 3600),
        minutes:      Math.floor(totalSec / 60) % 60,
        seconds:      totalSec % 60,
        milliseconds: totalMs % 1000,
      };
    }
  }

  // ============================================================
  // Exports onto namespace
  // ============================================================

  ns.MAX_STOPWATCH_MS = MAX_STOPWATCH_MS;
  ns.StopwatchTimer   = StopwatchTimer;

})(window.TimerApp = window.TimerApp || {});

/**
 * countdown.js
 *
 * CountdownTimer — manages the countdown-timer lifecycle:
 *
 *   SETUP phase (digit buffer):
 *     The user enters up to 6 digits via pushDigit(). Each new digit shifts
 *     existing digits toward higher time units (the buffer is read as HHMMSS).
 *     Example: pressing [1, 2, 3] → "00:01:23" (12 = MM, 3 = last SS digit).
 *
 *   set():
 *     Normalises the raw buffer value into a canonical HH:MM:SS using standard
 *     sexagesimal conversion (total seconds). Defaults to 10 s when the buffer
 *     represents 0.
 *
 *   Running phase:
 *     Counts down from targetMs toward 0. Signals isFinished() when remaining
 *     reaches 0. clear() (outside SETUP) resets remaining back to targetMs.
 *
 * Exposed on the global TimerApp namespace (IIFE pattern, no ES6 modules).
 */

(function(ns) {
  'use strict';

  /** Maximum countdown target: 999:59:59 in seconds. */
  const MAX_COUNTDOWN_SECONDS = 999 * 3600 + 59 * 60 + 59;

  /**
   * @typedef {Object} TimeComponents
   * @property {number} hours        0–999
   * @property {number} minutes      0–59
   * @property {number} seconds      0–59
   * @property {number} milliseconds 0–999
   */

  class CountdownTimer {
    constructor() {
      /** @type {number[]} Digit buffer: 0–6 single-digit entries (0–9). */
      this._digitBuffer  = [];
      /** @type {number} Target duration in ms (set by set()). */
      this._targetMs     = 0;
      /** @type {number} Remaining ms (ticks toward 0). */
      this._remainingMs  = 0;
      /** @type {number|null} performance.now() timestamp of last start/resume. */
      this._startTime    = null;
      /** @type {boolean} True once remaining reaches 0. */
      this._finished     = false;
    }

    // ------------------------------------------------------------------
    // SETUP-phase: digit buffer
    // ------------------------------------------------------------------

    /**
     * Append a digit (0–9) to the buffer.
     * Maximum buffer length is 6 (representing HHMMSS). Excess digits are ignored.
     *
     * @param {number} digit  Integer 0–9.
     */
    pushDigit(digit) {
      if (this._digitBuffer.length < 6) {
        this._digitBuffer.push(digit);
      }
    }

    /** Clear the digit buffer. */
    clearDigits() {
      this._digitBuffer = [];
    }

    /**
     * Return the current digit buffer interpreted as HHMMSS without normalising.
     * Used to update the display while the user is still entering digits.
     *
     * @returns {TimeComponents}
     */
    getSetupDisplay() {
      const padded  = this._digitBuffer.join('').padStart(6, '0');
      return {
        hours:        parseInt(padded.slice(0, 2), 10),
        minutes:      parseInt(padded.slice(2, 4), 10),
        seconds:      parseInt(padded.slice(4, 6), 10),
        milliseconds: 0,
      };
    }

    /**
     * Commit the digit buffer:
     *   1. Read raw HH/MM/SS from the padded buffer.
     *   2. Convert to total seconds (may exceed 59 per unit).
     *   3. Clamp to MAX_COUNTDOWN_SECONDS.
     *   4. Default to 10 s when total is 0.
     *   5. Store as targetMs and initialise remainingMs.
     */
    set() {
      const raw   = this.getSetupDisplay();
      let totalSec = raw.hours * 3600 + raw.minutes * 60 + raw.seconds;

      if (totalSec === 0) {
        totalSec = 10; // default
      }
      totalSec = Math.min(totalSec, MAX_COUNTDOWN_SECONDS);

      this._targetMs    = totalSec * 1000;
      this._remainingMs = this._targetMs;
      this._digitBuffer = [];
      this._startTime   = null;
      this._finished    = false;
    }

    // ------------------------------------------------------------------
    // Timer control
    // ------------------------------------------------------------------

    /** Start counting down (call after set()). */
    start() {
      this._finished  = false;
      this._startTime = performance.now();
    }

    /** Freeze the remaining counter. */
    pause() {
      if (this._startTime !== null) {
        const elapsed     = performance.now() - this._startTime;
        this._remainingMs = Math.max(0, this._remainingMs - elapsed);
        this._startTime   = null;
      }
    }

    /** Resume counting down from the frozen remaining total. */
    resume() {
      if (this._startTime === null) {
        this._startTime = performance.now();
      }
    }

    /**
     * Reset remaining time back to targetMs.
     * Does NOT clear the targetMs or the digit buffer (digit buffer was already
     * cleared by set()).
     */
    clear() {
      this._remainingMs = this._targetMs;
      this._startTime   = null;
      this._finished    = false;
    }

    // ------------------------------------------------------------------
    // Tick
    // ------------------------------------------------------------------

    /**
     * Compute current remaining time.
     *
     * When remaining reaches 0 the timer is frozen and isFinished() returns true.
     *
     * @returns {TimeComponents}
     */
    tick() {
      let remaining = this._remainingMs;
      if (this._startTime !== null) {
        const elapsed = performance.now() - this._startTime;
        remaining     = this._remainingMs - elapsed;
      }

      if (remaining <= 0) {
        remaining         = 0;
        this._remainingMs = 0;
        this._startTime   = null;
        this._finished    = true;
      }

      return this._msToTime(remaining);
    }

    // ------------------------------------------------------------------
    // Accessors
    // ------------------------------------------------------------------

    /** @returns {boolean} True once remaining time reaches 0. */
    isFinished() {
      return this._finished;
    }

    /** @returns {number} Remaining ms as of the last tick (or initial state). */
    getRemainingMs() {
      return this._remainingMs;
    }

    /** @returns {number} Target duration in ms (set by set()). */
    getTargetMs() {
      return this._targetMs;
    }

    // ------------------------------------------------------------------
    // Private helpers
    // ------------------------------------------------------------------

    /**
     * @param {number} ms  Non-negative millisecond total.
     * @returns {TimeComponents}
     */
    _msToTime(ms) {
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

  ns.MAX_COUNTDOWN_SECONDS = MAX_COUNTDOWN_SECONDS;
  ns.CountdownTimer        = CountdownTimer;

})(window.TimerApp = window.TimerApp || {});

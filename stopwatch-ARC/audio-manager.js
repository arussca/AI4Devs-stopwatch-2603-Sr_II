/**
 * audio-manager.js
 *
 * AudioManager — produces a repeating alarm beep using the Web Audio API.
 *
 * The AudioContext is created lazily on the first playAlarm() call (browsers
 * require a user gesture before allowing audio playback, so we cannot create
 * the context at construction time).
 *
 * Alarm pattern: 0.3 s ON, 0.2 s OFF, repeated for `durationSeconds`.
 *
 * Exposed on the global TimerApp namespace (IIFE pattern, no ES6 modules).
 */

(function(ns) {
  'use strict';

  const BEEP_FREQUENCY = 880;   // Hz — a clear, attention-grabbing tone
  const BEEP_ON_SEC    = 0.3;   // seconds the oscillator is on per cycle
  const BEEP_OFF_SEC   = 0.2;   // seconds of silence per cycle
  const BEEP_GAIN      = 0.5;   // master volume (0–1)

  class AudioManager {
    constructor() {
      /** @type {AudioContext|null} Lazily initialised. */
      this._context    = null;
      /** @type {boolean} */
      this._playing    = false;
      /** @type {number|null} setTimeout handle used to stop the alarm. */
      this._stopHandle = null;
      /** @type {AudioNode[]} Active oscillator nodes (for early stop). */
      this._nodes      = [];
    }

    /**
     * Play a repeating beep alarm for `durationSeconds`.
     * Multiple concurrent calls are safe — a second call cancels the first.
     *
     * @param {number} [durationSeconds=10]
     */
    playAlarm(durationSeconds = 10) {
      this.stopAlarm(); // cancel any in-progress alarm

      this._context = this._context ?? new AudioContext();
      const ctx     = this._context;

      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      this._playing = true;
      this._nodes   = [];
      const now     = ctx.currentTime;
      const cycle   = BEEP_ON_SEC + BEEP_OFF_SEC;
      const cycles  = Math.ceil(durationSeconds / cycle);

      for (let i = 0; i < cycles; i++) {
        const beepStart = now + i * cycle;
        const beepEnd   = beepStart + BEEP_ON_SEC;

        if (beepStart >= now + durationSeconds) break;

        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type            = 'sine';
        osc.frequency.value = BEEP_FREQUENCY;
        gain.gain.value     = BEEP_GAIN;

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(beepStart);
        osc.stop(Math.min(beepEnd, now + durationSeconds));

        this._nodes.push(osc, gain);
      }

      this._stopHandle = setTimeout(() => {
        this._playing    = false;
        this._stopHandle = null;
        this._nodes      = [];
      }, durationSeconds * 1000);
    }

    /** Stop any ongoing alarm immediately. */
    stopAlarm() {
      if (this._stopHandle !== null) {
        clearTimeout(this._stopHandle);
        this._stopHandle = null;
      }

      if (this._context) {
        for (const node of this._nodes) {
          try { node.disconnect(); } catch (_) { /* already disconnected */ }
        }
      }

      this._nodes   = [];
      this._playing = false;
    }

    /** @returns {boolean} True while the alarm is sounding. */
    isPlaying() {
      return this._playing;
    }
  }

  // ============================================================
  // Exports onto namespace
  // ============================================================

  ns.AudioManager = AudioManager;

})(window.TimerApp = window.TimerApp || {});

/**
 * ui-controller.js
 *
 * UIController — owns ALL DOM creation, rendering and event binding.
 *
 * Responsibilities:
 *   - Create the full DOM tree once (init()).
 *   - Re-render the content area when the application state changes (render()).
 *   - Update only the time digits on every animation frame (updateDisplay()).
 *   - Toggle the blink CSS class for the Finished state (setFinishedMode()).
 *   - Forward every user interaction to the appropriate App action method.
 *
 * Design notes:
 *   - No business logic lives here; the UIController is purely presentational.
 *   - DOM nodes are reused across renders via the `_el` reference map — only
 *     the content area is rebuilt on state changes.
 *
 * Exposed on the global TimerApp namespace (IIFE pattern, no ES6 modules).
 */

(function(ns) {
  'use strict';

  const { AppState, StopwatchState, CountdownState } = ns;

  /** Numeric keypad layout: two rows of 6 buttons each.
   *  Row 0 (top): 5 6 7 8 9 Set
   *  Row 1 (bot): 0 1 2 3 4 Clear
   */
  const KEYPAD_ROWS = [
    [5, 6, 7, 8, 9, 'Set'],
    [0, 1, 2, 3, 4, 'Clear'],
  ];

  /**
   * @typedef {Object} AppSnapshot
   * @property {string} app        Current AppState value.
   * @property {string} stopwatch  Current StopwatchState value.
   * @property {string} countdown  Current CountdownState value.
   */

  /**
   * @typedef {Object} TimeComponents
   * @property {number} hours
   * @property {number} minutes
   * @property {number} seconds
   * @property {number} milliseconds
   */

  class UIController {
    /**
     * @param {object} app  The App instance; provides all action callbacks.
     */
    constructor(app) {
      this._app = app;

      /**
       * Persistent element references (never recreated after init).
       * @type {{ shell, header, content, footer }}
       */
      this._el = {};

      /**
       * Ephemeral element references — rebuilt on each render().
       * @type {{ hms: HTMLElement|null, ms: HTMLElement|null, display: HTMLElement|null }}
       */
      this._live = { hms: null, ms: null, display: null };
    }

    // ==================================================================
    // Public API
    // ==================================================================

    /** Create the full DOM skeleton and append it to document.body. */
    init() {
      const shell   = this._div('app-shell');
      const header  = this._buildHeader();
      const content = this._div('app-content');
      const footer  = this._buildFooter();

      shell.append(header, content, footer);
      document.body.appendChild(shell);

      this._el.shell   = shell;
      this._el.header  = header;
      this._el.content = content;
      this._el.footer  = footer;
    }

    /**
     * Re-render the content area based on the current application snapshot.
     * @param {AppSnapshot} snapshot
     */
    render(snapshot) {
      this._live = { hms: null, ms: null, display: null };
      this._el.content.innerHTML = '';

      // Show / hide footer back button
      const backBtn = this._el.footer.querySelector('.btn-back');
      backBtn.classList.toggle('hidden', snapshot.app === AppState.MAIN);

      switch (snapshot.app) {
        case AppState.MAIN:
          this._renderMain();
          break;
        case AppState.STOPWATCH:
          this._renderStopwatch(snapshot.stopwatch);
          break;
        case AppState.COUNTDOWN:
          this._renderCountdown(snapshot.countdown);
          break;
      }
    }

    /**
     * Update only the time digits (fast path, called every rAF frame).
     * @param {TimeComponents} time
     */
    updateDisplay(time) {
      if (this._live.hms) {
        this._live.hms.textContent = this._formatHMS(time);
      }
      if (this._live.ms) {
        this._live.ms.textContent = String(time.milliseconds).padStart(3, '0');
      }
    }

    /**
     * Add or remove the blinking CSS class on the time display.
     * @param {boolean} active
     */
    setFinishedMode(active) {
      if (this._live.display) {
        this._live.display.classList.toggle('time-display--finished', active);
      }
    }

    // ==================================================================
    // Private — render helpers
    // ==================================================================

    /** Render the main-menu two-column layout. */
    _renderMain() {
      const menu = this._div('main-menu');

      // Stopwatch option (left column)
      const swOption = this._button('main-menu__option', () => this._app.onSelectStopwatch());
      const swTitle  = this._span('main-menu__title', 'Stopwatch');
      const swArrow  = this._div('arrow-icon arrow-icon--up');
      swArrow.textContent = '↑';
      swOption.append(swArrow, swTitle);

      // Countdown option (right column)
      const cdOption = this._button('main-menu__option', () => this._app.onSelectCountdown());
      const cdTitle  = this._span('main-menu__title', 'Countdown');
      const cdArrow  = this._div('arrow-icon arrow-icon--down');
      cdArrow.textContent = '↓';
      cdOption.append(cdArrow, cdTitle);

      menu.append(swOption, cdOption);
      this._el.content.appendChild(menu);
    }

    /**
     * Render the stopwatch area for the given state.
     * @param {string} state  StopwatchState value.
     */
    _renderStopwatch(state) {
      const display = this._buildTimeDisplay();
      this._el.content.appendChild(display);

      const btnRow = this._div('btn-row');

      if (state === StopwatchState.FINISHED) {
        btnRow.classList.add('btn-row--single');
        btnRow.appendChild(this._actionBtn('Clear', 'clear', () => this._app.onClear()));
      } else {
        const leftBtn = state === StopwatchState.PAUSED
          ? this._actionBtn('Continue', 'continue', () => this._app.onContinue())
          : state === StopwatchState.RUNNING
            ? this._actionBtn('Pause', 'pause', () => this._app.onPause())
            : this._actionBtn('Start', 'start', () => this._app.onStart());

        btnRow.append(leftBtn, this._actionBtn('Clear', 'clear', () => this._app.onClear()));
      }

      this._el.content.appendChild(btnRow);
    }

    /**
     * Render the countdown area for the given state.
     * @param {string} state  CountdownState value.
     */
    _renderCountdown(state) {
      if (state === CountdownState.SETUP) {
        const display = this._buildTimeDisplay();
        this._el.content.appendChild(display);
        this._el.content.appendChild(this._buildNumericKeypad());
        return;
      }

      const display = this._buildTimeDisplay();
      this._el.content.appendChild(display);

      const btnRow = this._div('btn-row');

      if (state === CountdownState.FINISHED) {
        btnRow.classList.add('btn-row--single');
        btnRow.appendChild(this._actionBtn('Clear', 'clear', () => this._app.onClear()));
      } else {
        const leftBtn = state === CountdownState.PAUSED
          ? this._actionBtn('Continue', 'continue', () => this._app.onContinue())
          : state === CountdownState.RUNNING
            ? this._actionBtn('Pause', 'pause', () => this._app.onPause())
            : this._actionBtn('Start', 'start', () => this._app.onStart());

        btnRow.append(leftBtn, this._actionBtn('Clear', 'clear', () => this._app.onClear()));
      }

      this._el.content.appendChild(btnRow);
    }

    // ==================================================================
    // Private — DOM builders
    // ==================================================================

    /** Build the persistent header bar. */
    _buildHeader() {
      const header = this._div('app-header');
      header.textContent = 'AI4Devs stopwatch/countdown exercise. Anthony Russo Cabrera';
      return header;
    }

    /** Build the persistent footer bar with the Back button. */
    _buildFooter() {
      const footer = this._div('app-footer');

      const backBtn = this._button('btn-back hidden', () => this._app.onBack());
      const arrow   = this._span('btn-back__arrow', '◀');
      const label   = this._span('', 'Back');
      backBtn.append(arrow, label);
      footer.appendChild(backBtn);

      return footer;
    }

    /**
     * Build the time-display widget and register live references.
     * @returns {HTMLElement}
     */
    _buildTimeDisplay() {
      const display = this._div('time-display');

      const hms = this._span('time-display__hms', '00:00:00');
      const ms  = this._span('time-display__ms',  '000');

      display.append(hms, ms);

      this._live.hms     = hms;
      this._live.ms      = ms;
      this._live.display = display;

      return display;
    }

    /**
     * Build the countdown numeric keypad (2 rows × 6 buttons).
     * @returns {HTMLElement}
     */
    _buildNumericKeypad() {
      const keypad = this._div('keypad');

      for (const row of KEYPAD_ROWS) {
        for (const key of row) {
          let btn;
          if (key === 'Set') {
            btn = this._button('btn-keypad btn-keypad--set', () => this._app.onCountdownSet());
            btn.textContent = 'Set';
          } else if (key === 'Clear') {
            btn = this._button('btn-keypad btn-keypad--clear', () => this._app.onCountdownClear());
            btn.textContent = 'Clear';
          } else {
            btn = this._button(`btn-keypad btn-keypad--digit`, () => this._app.onCountdownDigit(key));
            btn.textContent = String(key);
          }
          keypad.appendChild(btn);
        }
      }

      return keypad;
    }

    /**
     * Create an action button with semantic CSS modifier.
     * @param {string}   label    Button text.
     * @param {string}   variant  'start'|'pause'|'continue'|'clear'
     * @param {Function} handler
     * @returns {HTMLButtonElement}
     */
    _actionBtn(label, variant, handler) {
      const btn = this._button(`btn-action btn-action--${variant}`, handler);
      btn.textContent = label;
      return btn;
    }

    // ==================================================================
    // Private — low-level DOM helpers
    // ==================================================================

    /**
     * @param {string} classes  Space-separated CSS class names.
     * @returns {HTMLDivElement}
     */
    _div(classes) {
      const el = document.createElement('div');
      if (classes) el.className = classes;
      return el;
    }

    /**
     * @param {string}   classes  Space-separated CSS class names.
     * @param {string}   text     Optional text content.
     * @returns {HTMLSpanElement}
     */
    _span(classes, text = '') {
      const el = document.createElement('span');
      if (classes) el.className = classes;
      el.textContent = text;
      return el;
    }

    /**
     * @param {string}   classes  Space-separated CSS class names.
     * @param {Function} handler  Click event handler.
     * @returns {HTMLButtonElement}
     */
    _button(classes, handler) {
      const btn = document.createElement('button');
      if (classes) btn.className = classes;
      btn.type = 'button';
      btn.addEventListener('click', handler);
      return btn;
    }

    // ==================================================================
    // Private — formatting
    // ==================================================================

    /**
     * Format hours:minutes:seconds with zero-padding.
     * Hours are zero-padded to at least 2 digits (up to 3 for ≥100 hours).
     * @param {TimeComponents} t
     * @returns {string}  e.g. "00:00:00" or "100:00:00"
     */
    _formatHMS(t) {
      const h = String(t.hours).padStart(2, '0');
      const m = String(t.minutes).padStart(2, '0');
      const s = String(t.seconds).padStart(2, '0');
      return `${h}:${m}:${s}`;
    }
  }

  // ============================================================
  // Exports onto namespace
  // ============================================================

  ns.UIController = UIController;

})(window.TimerApp = window.TimerApp || {});

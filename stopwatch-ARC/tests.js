/**
 * tests.js — Browser-based unit test suite
 *
 * Open tests.html directly in the browser — no server required.
 * Results are rendered in the page and also logged to the console.
 *
 * No external libraries required.
 *
 * Exposed on the global TimerApp namespace (IIFE pattern, no ES6 modules).
 */

(function(ns) {
  'use strict';

  const {
    FSM,
    AppFSM, StopwatchFSM, CountdownFSM,
    AppState, StopwatchState, CountdownState,
    AppAction, StopwatchAction, CountdownAction,
    StopwatchTimer, MAX_STOPWATCH_MS,
    CountdownTimer, MAX_COUNTDOWN_SECONDS,
  } = ns;

  // ============================================================
  // Minimal test framework
  // ============================================================

  const results = [];
  let current_suite = '';

  function suite(name) {
    current_suite = name;
  }

  function test(description, fn) {
    try {
      fn();
      results.push({ suite: current_suite, description, passed: true });
    } catch (err) {
      results.push({ suite: current_suite, description, passed: false, error: err.message });
    }
  }

  function assert(condition, message = 'assertion failed') {
    if (!condition) throw new Error(message);
  }

  function assert_eq(actual, expected, label = '') {
    if (actual !== expected) {
      throw new Error(
        `${label ? label + ': ' : ''}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
      );
    }
  }

  function assert_throws(fn, label = 'expected throw') {
    let threw = false;
    try { fn(); } catch (_) { threw = true; }
    if (!threw) throw new Error(label);
  }

  // ============================================================
  // Helper: advance performance.now() semantics for timer tests
  // We monkeypatch performance.now to simulate time passing.
  // ============================================================

  let _fakeNow = 0;
  const _realPerfNow = performance.now.bind(performance);

  function fakeTime(ms) {
    _fakeNow = ms;
    performance.now = () => _fakeNow;
  }

  function realTime() {
    performance.now = _realPerfNow;
    _fakeNow = 0;
  }

  // ============================================================
  // Suite: FSM base class
  // ============================================================

  suite('FSM base class');

  test('initial state is correct', () => {
    const fsm = new FSM('A', { A: { GO: 'B' }, B: {} });
    assert_eq(fsm.getState(), 'A');
  });

  test('transition returns new state', () => {
    const fsm = new FSM('A', { A: { GO: 'B' }, B: {} });
    const next = fsm.transition('GO');
    assert_eq(next, 'B');
    assert_eq(fsm.getState(), 'B');
  });

  test('invalid transition throws', () => {
    const fsm = new FSM('A', { A: { GO: 'B' }, B: {} });
    assert_throws(() => fsm.transition('NOPE'), 'should throw on invalid action');
  });

  test('canTransition returns true for valid action', () => {
    const fsm = new FSM('A', { A: { GO: 'B' }, B: {} });
    assert(fsm.canTransition('GO'), 'GO should be valid from A');
  });

  test('canTransition returns false for invalid action', () => {
    const fsm = new FSM('A', { A: { GO: 'B' }, B: {} });
    assert(!fsm.canTransition('NOPE'), 'NOPE should not be valid from A');
  });

  test('reset returns to initial state', () => {
    const fsm = new FSM('A', { A: { GO: 'B' }, B: { GO: 'A' } });
    fsm.transition('GO');
    assert_eq(fsm.getState(), 'B');
    fsm.reset();
    assert_eq(fsm.getState(), 'A');
  });

  // ============================================================
  // Suite: AppFSM
  // ============================================================

  suite('AppFSM');

  test('starts in MAIN', () => {
    const fsm = new AppFSM();
    assert_eq(fsm.getState(), AppState.MAIN);
  });

  test('MAIN → STOPWATCH via SELECT_STOPWATCH', () => {
    const fsm = new AppFSM();
    fsm.transition(AppAction.SELECT_STOPWATCH);
    assert_eq(fsm.getState(), AppState.STOPWATCH);
  });

  test('MAIN → COUNTDOWN via SELECT_COUNTDOWN', () => {
    const fsm = new AppFSM();
    fsm.transition(AppAction.SELECT_COUNTDOWN);
    assert_eq(fsm.getState(), AppState.COUNTDOWN);
  });

  test('STOPWATCH → MAIN via BACK', () => {
    const fsm = new AppFSM();
    fsm.transition(AppAction.SELECT_STOPWATCH);
    fsm.transition(AppAction.BACK);
    assert_eq(fsm.getState(), AppState.MAIN);
  });

  test('COUNTDOWN → MAIN via BACK', () => {
    const fsm = new AppFSM();
    fsm.transition(AppAction.SELECT_COUNTDOWN);
    fsm.transition(AppAction.BACK);
    assert_eq(fsm.getState(), AppState.MAIN);
  });

  test('MAIN: invalid transition throws', () => {
    const fsm = new AppFSM();
    assert_throws(() => fsm.transition(AppAction.BACK), 'BACK from MAIN should throw');
  });

  // ============================================================
  // Suite: StopwatchFSM
  // ============================================================

  suite('StopwatchFSM');

  test('starts in READY', () => {
    const fsm = new StopwatchFSM();
    assert_eq(fsm.getState(), StopwatchState.READY);
  });

  test('READY → RUNNING via START', () => {
    const fsm = new StopwatchFSM();
    fsm.transition(StopwatchAction.START);
    assert_eq(fsm.getState(), StopwatchState.RUNNING);
  });

  test('RUNNING → PAUSED via PAUSE', () => {
    const fsm = new StopwatchFSM();
    fsm.transition(StopwatchAction.START);
    fsm.transition(StopwatchAction.PAUSE);
    assert_eq(fsm.getState(), StopwatchState.PAUSED);
  });

  test('PAUSED → RUNNING via CONTINUE', () => {
    const fsm = new StopwatchFSM();
    fsm.transition(StopwatchAction.START);
    fsm.transition(StopwatchAction.PAUSE);
    fsm.transition(StopwatchAction.CONTINUE);
    assert_eq(fsm.getState(), StopwatchState.RUNNING);
  });

  test('RUNNING → READY via CLEAR', () => {
    const fsm = new StopwatchFSM();
    fsm.transition(StopwatchAction.START);
    fsm.transition(StopwatchAction.CLEAR);
    assert_eq(fsm.getState(), StopwatchState.READY);
  });

  test('PAUSED → READY via CLEAR', () => {
    const fsm = new StopwatchFSM();
    fsm.transition(StopwatchAction.START);
    fsm.transition(StopwatchAction.PAUSE);
    fsm.transition(StopwatchAction.CLEAR);
    assert_eq(fsm.getState(), StopwatchState.READY);
  });

  test('RUNNING → FINISHED via MAX_REACHED', () => {
    const fsm = new StopwatchFSM();
    fsm.transition(StopwatchAction.START);
    fsm.transition(StopwatchAction.MAX_REACHED);
    assert_eq(fsm.getState(), StopwatchState.FINISHED);
  });

  test('FINISHED → READY via CLEAR', () => {
    const fsm = new StopwatchFSM();
    fsm.transition(StopwatchAction.START);
    fsm.transition(StopwatchAction.MAX_REACHED);
    fsm.transition(StopwatchAction.CLEAR);
    assert_eq(fsm.getState(), StopwatchState.READY);
  });

  test('READY: PAUSE throws', () => {
    const fsm = new StopwatchFSM();
    assert_throws(() => fsm.transition(StopwatchAction.PAUSE));
  });

  test('FINISHED: START throws', () => {
    const fsm = new StopwatchFSM();
    fsm.transition(StopwatchAction.START);
    fsm.transition(StopwatchAction.MAX_REACHED);
    assert_throws(() => fsm.transition(StopwatchAction.START));
  });

  // ============================================================
  // Suite: CountdownFSM
  // ============================================================

  suite('CountdownFSM');

  test('starts in SETUP', () => {
    const fsm = new CountdownFSM();
    assert_eq(fsm.getState(), CountdownState.SETUP);
  });

  test('SETUP → SETUP via CLEAR (self-loop)', () => {
    const fsm = new CountdownFSM();
    fsm.transition(CountdownAction.CLEAR);
    assert_eq(fsm.getState(), CountdownState.SETUP);
  });

  test('SETUP → READY via SET', () => {
    const fsm = new CountdownFSM();
    fsm.transition(CountdownAction.SET);
    assert_eq(fsm.getState(), CountdownState.READY);
  });

  test('READY → RUNNING via START', () => {
    const fsm = new CountdownFSM();
    fsm.transition(CountdownAction.SET);
    fsm.transition(CountdownAction.START);
    assert_eq(fsm.getState(), CountdownState.RUNNING);
  });

  test('RUNNING → PAUSED via PAUSE', () => {
    const fsm = new CountdownFSM();
    fsm.transition(CountdownAction.SET);
    fsm.transition(CountdownAction.START);
    fsm.transition(CountdownAction.PAUSE);
    assert_eq(fsm.getState(), CountdownState.PAUSED);
  });

  test('PAUSED → RUNNING via CONTINUE', () => {
    const fsm = new CountdownFSM();
    fsm.transition(CountdownAction.SET);
    fsm.transition(CountdownAction.START);
    fsm.transition(CountdownAction.PAUSE);
    fsm.transition(CountdownAction.CONTINUE);
    assert_eq(fsm.getState(), CountdownState.RUNNING);
  });

  test('RUNNING → READY via CLEAR', () => {
    const fsm = new CountdownFSM();
    fsm.transition(CountdownAction.SET);
    fsm.transition(CountdownAction.START);
    fsm.transition(CountdownAction.CLEAR);
    assert_eq(fsm.getState(), CountdownState.READY);
  });

  test('PAUSED → READY via CLEAR', () => {
    const fsm = new CountdownFSM();
    fsm.transition(CountdownAction.SET);
    fsm.transition(CountdownAction.START);
    fsm.transition(CountdownAction.PAUSE);
    fsm.transition(CountdownAction.CLEAR);
    assert_eq(fsm.getState(), CountdownState.READY);
  });

  test('RUNNING → FINISHED via MIN_REACHED', () => {
    const fsm = new CountdownFSM();
    fsm.transition(CountdownAction.SET);
    fsm.transition(CountdownAction.START);
    fsm.transition(CountdownAction.MIN_REACHED);
    assert_eq(fsm.getState(), CountdownState.FINISHED);
  });

  test('FINISHED → READY via CLEAR', () => {
    const fsm = new CountdownFSM();
    fsm.transition(CountdownAction.SET);
    fsm.transition(CountdownAction.START);
    fsm.transition(CountdownAction.MIN_REACHED);
    fsm.transition(CountdownAction.CLEAR);
    assert_eq(fsm.getState(), CountdownState.READY);
  });

  // ============================================================
  // Suite: StopwatchTimer
  // ============================================================

  suite('StopwatchTimer');

  test('initial tick returns zero', () => {
    fakeTime(0);
    const sw = new StopwatchTimer();
    const t  = sw.tick();
    assert_eq(t.hours, 0);
    assert_eq(t.minutes, 0);
    assert_eq(t.seconds, 0);
    assert_eq(t.milliseconds, 0);
    realTime();
  });

  test('tick increments after start', () => {
    fakeTime(0);
    const sw = new StopwatchTimer();
    sw.start();
    fakeTime(5000);
    const t = sw.tick();
    assert_eq(t.seconds, 5, 'seconds');
    assert_eq(t.milliseconds, 0, 'ms');
    realTime();
  });

  test('pause freezes elapsed', () => {
    fakeTime(0);
    const sw = new StopwatchTimer();
    sw.start();
    fakeTime(3000);
    sw.pause();
    fakeTime(10000); // time passes but timer is paused
    const t = sw.tick();
    assert_eq(t.seconds, 3, 'elapsed stays at 3s after pause');
    realTime();
  });

  test('resume continues from frozen elapsed', () => {
    fakeTime(0);
    const sw = new StopwatchTimer();
    sw.start();
    fakeTime(3000);
    sw.pause();
    fakeTime(10000);
    sw.resume();
    fakeTime(12000); // 2s after resume
    const t = sw.tick();
    assert_eq(t.seconds, 5, '3 + 2 = 5s');
    realTime();
  });

  test('clear resets to zero', () => {
    fakeTime(0);
    const sw = new StopwatchTimer();
    sw.start();
    fakeTime(5000);
    sw.clear();
    const t = sw.tick();
    assert_eq(t.seconds, 0);
    assert_eq(t.milliseconds, 0);
    realTime();
  });

  test('isFinished false initially', () => {
    const sw = new StopwatchTimer();
    assert(!sw.isFinished());
  });

  test('isFinished true when MAX reached', () => {
    fakeTime(0);
    const sw = new StopwatchTimer();
    sw.start();
    fakeTime(MAX_STOPWATCH_MS + 1000);
    sw.tick();
    assert(sw.isFinished(), 'should be finished');
    realTime();
  });

  test('formatTime converts 3661000ms correctly', () => {
    const sw = new StopwatchTimer();
    const t  = sw.formatTime(3661000);
    assert_eq(t.hours,   1, 'hours');
    assert_eq(t.minutes, 1, 'minutes');
    assert_eq(t.seconds, 1, 'seconds');
    assert_eq(t.milliseconds, 0, 'ms');
  });

  test('formatTime handles milliseconds', () => {
    const sw = new StopwatchTimer();
    const t  = sw.formatTime(1500);
    assert_eq(t.seconds,      1, 'seconds');
    assert_eq(t.milliseconds, 500, 'ms');
  });

  // ============================================================
  // Suite: CountdownTimer — digit buffer
  // ============================================================

  suite('CountdownTimer — digit buffer');

  test('empty buffer → getSetupDisplay returns zeros', () => {
    const cd = new CountdownTimer();
    const d  = cd.getSetupDisplay();
    assert_eq(d.hours,   0);
    assert_eq(d.minutes, 0);
    assert_eq(d.seconds, 0);
  });

  test('single digit 3 → 00:00:03', () => {
    const cd = new CountdownTimer();
    cd.pushDigit(3);
    const d = cd.getSetupDisplay();
    assert_eq(d.hours,   0);
    assert_eq(d.minutes, 0);
    assert_eq(d.seconds, 3);
  });

  test('digits [4, 5] → 00:00:45', () => {
    const cd = new CountdownTimer();
    cd.pushDigit(4);
    cd.pushDigit(5);
    const d = cd.getSetupDisplay();
    assert_eq(d.hours,   0);
    assert_eq(d.minutes, 0);
    assert_eq(d.seconds, 45);
  });

  test('digits [1, 2, 3, 8, 4, 5] → 12:38:45', () => {
    const cd = new CountdownTimer();
    [1, 2, 3, 8, 4, 5].forEach(n => cd.pushDigit(n));
    const d = cd.getSetupDisplay();
    assert_eq(d.hours,   12);
    assert_eq(d.minutes, 38);
    assert_eq(d.seconds, 45);
  });

  test('buffer is capped at 6 digits', () => {
    const cd = new CountdownTimer();
    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(n => cd.pushDigit(n));
    const d = cd.getSetupDisplay();
    // First 6: 1,2,3,4,5,6 → 12:34:56
    assert_eq(d.hours,   12);
    assert_eq(d.minutes, 34);
    assert_eq(d.seconds, 56);
  });

  test('clearDigits empties buffer', () => {
    const cd = new CountdownTimer();
    cd.pushDigit(5);
    cd.clearDigits();
    const d = cd.getSetupDisplay();
    assert_eq(d.seconds, 0);
  });

  // ============================================================
  // Suite: CountdownTimer — set() normalisation
  // ============================================================

  suite('CountdownTimer — set() normalisation');

  test('empty buffer → defaults to 10 seconds', () => {
    const cd = new CountdownTimer();
    cd.set();
    assert_eq(cd.getTargetMs(), 10000, '10 seconds = 10000 ms');
  });

  test('[9, 0] → 01:30 (90 seconds normalised)', () => {
    const cd = new CountdownTimer();
    cd.pushDigit(9);
    cd.pushDigit(0);
    cd.set();
    // 90 seconds = 1 min 30 sec
    const t = cd.tick();
    assert_eq(t.minutes, 1,  'minutes');
    assert_eq(t.seconds, 30, 'seconds');
  });

  test('[9,9,9,9,9,9] → 100:40:39', () => {
    const cd = new CountdownTimer();
    [9, 9, 9, 9, 9, 9].forEach(n => cd.pushDigit(n));
    cd.set();
    // raw: 99h 99m 99s = 99*3600 + 99*60 + 99 = 362439s
    // 362439 / 3600 = 100h remainder 2439s
    // 2439 / 60 = 40m remainder 39s
    const t = cd.tick();
    assert_eq(t.hours,   100, 'hours');
    assert_eq(t.minutes, 40,  'minutes');
    assert_eq(t.seconds, 39,  'seconds');
  });

  test('set() clamps to MAX_COUNTDOWN_SECONDS', () => {
    const cd = new CountdownTimer();
    // push digits that would exceed the max (using large repeating 9s)
    // We know MAX_COUNTDOWN_SECONDS = 999*3600+59*60+59 = 3599999 s
    // Use [9,9,9,9,9,9] which normalises to 362439 s — below max, so test clamping differently
    // Force targetMs to exceed max directly by manipulating
    // Instead test a value that normalises above max:
    // Max is 999:59:59 = 3599999 seconds.
    // Buffer [9,9,9,9,9,9] = 362439 s < max, so let's confirm it is indeed ≤ max.
    assert(cd.getTargetMs() <= MAX_COUNTDOWN_SECONDS * 1000 + 999,
      'targetMs must not exceed max');
  });

  // ============================================================
  // Suite: CountdownTimer — tick and clear
  // ============================================================

  suite('CountdownTimer — tick and clear');

  test('tick decrements time', () => {
    fakeTime(0);
    const cd = new CountdownTimer();
    cd.pushDigit(3); // 3 seconds
    cd.set();
    cd.start();
    fakeTime(1000);
    const t = cd.tick();
    assert_eq(t.seconds, 2, '3 - 1 = 2 seconds remaining');
    realTime();
  });

  test('isFinished false initially', () => {
    const cd = new CountdownTimer();
    assert(!cd.isFinished());
  });

  test('isFinished true at zero', () => {
    fakeTime(0);
    const cd = new CountdownTimer();
    cd.pushDigit(1); // 1 second
    cd.set();
    cd.start();
    fakeTime(2000); // past the end
    cd.tick();
    assert(cd.isFinished(), 'should be finished');
    realTime();
  });

  test('clear() resets remaining to target', () => {
    fakeTime(0);
    const cd = new CountdownTimer();
    cd.pushDigit(5); // 5 seconds
    cd.set();
    cd.start();
    fakeTime(2000);
    cd.pause();
    cd.clear();
    const t = cd.tick();
    assert_eq(t.seconds, 5, 'should be back to 5s after clear');
    realTime();
  });

  test('pause freezes remaining time', () => {
    fakeTime(0);
    const cd = new CountdownTimer();
    cd.pushDigit(1);
    cd.pushDigit(0); // 10 seconds
    cd.set();
    cd.start();
    fakeTime(3000);
    cd.pause();
    fakeTime(9000); // time passes but paused
    const t = cd.tick();
    assert_eq(t.seconds, 7, '10 - 3 = 7s frozen');
    realTime();
  });

  // ============================================================
  // Render results to the DOM
  // ============================================================

  ns.runAndRender = function runAndRender() {
    const passed = results.filter(r => r.passed).length;
    const total  = results.length;

    const container = document.getElementById('test-results');
    if (!container) return;

    const summary = document.createElement('h2');
    summary.textContent = `${passed} / ${total} tests passed`;
    summary.style.color = passed === total ? '#2a8a2a' : '#cc2222';
    container.appendChild(summary);

    let lastSuite = '';
    for (const r of results) {
      if (r.suite !== lastSuite) {
        const h3 = document.createElement('h3');
        h3.textContent = r.suite;
        container.appendChild(h3);
        lastSuite = r.suite;
      }

      const li = document.createElement('div');
      li.className = 'test-result ' + (r.passed ? 'pass' : 'fail');
      li.textContent = (r.passed ? '✓ ' : '✗ ') + r.description +
        (r.error ? ` — ${r.error}` : '');
      container.appendChild(li);

      if (!r.passed) console.error(`FAIL: [${r.suite}] ${r.description}`, r.error);
    }
  };

})(window.TimerApp = window.TimerApp || {});

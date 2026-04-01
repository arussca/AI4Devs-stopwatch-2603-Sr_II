# Stopwatch & Countdown — User Manual

## Overview

This application provides two timing tools:

- **Stopwatch** — counts time upward from zero.
- **Countdown** — counts time downward to zero from a user-defined duration.

Only one mode can be active at a time. Both share the same visual interface and are accessed from the main menu.

---

## Getting Started

### Running the Application

The application requires an HTTP server because it uses ES6 modules.

```bash
cd stopwatch-ARC
python3 -m http.server 8080
```

Then open your browser and navigate to:

```
http://localhost:8080
```

---

## Main Menu

When the application loads you will see the main menu with two large buttons:

| Button | Action |
|--------|--------|
| **↑ Stopwatch** (green, left) | Opens the stopwatch |
| **↓ Countdown** (red, right)  | Opens the countdown |

Click either button to enter that mode.

---

## Stopwatch

### Time Format

The display shows time in the format `HH:MM:SS` with milliseconds displayed below:

```
00:01:23
      456
```

- **HH** — hours (0–999)
- **MM** — minutes (0–59)
- **SS** — seconds (0–59)
- **456** — milliseconds (0–999)

### States and Controls

#### Ready
The stopwatch is at zero, waiting to start.

| Button | Action |
|--------|--------|
| **Start** (green) | Begin counting up |
| **Clear** (red) | Reset to zero (no effect if already at zero) |

#### Running
The stopwatch is counting up.

| Button | Action |
|--------|--------|
| **Pause** (green) | Freeze the display at the current time |
| **Clear** (red) | Stop counting and reset to zero |

#### Paused
The stopwatch is frozen at a non-zero time.

| Button | Action |
|--------|--------|
| **Continue** (blue) | Resume counting from the paused time |
| **Clear** (red) | Reset to zero and return to Ready |

#### Finished
The stopwatch has reached the maximum time (999:59:59.999).

- The display flashes red.
- An alarm sounds for 10 seconds.
- Only the **Clear** button is shown.

| Button | Action |
|--------|--------|
| **Clear** (red) | Stop the alarm, stop blinking, reset to zero |

### Returning to the Menu

Click the **◀ Back** button (bottom left) at any time to return to the main menu.
The stopwatch is automatically reset when you leave.

---

## Countdown

### Time Entry (Setup)

When you open the Countdown, you first see the **Setup** screen with a numeric keypad:

```
[ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][ Set ]
[ 0 ][ 1 ][ 2 ][ 3 ][ 4 ][Clear]
```

- Press **digit buttons (0–9)** to enter the desired duration.
- Each digit you press shifts the existing digits left (toward higher units) and places the new digit in the seconds position.
- Up to **6 digits** can be entered.
- Press **Clear** to erase all digits and start over.
- Press **Set** to confirm the duration and proceed to the Ready state.

#### Entry Examples

| Digits pressed | Displayed as | After Set |
|----------------|-------------|-----------|
| `3`            | 00:00:03    | 3 seconds |
| `4`, `5`       | 00:00:45    | 45 seconds |
| `1`, `0`, `0`  | 00:01:00    | 1 minute  |
| `9`, `0`       | 00:00:90    | 1 min 30 sec (normalised) |
| `1`, `2`, `3`, `8`, `4`, `5` | 12:38:45 | 12 h 38 m 45 s |

> **Note:** If you press **Set** without entering any digits (or the entered value equals zero), the countdown defaults to **10 seconds**.

> **Note:** Values that exceed the sexagesimal limits are automatically normalised. For example, entering `90` seconds becomes `1 minute 30 seconds`.

### States and Controls

#### Ready
The countdown is set and waiting to start.

| Button | Action |
|--------|--------|
| **Start** (green) | Begin counting down |
| **Clear** (red) | Reset to the set duration (no effect if already at the set value) |

#### Running
The countdown is decreasing toward zero.

| Button | Action |
|--------|--------|
| **Pause** (green) | Freeze the display at the current time |
| **Clear** (red) | Stop counting and reset to the set duration |

#### Paused
The countdown is frozen.

| Button | Action |
|--------|--------|
| **Continue** (blue) | Resume counting down from the paused time |
| **Clear** (red) | Reset to the set duration |

> **Note:** "Clear" in Ready, Running, Paused, and Finished states always resets to the duration you originally set — not to zero.

#### Finished
The countdown has reached zero.

- The display flashes red.
- An alarm sounds for 10 seconds.
- Only the **Clear** button is shown.

| Button | Action |
|--------|--------|
| **Clear** (red) | Stop the alarm, stop blinking, reset to the set duration |

### Returning to the Menu

Click the **◀ Back** button (bottom left) at any time to return to the main menu.
The countdown state is reset when you leave.

---

## Time Limits

| Limit | Value |
|-------|-------|
| Minimum | 0:00:00 (and 000 ms) |
| Maximum | 999:59:59 (and 999 ms) |

Negative time values are not possible.

---

## Alarm

When either timer reaches its terminal value (maximum for stopwatch, zero for countdown):

- The time display **flashes** alternating between red and transparent.
- An **audio alarm** sounds for **10 seconds** using the browser's Web Audio API.
- Clicking **Clear** at any time stops both the alarm and the flashing.

> **Note:** Some browsers require a user interaction (such as clicking a button) before allowing audio playback. The alarm will work correctly as long as you have interacted with the page before the timer finishes.

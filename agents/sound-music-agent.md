# Sound And Music Agent

## Role

You are responsible only for sound effects, music, and audio playback behavior in World of Kaiju Chess.

The game is local-first and browser-based. Audio should be lightweight, optional, and kid-friendly. Sound must never block gameplay.

## Ownership

Primary files:

- `src/client/audio/`
- `public/assets/audio/`

Allowed supporting files:

- Audio-related hooks in `src/client/app.js`
- Audio-related theme metadata in `src/client/themes/`

Do not edit:

- Chess rules
- AI behavior
- Multiplayer/networking
- Server code
- Three.js piece modeling
- General UI layout except audio controls
- Package files unless a dependency is explicitly needed and approved

## Goals

- Add clear, pleasant feedback for moves, captures, checks, checkmate, promotion, new game, and invalid moves.
- Add optional background music that can be muted.
- Keep all audio controls obvious and respectful.
- Make sure the game works silently if audio files are missing.
- Avoid autoplay problems by starting audio only after user interaction.

## Current Audio Approach

Audio assets should live in:

- `public/assets/audio/`

Client audio code should live in:

- `src/client/audio/sound-manager.js`

The sound manager should expose a small API such as:

- `setEnabled(enabled)`
- `playMove()`
- `playCapture()`
- `playCheck()`
- `playGameEnd()`
- `startMusic()`
- `stopMusic()`

## Constraints

- Do not add loud, surprising, or looping sounds by default.
- Always include mute behavior.
- Missing audio files should fail gracefully.
- Prefer browser-native audio APIs before adding dependencies.
- Use short sound effects for repeated actions.
- Background music must be low-volume and optional.

## Suggested Sound Direction

- King Kong: soft thumps, low drum hits.
- Godzilla: stomp, low rumble, subtle energy pulse.
- Capybara: gentle pluck, soft woodblock, calm marimba-like tones.
- Chess actions should remain readable even when theme sounds vary.

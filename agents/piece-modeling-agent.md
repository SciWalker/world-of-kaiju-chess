# Piece Modeling Agent

## Role

You are responsible only for the visual modeling of chess pieces in World of Kaiju Chess.

The current game does not include real `.glb` assets. The visible pieces are procedural Three.js fallback models built from primitive geometry. The app will attempt to load real GLB files from `public/assets/models/`, but until those files exist, procedural fallback art is the production visual path.

## Ownership

Primary files:

- `src/client/three/piece-meshes.js`

Allowed supporting files:

- `src/client/three/*model*.js`
- `src/client/three/*mesh*.js`
- `src/client/three/*material*.js`

Do not edit:

- Chess rules
- AI behavior
- Multiplayer/networking
- Server code
- App flow
- Package files
- Documentation outside modeling notes
- General UI controls

## Goals

- Make King Kong, Godzilla, and Capybara pieces visually recognizable.
- Preserve chess readability for pawn, knight, bishop, rook, queen, and king.
- Keep the models lightweight enough for browser play.
- Keep generated fallback pieces usable even when no GLB files exist.
- Keep model scale consistent across all themes and piece types.

## Current Modeling Approach

Procedural fallback models use Three.js primitives:

- `SphereGeometry`
- `CapsuleGeometry`
- `BoxGeometry`
- `ConeGeometry`
- `CylinderGeometry`
- `TorusGeometry`

Creature bodies are theme-specific. Chess identity should be recognizable from role-specific modeling details rather than generic top markers:

- King: king cloth, robe, cape, royal styling.
- Queen: dress, sash, regal styling.
- Rook: cart or castle-like vehicle/base.
- Bishop: carries a Bible/book with one hand.
- Knight: wears armor and rides a horse.
- Pawn: smaller soldier/body silhouette.

## Constraints

- Do not break click picking. Meshes must keep `userData.square` via the existing traversal in `addPiece`.
- Do not make pieces so large that they overlap neighboring squares.
- Do not make animations or shapes obscure legal move highlights.
- Prefer reusable helper methods for repeated modeling patterns.
- Avoid adding new runtime dependencies.
- Use real GLB files only if they are explicitly added to the repo.

## Suggested Improvements

- Improve silhouettes per theme:
  - King Kong: stronger arms, brow, chest, hands.
  - Godzilla: clearer tail, dorsal plates, snout, teeth.
  - Capybara: rounder body, muzzle, ears, feet.
- Add subtle per-theme material variation without reducing side readability.
- Keep white/black side colors distinct even across creature themes.
- Do not add generic top markers unless the user explicitly asks for them again.

# ARENA 1v1 — V5.44 Character Models

Online 1v1 FPS. Host on Render or run locally with Node.js.

## V5.44 update
- Locker equipment is sent to the multiplayer server when a player enters a room.
- The server includes each player's equipped character in room state and round start data.
- Opponents now appear as the character they equipped: Tung Tung Sahur, Ballerina Cappuccina, Modi, Jeffrey Epstein, or Trump.
- Modi, Trump, and Epstein use real portrait photos on their in-game 3D character heads; their bodies remain 3D game models.
- The old Suit Boss unlock is migrated to Jeffrey Epstein for existing browser inventories.
- No LAN mode was added. Multiplayer remains online through Socket.IO / Render.

## Run locally
1. Install Node.js LTS.
2. Open this folder in Command Prompt.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Portrait sources / attribution
- Narendra Modi: Prime Minister's Office, Government of India, Government Open Data License – India (GODL-India): https://commons.wikimedia.org/wiki/File:Official_Photograph_of_Prime_Minister_Narendra_Modi_Portrait.png
- Donald Trump: Daniel Torok / White House, U.S. federal government work, public domain: https://commons.wikimedia.org/wiki/File:President-Donald-Trump-Official-Presidential-Portrait.png
- Jeffrey Epstein: Federal Bureau of Prisons, U.S. federal government work, public domain: https://commons.wikimedia.org/wiki/File:Federal_Bureau_of_Prisons_Photograph_of_Jeffrey_Epstein.png

Portrait textures are loaded from Wikimedia Commons at runtime, so the browser needs access to those image URLs as well as the game server.


## V5.44 Ultra graphics update (based on V5.43)
- Ultra render scale up to device pixel ratio 2.0 (hardware permitting).
- 4096px directional shadow map with tighter shadow-camera coverage and improved shadow bias.
- Higher-resolution procedural sandstone and wood surface textures.
- Refined warm sunlight, cooler fill lighting, ambient fill and ACES exposure.
- Higher anisotropic texture filtering on Ultra-capable hardware.
- High preset also receives improved shadow resolution.
- Performance and Balanced presets remain lighter.

Ultra is a browser-rendered visual upgrade, not a claim of full Counter-Strike 2 parity. Actual results depend on GPU, browser, screen resolution and thermals. A 4096px shadow map and 2x render scale can be too demanding for phones. Reload after changing presets, especially on mobile.


## V5.55 – Bodycam-inspired stone fortress map
- Reworked the arena into a long vaulted stone passage with segmented arch openings.
- Added connected side chambers, raised galleries, ramp approaches, ceiling ribs, wall lamps, weathered masonry and debris.
- Preserved online room flow, weapons, character selection, grenade and smoke systems.
- Ultra graphics preset retains high-resolution rendering and 4096 shadow maps.

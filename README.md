# ARENA 1v1 — starter project

A beginner-friendly prototype for a browser-based 3D third-person 1v1 shooter.

## What is included
- Three.js 3D arena, simple player characters, third-person follow camera
- Room creation and joining with a 4-character code
- Real-time player position updates with Socket.IO
- Basic health, hit, round-winner and round-reset flow
- PC keyboard/mouse controls and a basic mobile movement joystick/fire button

## Run it on your computer
1. Install Node.js (LTS) from https://nodejs.org/
2. Extract this ZIP.
3. Open a terminal in the extracted `arena_1v1` folder.
4. Run:
   ```bash
   npm install
   npm start
   ```
5. Open http://localhost:3000 in your browser.

## Test with two devices
- For a quick same-Wi-Fi test, find your computer's local IPv4 address and open `http://YOUR-IP:3000` on the second device. Allow Node.js through your computer firewall if prompted.
- For players in different locations, deploy this Node.js app to a host that supports persistent WebSocket connections (for example Render or Railway). Share the deployed HTTPS URL; both players then use the same URL and room code.

## Controls
- PC: WASD move, Shift sprint, mouse click shoot.
- Mobile: left joystick move, FIRE button shoot. Drag on the right side of the screen to adjust camera direction.

## Important prototype limitations
This is a playable starting point, not a production-ready competitive shooter. The server currently accepts a shot against the opponent in the same room and applies damage; it does not yet validate line-of-sight, ammo, cooldowns, anti-cheat, or authoritative physics. The mobile aiming and camera feel need tuning on real devices. The visuals use procedural primitive characters and an arena rather than realistic character assets.

## Next development steps
1. Improve aiming and hit detection (server-authoritative raycasts and obstacles).
2. Add proper 3D character models, animations, gun models, sound and effects.
3. Add match countdown, score-to-win, respawn and rematch.
4. Add mobile camera/aim controls and responsive HUD tuning.
5. Deploy with HTTPS and persistent WebSocket support.

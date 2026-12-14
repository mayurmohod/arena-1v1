# ARENA 1v1 — V3 Graphics Update

A stylized competitive first-person shooter prototype. The visual direction takes broad inspiration from the readable, colorful tactical arenas and fast FPS presentation of Roblox RIVALS, while using original procedural geometry and no RIVALS assets.

## Visual improvements in V3
- Industrial arena with wall panels, support columns, overhead beams and lighting
- More cover variety: cargo crates, barricades, barrels and sandbags
- Textured floor, color grading, shadows, fog and improved lighting
- More detailed first-person assault rifle with optic, rails, magazine, muzzle and arms
- More detailed opponent soldier silhouette with helmet, vest, pouches, backpack, arms and boots

## Gameplay
- First-person camera, mouse aim, WASD movement, sprint and jump
- Room-code multiplayer with Socket.IO
- Server-side hitscan damage: 34 per hit, 100 HP
- Ammo and reload, health bars, hit markers, first-to-five rounds
- Basic mobile joystick, swipe aiming and action buttons

## Run locally
1. Extract this ZIP.
2. Open Command Prompt in this folder.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

For two local players, open a second browser window and join the room code. Keep the server terminal running.

## Notes
This is still a browser prototype, not a finished RIVALS-quality game. Models are procedural low-poly geometry rather than custom rigged art assets. Next major visual step is importing optimized character, weapon and environment models, then adding animations, recoil, hit reactions, particles and sound. Competitive networking still needs authoritative movement, obstacle-aware server hit validation, lag compensation and anti-cheat before public release.


## V3.2 gameplay update
- Player health increased to 200 HP.
- Body shots deal 30 damage.
- Headshots deal 80 damage and are identified separately in damage events.
- Jump is available with Space on PC and the JUMP button on mobile.


## V3.3 smooth mechanics update
- Ground movement now accelerates and decelerates instead of snapping instantly to full speed.
- Sprint has a higher top speed.
- Jump now changes the actual camera eye height, with gravity and landing, rather than being visually cancelled each frame.
- Air control is reduced compared with ground control.
- Rifle recoil now kicks and smoothly settles, with a muzzle flash.
- Weapon bob responds to movement speed.
- Remote opponent positions are interpolated toward their latest network updates to reduce visible snapping.
- Desktop firing is triggered by left mouse button; mobile uses the FIRE button.

This is still a prototype. Movement is client-simulated and transmitted to the server; authoritative movement, lag compensation, obstacle-aware hit validation and robust anti-cheat remain future work. Test on both desktop and mobile because input feel depends on device and frame rate.


V5.1 controls: Press C to toggle crouch on desktop, or use the CROUCH button on mobile. Crouching lowers the camera, slows movement, and reduces rifle recoil. Rifle fire now has an original tactical-FPS-style vertical and slight horizontal recoil pattern; crouching makes it easier to control.

V5.2 map update: expanded arena floor and outer play space, added flank lanes and extra cover, moved spawn points to opposite ends behind sight blockers so opponents are not visible at round start.


V5.4 – Crosshair recoil: rifle fire now visibly pushes the crosshair upward with the existing horizontal spray pattern. The reticle gradually returns to center after firing stops. Crouching reduces the reticle kick. The weapon's recoil pattern also continues to affect shot direction.


V5.5 – Opposite-end spawns: players now spawn at x=-24 and x=+24 on opposite ends of the expanded arena, facing inward toward the center.


V5.6 – New symmetrical three-lane desert arena: rebuilt the playable map around opposite-end spawn zones, a central raised landmark, open mid-lane approaches, mirrored upper/lower flank routes, sandstone gatehouses, side buildings, crates, barrels, lamps and route markings. Both players still spawn at opposite ends facing inward. Existing weapons, abilities, recoil, crouch and mobile controls are retained.


V5.7 – After ability selection, each player chooses one opponent debuff. KNIFE LOCK prevents rifle use (enforced server-side), HEAVY LEGS reduces movement speed by 20%, and AMMO TAX removes 15 reserve bullets. Both players must choose both drafts before the round begins. Movement bounds now match the expanded arena.
\n\nV5.8 – Fullscreen gameplay: attempts browser fullscreen from the user's Create Room or Join gesture, adds an in-game FULLSCREEN / EXIT FULL toggle, and uses a fixed 100dvh viewport with mobile safe-area handling. Browser fullscreen availability depends on browser/device support; iOS browsers may restrict webpage fullscreen.\n

## V5.19 Mobile performance and control customization
- Mobile renderer uses a lower pixel ratio, disables antialiasing and real-time shadows to reduce GPU load.
- Compact FPS-style mobile control layout with left movement joystick and right action cluster.
- Mobile settings gear provides control size adjustment, drag-to-reposition mode, and reset layout. Preferences are saved in the browser.
- Desktop rendering settings remain unchanged.


## V5.20 — Mobile touch and HUD fix
- Added touch activation to the existing OPEN CHEST button and chest prompt; a short tap in the look area also opens a nearby chest.
- Fixed mobile settings gear hit-testing by explicitly enabling pointer events and using touch-safe pointer handling.
- Reworked mobile action controls into a compact icon-only layout with a large fire control, inspired by common mobile FPS layouts.
- Preserved keyboard E for desktop chest opening and the existing desktop controls.

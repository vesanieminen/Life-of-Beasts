# Life of Beasts
Tumble Bay is the working title of the one-to-four-player Practice Pier experiment.

Open TumbleBay.html in a desktop browser with WebGL 2. Press H for controls. See [Motion direction](Motion.md) for current physics decisions and [Field notes](FieldNotes.md) for historical observations. Start with [Handoff](HANDOFF.md) and [Roadmap](ROADMAP.md) for current status and priorities.

From playground, run npm ci, npm test and npm run build with Node 22 or later. Set CHROMIUM to the browser executable if needed. The build generates the standalone file in the project root. For static hosting, copy that file to dist/index.html. Runtime assets are procedural or bundled with notices. Reference recordings are excluded.

Press Jump again in the air (Space, Enter, gamepad A or touch Jump) to tuck and somersault. Steer on the second press for a burst in that direction. Time it near the apex for extra height. Land to recharge.

The full hoop rim, posts and feet block characters. Aim through the opening. Fast crate throws can knock players down and break their grips.

## Touch and controllers
On a phone, drag the stick and push to its rim to sprint. Swipe the scene to rotate the camera. Tap either grip to toggle holding, tap Lift to raise cargo, then Throw. Tap Jump near a gripped ledge to pull up. Hold Fall for ragdoll. Landscape gives the widest view.

On a standard gamepad, press a button to activate. Move with the left stick, press it for sprint and look with the right. Use triggers to grab, Y to lift, X to throw, A to jump, B to shove, D-pad down to fall, Start to pause and hold View to leave.

## Local split-screen

Play on one device with up to four people. Each player gets a camera and a color. All players share the pier, props and hoop score. For gamepads only, press Start on each standard controller. To mix keyboard and pads, move with WASD first and then press Start on each pad. Pressing Start on an assigned pad pauses or resumes the session. Hold View / Select for one second to leave. Disconnecting releases held objects. When the last player leaves the game returns to solo keyboard control.

Press 2 or click + P2 for an additional keyboard player. Press 2 again to leave. Use arrows to move, right Shift to sprint, Enter to jump, J and L to grip, I to lift, K to throw and M to fall. R resets the whole pier. Touch controls serve one player. Browser gamepad support and the number of controllers available depend on the device. Run npm test in playground for locomotion and simulated multiplayer checks.

## Friendly sparring

Face someone on the pier. A punch staggers, a quick second punch can topple them, a kick knocks them down and a shove creates space. Every attack has a short windup and recovery. There is no damage meter. In matches, falling into the water eliminates you for that round.

| Action | Main keyboard | Arrow player | Standard pad |
|---|---|---|---|
| Move / sprint | WASD / left Shift | Arrows / right Shift | Left stick / L3 |
| Left / right punch | Z / X | U / O | LB / RB |
| Kick / shove | C / V | P / Y | X / B |
| Grip left / right | Q / E | J / L | LT / RT |
| Lift / throw | F / T | I / K | Y / X |
| Jump / escape | Space | Enter | A |
| Fall | G | M | D-pad down |

Hold either grip near a player. Keep holding while lifting or moving. Release to drop or tap throw. Two carriers can grab the same player and must both lift to raise them. A held player can tap Jump three times to break free. On touch use Jab, Kick and Push with the existing grip toggles. The bumpers now punch, so use View / Select to leave.

## Sound

Click or tap the game or press a keyboard key to unlock audio if your browser blocks automatic playback. The speaker button mutes the mix. Open Help or Pause for separate effects and harbor levels. Preferences persist when browser storage is available. The standalone HTML includes all audio.

## Local matches

Select **Matches** to start a last-player-standing competition on one device. Connect the controllers first and press Start on each. Starting solo adds an arrow-key opponent for a second person. Pick first to 1, 3, 5, 7 or 10 points and 45, 90, 180 seconds or unlimited time. The sole survivor wins a point. Simultaneous elimination and timeout score zero. Eliminated players spectate. Changing the roster restarts the round and departing players lose their points. R resets the match. After a win Start also rematches. Select Matches → Free play for the pier.

- **Beacon Spin** — Jump the striped sweeper as its rotation speeds up.
- **Reef Crossing** — Fight across raised islands, lanes and open water.
- **Breakaway Bay** — Flashing tiles sink in sequence, leaving one safe central tile.
- **Lantern Heights · XL** — Cross narrow ridge bridges or ride lifts between temple rooftops.
- **Tidal Works · XL** — Dodge four rotating sweepers and use shuttles along the perimeter.
- **Cloud Citadel · XL** — Ride the central lift or climb the outer courts.

XL arenas have three throwable crates. Each minimap rotates with its camera. The white outline marks your player.

Choose a single arena or Rotate all. The points competition is local only.

## Overhead carry and spin release

Hold Y, F or I near another character to grab and raise them directly. On a controller you can also hold either trigger, tap Y to toggle lifting, then steer the swing with the right stick. Release the last trigger during a fast spin to sling the opponent sideways. A slow release drops them. X kicks when empty-handed and throws when carrying. B shoves.

On keyboard hold Shift and A or D to spin in place, or drag the mouse. The arrow player uses comma and period. Click left or right to punch. Touch players can toggle Lift and swipe to spin. For a cooperative lift both partners must raise the opponent.

The scoreboard shows each player's round wins and the match target. Practice Pier counts shared hoops.

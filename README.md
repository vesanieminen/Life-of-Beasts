# Life of Beasts
Tumble Bay is the working title of the one-to-four-player Practice Pier experiment.

Open TumbleBay.html in a desktop browser with WebGL 2. Press H for controls. See [Motion direction](Motion.md) for current physics decisions and [Field notes](FieldNotes.md) for reference observations, controls and roadmap.

From playground, run npm ci, npm test and npm run build with Node 22 or later. Set CHROMIUM to the browser executable if needed. The build generates the standalone file in the project root. For static hosting, copy that file to dist/index.html. Runtime assets are procedural or bundled with notices. Reference recordings are excluded.

## Touch and controllers
On a phone, drag the stick and push to its rim to sprint. Swipe the scene to rotate the camera. Tap either grip to toggle holding, tap Lift to raise cargo, then Throw. Tap Jump near a gripped ledge to pull up. Hold Fall for ragdoll. Landscape gives the widest view.

On a standard gamepad, press a button to activate. Move with the left stick, press it for sprint and look with the right. Use triggers to grab, Y to lift, X to throw, A to jump, B to fall, Start to pause and hold View to leave.

## Local split-screen

Play on one device with up to four people. Each player gets a camera and a color. All players share the pier, props and hoop score. For gamepads only, press Start on each standard controller. To mix keyboard and pads, move with WASD first and then press Start on each pad. Pressing Start on an assigned pad pauses or resumes the session. Hold View / Select or both bumpers for one second to leave. Disconnecting releases held objects. When the last player leaves the game returns to solo keyboard control.

Press 2 or click + P2 for an additional keyboard player. Press 2 again to leave. Use arrows to move, right Shift to sprint, Enter to jump, J and L to grip, I to lift, K to throw and M to fall. R resets the whole pier. Touch controls serve one player. Browser gamepad support and the number of controllers available depend on the device. Run npm test in playground for locomotion and simulated multiplayer checks.

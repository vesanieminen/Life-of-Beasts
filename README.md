# Life of Beasts
Tumble Bay is the working title of the single-player Practice Pier experiment.

Open TumbleBay.html in a desktop browser with WebGL 2. Press H for controls. See [Motion direction](Motion.md) for current physics decisions and [Field notes](FieldNotes.md) for reference observations, controls and roadmap.

From playground, run npm ci, npm test and npm run build with Node 22 or later. Set CHROMIUM to the browser executable if needed. The build generates the standalone file in the project root. For static hosting, copy that file to dist/index.html. Runtime assets are procedural or bundled with notices. Reference recordings are excluded.

## Touch and controllers
On a phone, drag the stick and push to its rim to sprint. Swipe the scene to rotate the camera. Tap either grip to toggle holding, tap Lift to raise cargo, then Throw. Tap Jump near a gripped ledge to pull up. Hold Fall for ragdoll. Landscape gives the widest view.

On a standard gamepad, press a button to activate. Move with the left stick, press it for sprint and look with the right. Use triggers to grab, Y to lift, X to throw, A to jump, B to fall, Start to pause and View to reset.

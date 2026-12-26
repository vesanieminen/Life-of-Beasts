# Life of Beasts development handoff

Read [Progress](PROGRESS.md) for recent decisions and pending verification. Follow [AGENTS.md](AGENTS.md) to sync each session's changes to GitHub and verify the remote commit.

[Repository](https://github.com/vesanieminen/Life-of-Beasts) · [Public build](https://tumble-bay-practice-pier.vesa-nieminen.chatgpt.site) · [Controls](README.md) · [Backlog](ROADMAP.md)

The repository on main is the source of truth. Tumble Bay is the prototype title. Keep this an original open-world sandbox for families. The supplied concepts show a golden smiling toy with brown hair, a red knit beanie, orange jacket over cream, olive trousers and red sneakers. Preserve that silhouette and warm expression as the short limbs gain believable weight. Reference videos and concept images are outside Git. Ask the owner for the originals when needed. FieldNotes.md and Motion.md capture observations and intent.

## Start from a clean checkout

Use Node 22+, npm and Chromium with WebGL 2. Run from the repository root on Linux. For another Chromium location set CHROMIUM to the full executable path.

```sh
cd playground
npm ci
npm run build
npm test
node devices.cjs
node audio-test.cjs
cd ..
python3 -m http.server 3000
```

Open http://localhost:3000/TumbleBay.html or open the HTML directly. No application server or external runtime assets are required. The tests use Playwright with software WebGL. devices.cjs and local.cjs write screenshot PNGs in the repository root. Do not commit generated screenshots. Edit source, rebuild and commit TumbleBay.html with it. Never hand-edit the bundle.

### Reproduce P04b

From `playground`, run `node local.cjs --probe-combat`. This diagnostic prints observations separately from the pass/fail checks in `npm test`. The first table shows who took a hit when two players punched on the same tick, then repeats with the player order reversed. The second compares the same five moves on open decking and across the right hoop post. The goal is identical outcomes in both orders, with each move connecting in the open and stopping at the post. Promote these cases to regression tests when fixing P04b.

## How it fits together

| Source in playground | Responsibility |
|---|---|
| shell.html, build.cjs | Controls, responsive overlay, esbuild bundle, Nunito and license notices |
| game.js | Three.js pier and actor meshes, Cannon world, player pool, controls, fixed tick, scoring, camera viewports |
| input.js | Touch pointers, stick and button state, browser gamepad enumeration |
| gait.js | Distance-driven foot cycle, knee and elbow placement, torso sway, strike poses, grip targets |
| combat.js | Attack timings, reach cone, recoil, grip ownership, lifting and escape |
| doll.js | Articulated limp bodies, joint limits, mesh synchronization, transitions |
| checks.cjs | Deterministic motion, grab, lift, hoop, fall, recovery, mantle and stance checks |
| local.cjs | Simulated controller join and leave, grip cleanup, shared keyboard, sparring, lift, escape, team handoff |
| devices.cjs | Built HTML in emulated touch portrait and landscape, injected gamepad and keyboard |

One 90 Hz world serves all cameras. Poll devices once per frame. Each tick prepares all players, resolves strikes and carries, steps physics once, then handles contacts and scoring. Render the actors once and draw each viewport with a shared shadow pass. Keep gameplay state out of render callbacks. Player slots determine collision masks and color. Gamepad indices can be sparse and change on reconnect. On removal release both sides of any grip, remove constraints before bodies, and preserve the other actors and score.

Normal control drives an upright core with hand and foot proxies. During limp simulation the proxy colliders are disabled and fourteen extra bodies follow the physical torso. Recovery blends the core back over 440 ms. A carrier uses a capped velocity target. Two carriers share a target averaged from their positions and facing. The cargo velocity target drives props without hand joints. The wrists follow the prop visually. Each holder disables only their collision bit until their last grip drops. Attacks test a forward cone during a short active window and affect one nearby player. Actual mesh contact, individual finger grips and a full muscle simulation remain future work.

## Release checklist

1. Pull main, review local changes, run the commands above. Check the [manual gates](ROADMAP.md) with physical devices where available.
2. Review git diff and git status. Commit sources, notices, docs, tests and regenerated HTML. Push main and verify the remote SHA.
3. Sites has its own source repository. A GitHub push alone does not publish. Update the existing Tumble Bay Site project `appgprj_6b2fc99b312481918955cddbfb53f2b3` through the Sites integration. Fetch current source and access mode, preserve its hosting manifest and audience. Mirror source and docs, copy the exact TumbleBay.html to dist/index.html and publish that commit. Keep credentials outside Git. Check deployment status and the live link.
4. For rollback, revert the game change in Git, rebuild and publish the verified previous build. Keep GitHub and Sites aligned.

## Known limits
Local multiplayer only. No account, game saves, netcode, vehicles, full wardrobe or jobs. Touch controls serve one person. Physical controllers and phones need device validation. The pier uses flat surfaces and scripted mantling. Scenery is mostly decorative. Close quarters may cause clipping, grab jitter or recovery pops. The rig inherits animated limb directions, with capped rotation and simplified get-up poses. No real-device frame budget has been established.

## Audio pipeline

The Sound-generated one-shots and crossfaded harbor bed are in playground/sounds. The build inlines these MP3s as AUDIO_BANK. Web Audio decodes on interaction and uses one compressor, separate gain buses, per-event cooldowns and screen-relative stereo positioning. Short synthetic transients cover grip, ball and hoop feedback. Steps follow gait phase. Actual contact velocity drives prop sounds. Keep clips short and trimmed at the transient. Rebuild before running audio-test.cjs. Audio node creation and decode checks cannot assess loudness on physical speakers.

## Match architecture
arenas.js builds reusable geometry and physics bodies for six competition maps. game.js switches active bodies, owns round state, and uses the existing player pool to spectate and restore eliminated players. The XL maps reuse the three pier crates. Keep the hoop and balls on the pier. local.cjs covers rotation, timeout, draw, scoring, rematch, free play restoration, higher jumps, turning with cargo and model transforms. Additional manual checks should include multi-controller changes during match transitions and high-speed contacts with moving geometry.

## Control and feedback update
input.js uses radial dead zones. game.js tracks jump buffering, two-grip lift and carrier yaw at 90 Hz. combat.js buffers strikes and calculates the tangential release velocity from filtered yaw rate and the actual separation vector. doll.js launches the entire assembly. Fast throws are capped. effects.js shares pooled ring meshes and instanced particles across split-screen views. Keep the water-entry camera delay independent of elimination scoring. local.cjs tests clockwise and reverse spin releases, controller face buttons, two-grip lift, overhead height, the scoreboard and splash particles.

## Collision and aerial movement
impact.js advances the world once per fixed tick. It captures free object velocities before solving and uses confirmed contacts, mass and approach speed to select knockback or ragdoll. The hoop uses overlapping spheres around the entire circumference plus separate post and base bodies. local.cjs tests eight contact angles, a post, a normal grab and throw, an aerial redirect, third jump rejection, recharge and XL starts.

game.js rotates the visual rig around the torso while gait.js tucks the limbs. The locomotion collider stays upright during the somersault. Test low ceilings and edge landings manually. XL minimaps use live tile transforms and omit hazards.

combat.js selects one player or loose prop per strike. game.js emote updates the head meshes. Ground contact requires collision group 1 for terrain or cargo. Keep actor groups separate when adding bodies.

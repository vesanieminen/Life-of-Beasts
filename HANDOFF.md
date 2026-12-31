# Wobble Bois development handoff

Read [Progress](PROGRESS.md) for recent decisions and pending verification. Follow [AGENTS.md](AGENTS.md) to sync each session's changes to GitHub and verify the remote commit.

[Repository](https://github.com/vesanieminen/Life-of-Beasts) · [GitHub Pages](https://vesanieminen.github.io/Life-of-Beasts/) · [Sites build](https://tumble-bay-practice-pier.vesa-nieminen.chatgpt.site) · [Controls](README.md) · [Backlog](ROADMAP.md) · [City plan](CITY_PLAN.md)

The repository on main is the source of truth. Wobble Bois is the title. Keep the existing repository URL, TumbleBay.html route and browser storage keys so older links and saves continue to work. Tumble Bay is the first playable harbor neighborhood. Multiplayer is local only for now. Keep this an original open-world sandbox for families. The default look is a plain stylized toy with two black dots and one expressive mouth stroke. The gold toy in the original concepts wears a red knit beanie, orange hoodie, olive trousers and red sneakers. Keep that look available as Classic. Reference videos and concept images are outside Git. Ask the owner for the originals when needed. FieldNotes.md and Motion.md capture observations and intent.

## Start from a clean checkout

Use Node 22+, npm and Chromium with WebGL 2. Run from the repository root on Linux. For another Chromium location set CHROMIUM to the full executable path.

```sh
cd playground
npm ci
npm run build
npm test
node menu-test.cjs
node wardrobe-test.cjs
node dash-test.cjs
node bowling-test.cjs
node tug-challenges-test.cjs
node cpu-test.cjs
node world-test.cjs
node coast-test.cjs
node highlands-test.cjs
node city-rail-test.cjs
node flight-test.cjs
node first-person-test.cjs
node fps-input-test.cjs
node terrain-test.cjs
node country-map-test.cjs
node city-travel-test.cjs
node city-buildings-test.cjs
node households-test.cjs
node playgrounds-test.cjs
node street-life-test.cjs
node maritime-test.cjs
node outdoor-vehicle-test.cjs
node downtown-test.cjs
node port-test.cjs
node construction-test.cjs
node power-test.cjs
node trunk-test.cjs
node sundries-test.cjs
node neighbors-test.cjs
node rescue-test.cjs
node transit-test.cjs
node venues-test.cjs
node shifts-save-test.cjs
node shifts-test.cjs
node derailment-test.cjs
node islands-test.cjs
node east-test.cjs
node wrestling-test.cjs
node local-games-test.cjs
node basketball-test.cjs
node cup-test.cjs
node chase-games-test.cjs
node chaos-games-test.cjs
node stunt-games-test.cjs
node district-render-test.cjs
node district-models-test.cjs
node arena-render-test.cjs
node views-test.cjs
node physics-grid-test.cjs
node camera-test.cjs
node movement-test.cjs
node driving-test.cjs
node driving-input-test.cjs
node work-vehicle-test.cjs
node career-test.cjs
node battle-options-test.cjs
node battle-presets-test.cjs
node battle-throw-test.cjs
node cloud-test.cjs
node arena-scale-test.cjs
node shop-test.cjs
node vehicle-test.cjs
node repair-test.cjs
node trophies-test.cjs
node keys-test.cjs
node saves-test.cjs
node devices.cjs
node audio-test.cjs
# Integration checks for the six new milestones
for test in routines traffic crews dispatch gear cable vehicle-damage structures bank truck law heists apartment ledger reload professions vehicle-upgrades island-games motor-games monster-games tug-dodge pad-menu gait interiors lighting
do
  node "${test}-test.cjs" || exit 1
done
cd ..
python3 -m http.server 3000
```

Open http://localhost:3000/TumbleBay.html or open the HTML directly. No application server or external runtime assets are required. The tests use Playwright with software WebGL. devices.cjs and local.cjs write screenshot PNGs in the repository root. Do not commit generated screenshots. Edit source, rebuild and commit TumbleBay.html with it. Never hand-edit the bundle.

### Test P04b and the neighborhood

From `playground`, run `node local.cjs --probe-combat` for the two tables. Both players take a hit in either update order. All five actions connect on open decking and stop at the hoop post. The probe also asserts early interruption and checks hitting and grabbing cargo through a thin wall. These checks run in `npm test` along with the first delivery, a star, parcel recovery, carrier departure, ferry passengers and cargo, trampoline, water respawn and repeated map changes.

### Local world and menus

`setMap(-1)` lazily creates the neighborhood and mounts its bodies. ID 0 is the pier. IDs 1–18 are regular arenas. Local games register dedicated courts separately and keep the regular arena rotations unchanged. Use `activeProps` for the current physics scene. The world owns a dedicated parcel, three balls, eight standard crates and two heavy loads. A pickup arms delivery. At level one a slow, released parcel within two units of the destination earns 25 coins for each player. Each destination becomes the next pickup. Start on the promenade with a delivery to Rescue, then shuffle the nine stops. Every second delivery offers a 10-coin bonus for the first 20 seconds from pickup. Dropping, recalling or losing the parcel keeps the clock running. A new session resets the route, star flags and ferry clock. The ferry moves by kinematic velocity before the solver. Floor contact adds the deck speed to locomotion and subtracts it from gait travel.

The title has a separate scene and a copy of the initial player rig. During menus, poll devices for navigation but skip simulation. Open the map and job board with Tab, D-pad up or a click on the objective. Confirm all players can switch between the neighborhood and pier and that the map never obscures touch buttons.

### Driving, repairs and time of day

The shared Open World interaction uses F, N, D-pad down or a button on the appropriate viewport. Check for an open shop, a kart, a repair and finally an inaccessible shop. Consume D-pad down through release to avoid a fall after completing an interaction. Read the current player again when acting. A repair spends one unit of team scrap after checking line of sight, intact supports and occupancy. Reuse the same piece, bodies and instance slots. Never charge for blocked or duplicate requests.

Four single-seat karts use dynamic Cannon boxes. While seated, the chassis owns contacts and the player follows the seat with collision filters saved. Restore filters on exit, respawn, disconnect, ejection and map changes. The duck passenger selects one driver at a time. Stop below 2.5 m/s within two metres of a marked stop to board or finish. The fare pays 20 coins plus any rank bonus to that driver. Releasing the seat cancels the trip. The six stops check nearby road panels and relocate when damaged.

Harbor time advances with simulation. The default 480-second cycle and showers pause with menus. Lighting and weather are independent settings. Update the sky once per frame and center stars for each viewport. Keep windows and lamps in their own instanced batches so broken sections also lose their light. Outside the harbor, restore the standard sun, sky and fog.

The harbor broadphase indexes static scenery by its bounding sphere in four-metre cells. Destroyed bodies remain indexed and are skipped while detached. The ferry, karts, players, temporary objects and other movable bodies stay outside the index. Query static neighbors per moving body, suppress duplicate visits across overlapping cells and sort the resulting collision pairs into Cannon's world order. The candidates helper is for profiling the size of the combined neighborhood only. Use `node local.cjs --profile` to compare six scenes against the full scan, including pair order and time. This measures collision pair selection only.

### Toy faces and wardrobe

Open Wardrobe from the title shirt or the pause menu. Only joined humans have a panel. Each editor owns its player, cursor and rotation. Route gamepad events by controller assignment and keyboard events by remapped seat controls. Keep the shop locked to its shopper. The player pool, title copy and rotatable previews share geometries. One render target supplies the separate preview canvases. Use `catalog.js` skin colors for both the rig and player indicators. Run `node wardrobe-test.cjs` for concurrent input, persistence and reconnects. Run `node shop-test.cjs` for purchases. Attach costume groups to the existing head, chest, wrist and foot transforms. Preserve gameplay shapes, physics mass and the visibility that gait and ragdoll code control. Keep the two eyes black and round. The mouth alone expresses the five moods. P1 models the selected look on the title screen.

### Bay Threads and saved wallets

The destructible store faces the promenade at (9, 8.6), between the central street and Surf Club. Walk onto the purple mat at (9, 12.5) or inside. F, the arrow player's N, D-pad down and the viewport Shop button pick that player as the buyer. Check height, range, the counter and the entrance tile before opening. Pause the shared simulation until leaving. A disconnected buyer closes the shop. Other controllers cannot change the purchase. Rebuilding restores the shop.

The seven original presets stay free. Each paid costume comprises five individually priced pieces. Starbound and Dragon have separate milestone unlocks. Keep the category order in `costumes.js` stable and append new items or migrate the saved data. Register future paid sets and per-piece prices in `progress.js`. The catalog, wardrobe, shuffle and checkout share one ownership check. Browsing changes only the preview. Buying equips the selected items and charges for just the missing pieces.

Each slot has one versioned localStorage record, `bay-player-v1-1` through `bay-player-v1-4`. Money, owned item IDs, the equipped look, star and job IDs, job totals, match wins, kart entries and repairs are written together. Read the slot from `bay-wardrobe-v1` if no newer look exists. Filter invalid IDs, balances and unowned choices on load. A failed write keeps the session playable, flags it as unsaved and preserves the last complete record. Saves belong to this browser and origin. There are no accounts.

The medal screen derives achievements from each profile. Keep the 15 star IDs stable in bay.js. An area's current star flags are independent of each player's permanent collection. Export one slot through Settings → Player saves. The version 4 file accepts versions 1–3 and uses the `tumble-bay-player` format with a 16 KB limit. Validate completely before preview, require Replace for the selected slot, then write before changing the live profile. A failed import must preserve the previous profile. Keyboard bindings use `bay-keys-v1` and stay on this browser.

Award the full shared job payout once to every slot present at completion. Taxi fares are individual. Featured jobs, recycling and deliveries call the same award function including bonuses. The counters used to check session totals reset with the area. Keep wallet changes out of reset, HUD and rendering paths. Run `node shop-test.cjs` to exercise a stable browser origin, all four wallets, old and malformed data, purchases, touch, controller ownership, job pay, destruction, reload and failed storage writes.

Run `node local.cjs --looks` for face geometry, default and selected clothing, slot reuse, mode changes, falls and unchanged physics. This is included in `npm test`. The built menu and device checks cover mixing, saving, reloading, reset, keyboard, controller and small touch screens.

### Free play destruction and jobs

Use `node local.cjs --demolition` from `playground` to check kicks, a rocket and blast cover, entry through a cottage door, roof collapse, safe respawns, ferry loss, parcel recovery, hoop and weapon supports, shared recycling and full teardown followed by repair. The check runs in `npm test`. All 143 pier pieces and 10,026 active harbor pieces currently break. The test verifies ownership on every solid and counts bodies after a rebuild so future additions can change those totals.

Each area keeps its own `breakables` registry. Add floor panels with `site.floor`, attach fixtures with `site.support` and register loose props with `site.cargo`. Tumble Bay ground tiles have a maximum side of 2 metres. Building sections have a maximum side of 2.4 metres. Each upper wall panel can rest on the row below and its immediate neighbors. Each roof section lists the building walls in `supports` so the final wall brings down the remaining roof. Pieces such as a chimney use the roof section under their center. The simulation uses Cannon’s sparse contact matrices to avoid clearing millions of possible static pairs per tick. In the bay each static instance belongs to a piece. Its visibility setter swaps the instance matrix for a zero scale on damage and restores the original on repair. Keep painted surfaces split at panel boundaries. Keep the five geometry batches shared across the neighborhood. Build details while their parent is the active owner. The shop displays share their front walls, but sofas have their own destructible bodies. The camera checks higher angles if there is less than 4.3 meters behind the player. `SceneryBroadphase` omits static pairs and preserves Cannon's iteration order for pairs involving moving bodies.

`wreck.flush` removes bodies and visuals after physics. Clear each queued entry as it is processed so a later support collapse can requeue the same part in one tick. Keep a working copy of the active cargo array because destruction splices it. Loose items return after six seconds. Use `site.safe` for fallback positions. Pass the arriving body as the third argument for player and cargo respawns. Keep each clear of other players and cargo, use spare corners and restore additional panels only as needed. Omit the body for rings and scrap. They wait for intact ground after damage settles.

Recycling is optional. Destruction in the bay can drop green nuts from a pool of 16. The team can hold three and earns 30 coins when any player enters the lime ring with a full stock. The first is at the Garage. Then shuffle the Garage, Market, Surf Club and West Dock. A held parcel takes precedence for directions, followed by full scrap and the featured job. Choosing another job or resuming one explicitly while full restores the pink objective. The Garage machine breaks like other props and the objective ring stays available. Pause → Rebuild area calls `rebuild(true)`, clears loose scrap and weapons, respawns players, restores scenery and returns the parcel to the current pickup. Keep stars, completed deliveries, collected scrap, recycling rewards and hoops. A mode change or full reset starts a new session.

### Rotating jobs

`harbor-jobs.js` starts with a shuffled set of five jobs. Each job draws from a separate shuffle of four layouts. Avoid the last draw on a refill. The world owns one active job across all seats. Job props are non-solid objective markers like the delivery ring. Reuse models on every switch. Each gate, duckling, fire, hoop and set of pins resolves on the fixed tick, before drawing any viewport. Use `site.safe` after floor loss and hide markers if no land is left. Pause jobs freezes this loop alone. Rebuild keeps paid work and completed steps but clears water charges and returns unescorted ducks to their route. Skip discards the current job without payment.

Run `node local.cjs --jobs` from `playground` for the 20 layouts, shared rescue and firefighting, solo jumps, timed relays, moving and stationary balls, pause, skip, ground loss, rebuilding, delivery destinations and bonuses, and rotating recycling. This runs in `npm test`. The built menu test also uses a simulated gamepad to change jobs.

### Tumble Bay contracts, homes and traffic

Open the map from the HUD, Tab or D-pad up. Contracts are a separate selectable activity. Accepting one freezes the featured job. Completion, abandonment and a rebuild release all grips and cargo and restore the previous featured-job state. During normal play, one of three temporary incidents appears after 45–75 seconds. It keeps its location if accepted and expires after 55 seconds. A call alone never stops a featured job. `world-test.cjs` covers the board, on-foot work, incident lifecycle, city, doors, bus grips and traversal. `work-vehicle-test.cjs` covers the scooter, forklift, crane and fire engine. Browser tests stage some long trips and run the fixed simulation through the actual interactions.

The fleet has 37 public vehicles and two marked private coupes sharing one physics world. Keep pilot and passenger inputs separate. Cargo uses `loadedBy` and retains its body identity during loading, unloading, destruction, reset and disconnect. Fixed-wing aircraft accelerate before rotation, then accept pitch, bank and throttle input. Helicopters use hover assist. RT alone launches a helicopter, as do E, L on the arrow keyboard and touch +. Fly remains available. Interact now exits at any altitude or speed. The Dash binding handles assisted landing during air jobs and a direct exit from boats beside ships. Jump leaves a bus or train between stops. Check these transitions with `node flight-test.cjs`, `node maritime-test.cjs`, `node transit-test.cjs` and `node vehicle-test.cjs`. Service rings repair a stopped vehicle. Licenses allow recall while keeping public spawns available. Traffic, sliding doors and the ferry use kinematic bodies. Door trim and the camera blocker must follow the collider. The ground lookup indexes static tiles in placement order so broken ground at a seam resolves consistently.

The [city plan](CITY_PLAN.md) tracks eight harbor parking locations. Keep the red taxi by the parcel. The other karts start at Funfair, Gem Ridge and Downtown. The six central vehicles and two on the docks are part of the unchanged 39-vehicle fleet. Harbor travel updates public vehicle distances on opening.

Each countryside stop has a two-seater on the road shoulder within 13 m. `vehicle-models.js` tags the regional vehicles by biome and the eight eastern job vehicles with `east`. Keep eastern assignments independent of coordinates. Park and recover vehicles at local ground height. Travel shows the nearest stopped public vehicle within 16 m when the menu opens. Run `node outdoor-vehicle-test.cjs`, `node country-map-test.cjs` and `node east-test.cjs` for boarding, driving, recovery, travel and job coverage.

Profiles extend the existing four keys with `career` and `details` data. Version 3 adds appearance, a slot name, paint, pearls and house upgrades. Version 4 adds businesses and vehicle upgrades. Versions 1 and 2 receive defaults during import. Earlier saves preserve total completions and assign each previously seen job one run because per-job counts are unavailable. Keep stable catalog IDs for 22 job types, eight homes, 40 furnishing slots, 24 home upgrades, four businesses, 13 vehicle unlocks and milestone wearables. Shared jobs use the lowest participating rank for difficulty. Each player earns a five-coin bonus per level above one. The initial harbor has 10,026 active pieces and 64 optional fixtures. Inactive furniture must stay hidden, undamaged and outside the physics world until purchased. `career-test.cjs` covers purchase, recovery, recall, migration and rewards.

### Island simulation and dedicated games

Run `node islands-test.cjs` for travel, sleeping freight, conveyor, shutter, lift, rides, ladder, zip line, swing, swimming, fire and two-player cargo. `node east-test.cjs` stages long trips, then uses the actual prompts, vehicle tools, payout and cancellation paths. Check the original contracts separately. A stopped car or load may sleep on static ground. Keep the support identity and wake on removal, relocation or interaction. Test full teardown with `node local.cjs --demolition`. Compare broadphase order with `node local.cjs --profile`.

Fixed steps advance attractions before physics and align riders after physics. Clear seat masks on jump, breakage, departure, restart and map changes. Reapply the water pass only for submerged cameras, then restore surface, sky and fog. Scenery batches must preserve per-piece damage state across shadow updates and both halves of a split view. Run `node district-render-test.cjs` after changing materials, visibility, camera passes or batching.

Run `node cpu-test.cjs` for destroyed decks, crushed targets, spectators and a reachable island. Revalidate pursuit between planning ticks so a disappearing tile can cancel a jump on any difficulty. Run `node battle-options-test.cjs` for ordinary combat and arena coverage.

Use `node wrestling-test.cjs` for limb targeting, hip toss, body slam, tackle and secondary knockdown. `node local-games-test.cjs` covers the original eight competitions and the local game picker, results, previews, bots and teardown. Survival can have four humans plus four enemies. AI actors have separate collision bits and never own a camera or collect a saved reward. Keep ordinary arena scoring and modifiers isolated from local game rules.

In Breakwater Gap, `tug-dodge.js` owns the match, beat, team lead and restart. Keep `tugChallenge` in the local choice so rematches and cups use the selected rules. Mixed opens with two green beats and uses a shuffled deck for the other five. Only Spin both sticks consumes right-stick camera input. `node tug-dodge-test.cjs` covers the original beat and Dodgeball. `node tug-challenges-test.cjs` covers the new inputs, mixed rotation, CPU, split prompts and cleanup.

Use `node dash-test.cjs` for direct keyboard, pad and touch actions, wall stops, cooldowns and transitions into bowling and Open World. `node bowling-test.cjs` checks launch speed, pin rotation before the score, an untouched neighboring lane, gutters and rack reset. Run `node monster-games-test.cjs` for giant arms on successive renders off center and while punching. Keep the player root unscaled while solving arm positions. Apply the giant transform once after posing.

On Sunset Court, press Shoot to start timing and release to throw. `basketball.js` uses distance at release to set the timing window and launch speed. `team-games.js` scores the descending rim crossing and leaves missed balls in play. Use the game clock for both human and CPU timing. Keep charge hidden and display feedback only after release. Keep the press event and held state separate so a tap can miss and football can still kick immediately. Run `node basketball-test.cjs` for both keyboards, a simulated pad, CPU play, interruptions, rebounds and baseline shots.

## How it fits together

| Source in playground | Responsibility |
|---|---|
| shell.html, build.cjs | Controls, responsive overlay, esbuild bundle, Nunito and license notices |
| game.js | Three.js pier and actor meshes, Cannon world, player pool, controls, fixed tick, scoring, camera viewports |
| bay.js | Neighborhood, collision bodies, minimap and map, star hunt, deliveries and ferry |
| travel.js, contract-board.js | Safe party and individual travel, two-page job board |
| west.js, fair.js, freight.js, haul.js | Seat lifecycle, fair rides, sorting shed, climbing and cooperative loads |
| east.js, east-props.js, east-jobs.js | Flight line, construction, farmland, animals and seven east contracts |
| vehicle-work.js, vehicle-paint.js | Work vehicles, equipment, towing and custom paint |
| lagoon.js, incidents.js | Swimming, underwater view, fuel and fire incidents, resident alarm |
| district-render.js, rest.js | Per-view batching, distance-based detail and static support tracking |
| courts.js, local-picker.js, local-games.js | Dedicated arenas, local game selection, roster and scoring |
| tug-dodge.js, tug-challenges.js, tug-display.js | Team pulls, challenge scoring and per-viewport controls |
| bowling.js, kart.js, team-games.js, challenges.js | Lane physics, track, sports, capture, hiding, survival and demolition |
| breakables.js | Free play scenery, support relationships, spawn recovery, timed cargo return and physics broadphase |
| architecture.js, panels.js | Modular cottage and shop details, collision sections and clipping at damage boundaries |
| harbor-jobs.js | Five activity types, route and reward logic, reusable models and job markers |
| daylight.js | Harbor sky, lighting, moon, stars and precipitation |
| city.js | Pedestrian routes, traffic loop, signals and doors |
| contracts.js, contract-board.js, worksites.js | Seven selectable jobs, incident rotation, sofa grips and crane |
| vehicles.js, vehicle-models.js, vehicle-tools.js, taxi.js | Fleet, seats, damage, service stops, tools and fares |
| career.js, catalog.js, housing.js | My Bay, licenses, furniture, addresses and reward milestones |
| battle-kit.js, cpu.js | Match options, team indicators, hazards and opponent decisions |
| mobility.js | Vaults, rolls, slides, climbing, wall and ceiling grips, impact response |
| browser-scenarios.cjs | Shared browser runner for fleet, contract and city checks |
| repairs.js, repair-test.cjs | Section preview, support checks, occupancy and individual repairs |
| trophies.js, trophies-test.cjs | Per-player collection, medals and lifetime totals |
| keys.js, keys-test.cjs | Keyboard bindings, conflicts, saved layouts and control hints |
| saves.js, saves-test.cjs | Export, file preview, import and cross-slot isolation |
| recycling.js | Shared scrap pickups, Garage turn-in zone, recycling rewards and map markers |
| menu.js, title.js | Title scene, navigation, roster, settings, pause and controls |
| costumes.js, wardrobe.js | Toy face, preset looks, saved slot choices, fitted meshes and wardrobe controls |
| progress.js, shop-test.cjs | Shop prices, slot balances and ownership, storage and store checks |
| preview.js | Shared offscreen rendering for the arena and character previews |
| menu-test.cjs | Built HTML roster, map, settings and wardrobe persistence, mode changes and pad navigation |
| input.js | Touch pointers, stick and button state, browser gamepad enumeration |
| gait.js | Distance-driven foot cycle, knee and elbow placement, torso sway, strike poses, grip targets |
| combat.js | Attack timings, reach cone, recoil, grip ownership, lifting, spin power and escape |
| weapons.js | Eight toy models and five pads, use counts, projectile collision, knockback and mallet swings |
| audio.js, audio-test.cjs | Playlist, effects, mix settings and checks against the standalone game |
| party.js | Meteor targeting, bomb passes, crown possession and objective display |
| demolition.js, impact.js | Damage queue, debris, contact sounds, knockdowns and destruction |
| clouds.js | Shared cloud geometry, platform bodies, per-camera fading and battle countdowns |
| battle-ledge.js | Exposed battle edges, moving anchors and assisted pull-ups |
| doll.js | Articulated limp bodies, joint limits, mesh synchronization, transitions |
| checks.cjs | Deterministic motion, grab, lift, hoop, fall, recovery, mantle and stance checks |
| local.cjs | Simulated controller join and leave, grip cleanup, shared keyboard, sparring, lift, escape, team handoff |
| devices.cjs | Built HTML in emulated touch portrait and landscape, injected gamepad and keyboard |

One 90 Hz world serves all cameras. Poll devices once per frame. Each tick prepares all players, resolves strikes and carries, steps physics once, then handles contacts and scoring. Render the actors once and draw each viewport with a shared shadow pass. Keep gameplay state out of render callbacks. Player slots determine collision masks and color. Gamepad indices can be sparse and change on reconnect. On removal release both sides of any grip, remove constraints before bodies, and preserve the other actors and score.

Normal control drives an upright core with hand and foot proxies. During limp simulation the proxy colliders are disabled and fourteen extra bodies follow the physical torso. Recovery blends the core back over 440 ms. A carrier uses a capped velocity target. Two carriers share a target averaged from their positions and facing. The cargo velocity target drives props without hand joints. The wrists follow the prop visually. Each holder disables only their collision bit until their last grip drops. For player carries, recompute the captive’s mask on each handoff, including live articulated parts. Keep the proxies disabled while limp. Contact with the carrier used to feed the lift force back into both players. Attacks test a forward cone and raycast from core to target against group 1, ignoring the target prop. Player impacts apply after all swings have been checked. If several strikes land on one player, the strongest launch wins and slot breaks a tie. Actual mesh contact, individual finger grips and a full muscle simulation remain future work.

## Release checklist

1. Pull main, review local changes, run the commands above. Check the [manual gates](ROADMAP.md) with physical devices where available.
2. Review git diff and git status. Commit sources, notices, docs, tests and regenerated HTML. Push main and verify the remote SHA.
3. Sites has its own source repository. A GitHub push alone does not publish. Update the existing Tumble Bay Site project `appgprj_6b2fc99b312481918955cddbfb53f2b3` through the Sites integration. Fetch current source and access mode, preserve its hosting manifest and audience. Mirror source and docs, copy the exact TumbleBay.html to both dist/index.html and dist/preview.html, then publish that commit. The direct HTML preview is at /preview.html. Keep credentials outside Git. Check deployment status and the live link.
4. For rollback, revert the game change in Git, rebuild and publish the verified previous build. Keep GitHub and Sites aligned.

## Known limits
Local multiplayer only. Looks, coins, rank, houses, furniture, vehicle unlocks and settings are local. The browser persists shared structural damage. Rebuild and restart clear that damage. Vehicle positions, sessions and ongoing contracts reset. There are no accounts or netcode. Pedestrians follow routes and have no collision bodies. Touch controls serve one person. Physical controllers and phones need device validation. The pier uses flat surfaces and scripted mantling. Decorative scenery without physics bodies does not block attacks. Close quarters may cause clipping, grab jitter or recovery pops. The rig inherits animated limb directions, with capped rotation and simplified get-up poses. No real-device frame budget has been established.

## Audio pipeline

The Sound-generated one-shots and crossfaded harbor bed are in playground/sounds. The build inlines these MP3s as AUDIO_BANK. Web Audio decodes on interaction and uses one compressor, separate gain buses, per-event cooldowns and screen-relative stereo positioning. Short synthetic transients cover grip, ball and hoop feedback. Steps follow gait phase. Actual contact velocity drives prop sounds. Keep clips short and trimmed at the transient. Rebuild before running audio-test.cjs. Audio node creation and decode checks cannot assess loudness on physical speakers.

Three original Sound instrumentals live in `playground/music`. The build inlines them in MUSIC_BANK. The first interaction starts Boardwalk Bounce, then Whirlwind Swing and Skyline Surf. A request counter prevents a late decode from taking over after a skip. The music bus stays audible when adjusting settings. The last two fields of the stored `pier-mix` array are the music level and mute flag. Old three-field preferences default to 35% and unmuted. The audio test checks real gain values and playback, including the end-of-track event.

## Match architecture
`arenas.js` registers the original six maps and loads twelve more from `battles.js`. Register each map with its name, tip, starting formations, geometry builder and optional features. Each start is [x, z, deck height]. Mirror it across both axes, or use z = 0 for four cardinal points. A new round excludes the previous formation on that map and shuffles seats. Duels use opposite points. The yaw aligns each view with the center. Keep starts clear of scenery and moving hazards. The shared walk and sprint speeds increased by 8% in all modes.

`game.js` owns the active bodies, player pool and round state. The selector uses 0 for a per-match shuffle of all 18 without replacement, −2 to rotate the new maps in order, and a positive ID for a fixed arena. Avoid an immediate repeat across shuffles. Eliminated players keep their viewport and controller slot. The camera, cloud fading and minimap follow the first remaining player. The spectator label names that seat. `arena-picker.js` renders a preview from the selected layout without mounting its bodies. Only XL arenas show minimaps during a match. Keep the hoop and balls on the pier.

The three original XL maps use the stock crates. Ten arenas use `drops.js` with mirrored landing zones, a 1.25 second warning, a nine-meter fall and at most three active crates. The first warning starts 2.7 seconds into the round. The next warning follows a release by 4.6 to 6.1 seconds if a crate and landing site are available. Held, nearby and fast-moving crates are protected from recycling. Only active props participate in combat and physics.

`local.cjs` covers both rotations, all 60 four-player starting formations, duels, trios, walking, sprinting, bumpers, conveyors, trampolines, drop warnings, impact, gripping and cleanup. It also checks timeout, draw, scoring, rematch, free play restoration, higher jumps, turning with cargo and model transforms. `menu-test.cjs` checks the picker and a live Beacon Spin warning. Manually check multi-controller changes during match transitions, sight lines on the outer roofs and high-speed contacts with moving geometry.

CPU rivals are opt-in. The 2v2 settings fill unoccupied slots automatically. Keep human viewports, keyboard ownership, wallets and trophies separate from CPU bodies, including on disconnects. Teams share round scores and crown time. Gravity, deck strength, weapon sets, Electric tide and Crosswinds reset when leaving Battle Mode. The new battle toys are Skip disc, Foam fan and Plunger. Run `node battle-options-test.cjs` for the CPU, team, modifiers and setup checks.

### Party rules and breakable arenas

Battle Mode starts with the Standard preset and Smash. The picker in `arena-picker.js` exposes the preset below the preview. `battle-kit.js` snapshots it for each match. Pass it only to regular arena rounds. Local games have no preset, including the separate Physics mayhem game. The 14 non-XL arenas have roughly 50% more projected deck area than ce748a5. Scale starts, drops, painted markings and hazards with the layout. Keep the four XL footprints and player rigs unchanged.

Standard permits damage to loose cargo and explicitly tagged `piece.small` props only. It also removes the mallet before picking five weapon pads and locks platform strength. Mayhem keeps the full weapon pool and enables structural damage, including one-hit and double-strength decks. `demolition.js` applies these rules when hits enter the queue. Free play clears the preset on reset.

In Smash, the last survivor wins. The arena supplies the hazards. The first option in the rules selector sets the default and the picker reads its tip. Meteor Shower adds timed blasts. Hot Potato keeps the 14-second fuse when tagging and has a one-second transfer lock. Crown Rush awards a point for 12 cumulative seconds of possession in a round. A strike or grip can steal the crown. All modes still award a point for sole survival. `party.js` uses simulation time and calls the existing knockout path. Its markers and clocks reset on every map change.

In matches every solid has a piece with one or more bodies and associated visuals. Use `a.solid` with its owner mesh or group. Large flat tiles are divided into panels unless explicitly kept whole for attached structures or animation. A kick without a target checks a downward ray. Damage from strikes, throws, high-speed body contacts and blasts accumulates until the end of the simulation tick. Hide all pieces and remove all their bodies together when they break. Fixture damage follows support loss. Both battle presets protect clouds from all attacks. A fighter's ground contact starts a shared timer. Advance it after solving contacts, reset before unmounting and keep each camera's occlusion fade separate. Free-play clouds retain ordinary damage and have no timer. Previewed layouts must stay hidden until selected.

Run `node battle-presets-test.cjs` for every arena's damage rules, pad selection, transitions and meteor knockback. Use `node cloud-test.cjs` for the shared timer, immunity, respawn and free-play regression. Run `node arena-scale-test.cjs` for projected area and support checks and `node battle-throw-test.cjs` for throws and ledge recovery.

Run `node local.cjs --party` for the focused checks. They cover keyboard toggles, all arena pieces and resets, landing on a cloud, floor and container kicks, a fast crate impact, one sound per wall collision, all new win conditions and spin power in both directions. The device checks include touch and L3 toggles.

### Weapons and moving hazards

Reset weapon pads after placing the players. Practice Pier and Open World use fixed locations on specific breakable supports. Each battle with weapons enabled places five pads on clear panels away from spawn points. The pads follow moving surfaces and disappear with broken supports. The nine-second refill, ammunition and projectiles use simulation time. Combat reads the throw input as Use only when armed with free hands. Keep the touch label and controls guide in sync. On the firing tick, pose the shooter before decrementing ammo. The held model's named muzzle supplies the start for both physics and rendering. Test the arm and barrel for overlapping cover and point-blank targets once, then sweep each segment from the muzzle excluding the owner. Use `node local.cjs --muzzle` to check the four tips, first segments and close contacts. Direct hits apply knockback, queued damage to scenery and crown transfers. An area hit requires a clear path. In free play the sky rocket also tests nearby surfaces within 3.6 meters for blast damage. Keep the two promenade pickups clear of the straight path to the parcel.

`arenas.js` integrates angular velocity for the sweepers, capped at 65 seconds. Compare actual tile heights across steps to include scripted movement. After the solver, `arenaContacts` uses the sign of the contact normal to distinguish a platform underside from a safe ride. A front impact from a car releases grips and launches the whole doll in the direction of traffic. Both roads extend 22 meters from the center.

Run `node local.cjs --battle` to check a spinning limp pickup, collision restoration, the 90 weapon pads, 11 spinners, crushes, car launches, safe top contacts, each weapon, cover, cooldowns and transitions. These checks also run in `npm test`.

## Control and feedback update

Keep camera yaw and pitch independent of the grip state. In `game.js` both right-stick axes, pointer drags and the arrow player's comma and period keep using camera sensitivity. Spin input comes from D-pad left/right, held punch keys, P1 Shift + A/D or the contextual touch buttons. Only a change in character facing feeds `windUp`. Moving relative to the camera still changes facing. A shared lift keeps the existing averaged target.

Run `node local.cjs --orbit` to check the rendered camera direction through the gamepad polling path during dragging, overhead lifts, ragdoll pickup, crate carrying and simultaneous D-pad spins. The test also checks P2 keyboard orbit, an unpowered drop and throwing after a spin. It runs in `npm test`.

Running toggles per seat with Shift, L3 or the touch Run button. A held Shift spin chord keeps the current run setting. Throw power builds from angular travel and filtered speed. Charge fades on stopping and resets on reversing. The old tangential release still works with a lifted player. Seven new effects from Sound cover thumps, metal, wood, ice, explosions, clouds and powered throws. Contact feedback uses pre-solver approach speeds and a short cooldown per actor or object.
input.js uses radial dead zones. game.js tracks jump buffering, two-grip lift and carrier yaw at 90 Hz. combat.js buffers strikes and calculates the tangential release velocity from filtered yaw rate and the actual separation vector. doll.js launches the entire assembly. Fast throws are capped. effects.js shares pooled ring meshes and instanced particles across split-screen views. Keep the water-entry camera delay independent of elimination scoring. local.cjs tests clockwise and reverse spin releases, controller face buttons, two-grip lift, overhead height, the scoreboard and splash particles.

## Collision and aerial movement

`mobility.js` lowers the upper collider for a moving Fall input and restores it on release of the timed dodge, interruption or spawn. Walking rolls and sprinting slides. Standing Fall retains the ragdoll and crawl behavior. Sprint jumps probe in the requested direction for vaults. Hold both grips into a wall to climb past the eaves. An exterior grip follows a body-local anchor with capped correction. Ceiling grips require airborne contact. Keep camera controls independent. A solo carrier can use Shove during a lift to launch a partner upward.


Before standing up, check for players and probe the rising head and its rim against solid scenery. Low clearance keeps the ragdoll active. Moving while pinned or deliberately tumbling drives the torso and articulated parts together. A 0.4-second post-rise guard covers melee and grips, ending early on attack or grip. Projectiles and environmental hazards remain active. Run `node local.cjs --recovery` for the low ceiling and guard tests.
impact.js advances the world once per fixed tick. It captures free object velocities before solving and uses confirmed contacts, mass and approach speed to select knockback or ragdoll. The hoop uses overlapping spheres around the entire circumference plus separate post and base bodies. local.cjs tests eight contact angles, a post, a normal grab and throw, an aerial redirect, third jump rejection, recharge and XL starts.

game.js rotates the visual rig around the torso while gait.js tucks the limbs. The locomotion collider stays upright during the somersault. Test low ceilings and edge landings manually. XL minimaps use live tile transforms and omit hazards.

combat.js selects one player or loose prop per strike. game.js emote selects the mouth stroke in costumes.js. Ground contact requires collision group 1 for terrain or cargo. Keep actor groups separate when adding bodies.

## Development phases following 835ba2a

### Phase 1 · Living city

routines.js schedules 11 harbor residents, and street-life.js handles 34 more across Downtown and the four outer districts. response.js manages traffic emergencies and pursuits. dispatch.js schedules shuffled incidents starting after 38 seconds and defers automatic calls during jobs. crews.js shares safe placement checks with repairs.js, with a 36 second delay and 2.4 seconds per part. These timings leave room for players to repair things first.

### Phase 2 · Physical damage and gear

gear.js handles grapple and parachute. winch.js applies cable tension, releases the parking brake only under load and checks line of sight. vehicle-damage.js deforms the drivable fleet and handles detachable parts on vehicles with doors or wheels. mobility.js follows a moving grip around corners. structures.js tracks supported roof spans. For local performance physical rubble is capped at 24 slabs within 60 m. demolition.js sweeps shrapnel paths for secondary damage. Matching limb velocity on swimming jumps fixed a regression in the harbor checks.

### Phase 3 · Heists and jail

bank.js and heist-truck.js share a mission board in heists.js. law.js tracks stars, pursuit, jail state and release per local player. The maximum sentence is 30 seconds. Travel is unavailable during pursuit or detention. Pursuit speed scales with movement mode to allow a solo runner to complete the cash route. Heist payouts go to wallets without counting as civilian promotions. Ordinary transport remains free.

### Phase 4 · Homes, businesses and professions

Version 4 player saves hold per-slot business interests and vehicle tuning and accept versions 1 to 3. Garage bonuses follow the driver. Profession equipment applies in the open world only. businesses.js pays active owners every 60 seconds of trading time. housing.js adds two elevated apartments reached by ramp. world-save.js uses location and kind to save structural HP at two-second intervals and on leaving, independently of player export files. Furniture ownership restores from profiles. Cargo, moving vehicles, live incidents, mission progress and police heat reset between sessions. Partial damage retains its HP and a crack marker.

### Phase 5 · Sixteen local games

courts.js registers eight additional lazy venues from island-games.js, motor-games.js, tug-dodge.js and monster-games.js. Each supplies its rules, scene setup and controls to local-games.js. CPU seats fill the giant matchup. Zombie survival uses the four extra collision layers. The local picker sets role, time and CPU choices according to the game. Timers, hit points and scoring thresholds are balance choices.

### Phase 6 · Character, scenery and controller polish

gait.js blends between the drawn pose and the physics rig on fixed ticks. It keeps existing attack, recovery and guard timings. interiors.js attaches themed displays, floor designs and artwork to the existing breakable surfaces in five shops, cottages, villas and two apartments. daylight.js moves the light and shadow camera, animates rain on the GPU and uses one shadow map. Above a 42 m group span the map follows P1 to preserve nearby detail. district-render.js reduces detail for distant meshes. game.js updates scene transforms once for all open-world views.

pad-menu.js provides the name keyboard and directional repeat. Hold a direction for 410 ms to repeat, then 126 ms for subsequent steps. Samples count for at most 90 ms to handle dropped frames. Confirm and buy never auto-repeat. menu.js preserves nested navigation and adds bumper shortcuts. The browser’s own file picker still handles save imports.

### Northern coast

Expansion phase 1 connects Gem Ridge, Twin Rivers, Downtown and Container port to the original islands. highlands.js builds two sloping roads over three cave entrances. valley.js adds working mill controls, orchard and forest. downtown.js keeps the sewers dry below the surface and operates the two tower lifts. port.js runs the loading crane and its safety stop. The fleet uses an ordered passenger list. The four-seat airliner has a forward takeoff roll and assisted landing. Travel and scenery share the existing world.

### Construction, cargo and power

Expansion phase 2 adds construction.js for temporary structures, sundries.js for 10 loose props and three sliding drawers, and wave height, wakes and buoyancy in lagoon.js. vehicle-springs.js samples support independently under each wheel. vehicle-trunks.js and vehicle-damage.js handle transport and lid loss. power.js models main and backup supplies, two cutouts and fire between adjacent buildings. Power cuts prevent new lift calls while allowing a trip in progress to finish. The electrical fire is optional on Bay radio.

### Residents, buses and public services

Expansion phase 3 adds household routines and memory in neighbors.js and routines.js, the directory in people.js, physical carries and hospital returns in rescue.js, two buses on a five-stop route in transit.js and interactive counters in venues.js. Relationships are local to the browser and slot. The temporary grocery order, lunch boost and active calls clear on rebuild. Service prices and timers are tuning choices.

### Careers and train rescue

Expansion phase 4 adds ten career routes in shift-routes.js, animated equipment in shift-props.js and a physical rail incident in derailment.js. shifts.js handles the clock, crew credit and objective markers. shifts-menu.js selects the leader and duty. Version 5 backups include per-slot shift counts and import versions 1 to 4. The 260-second rail deadline, 40–60 coin base pay, 90 coin emergency award and promotion thresholds are tuning choices. Rebuild ends the current shift without payment.

### Ten more local games and tournaments

Expansion phase 5 registers ten venues through courts.js and three game modules. local-picker.js controls the format, timing, scoring and hazard settings. cup.js keeps one session’s shuffled order and seat totals separate from match scores. Local co-op enemy waves never enter the standings. Timed games use the selected limit even if the opening game has no timer. A roster change during play retries the current round.

### Character control, driving and split-screen performance

Expansion phase 6 updates movement, supported grips, blinking and balance, driving and follow-camera.js. The manual camera window is 1.35 seconds. The default third-person distance in game.js is 9 m in town, 11.6 m in the countryside, 8 m on Practice Pier and 12–16 m in Battle Mode. Keep the speed pullback, mouse zoom, first-person eyes and obstruction checks independent. Run `node camera-test.cjs` and `node first-person-test.cjs` after framing changes. split-hud.js keeps status per view. coastal-scenery.js and sea-surface.js add vegetation, weather and sky, sun and moon reflections without a second scene render. The shared rendering changes cache scenery by cell, simplify distant shapes, batch destructible signs in sign-atlas.js and reduce sea triangles per view from 70,688 to 23,328. Camera blockers and short physics queries use spatial indexes. Construction remains dynamic. Active contract actions take priority over the adjacent Market bus queue. Recent suspension support lets a stopped ambulance unload and a taxi accept a rider.

See [Motion](Motion.md) for tire response, drift and playground motion. tires.js is shared by vehicle-handling.js and kart.js. Keep the air and water controls separate. roadGrip follows terrain, grid and retail parking boundaries. Test upgraded handling under braking as well as oversteer recovery. Motor audio goes through the effects channel. Use the existing per-seat input and release held touch controls on lost capture.

Run `node views-test.cjs` for one camera on the Promenade and four across the Promenade, Market, Downtown and Container port. Using Chromium with software WebGL at 960 × 600, compared with 2dd9fab, one frame went from 269 calls and 490,966 triangles to 238 and 403,822. Four views together went from 1,100 calls and 1,990,756 triangles to 1,031 and 1,622,140. These are submitted geometry counts in a fixed browser scenario. Random props can vary slightly. Physical controllers and device frame rates remain manual gates.

### Countryside, regional travel and terrain

From Open World use Tab → World and tap a gold stop or choose Travel → Countryside. The 14 original destinations live on the Harbor tab. The four road exits cross the old perimeter at (−112, 0), (112, 0), (4, −128) and (40, 64). Reedwater's two elevated bridges carry the loop roads over the river at z = 136 and 246. Test the pickup on the north grade, the helicopter out of Cloudcap and the boat in the south channel.

`countryside.js` generates an 800 m square grid including water. It uses a fixed local seed for clearings and vegetation. Keep its placement deterministic because world saves identify structures by original positions. Use `site.height(x,z)` for dry ground or a bridge and `landscape.surface(x,z)` for the underlying terrain including the riverbed. The original harbor keeps its panel floors and bespoke structures. It occupies the central opening. For the new land, Cannon and Three share two-metre samples with matching triangle diagonals and continuous vertex normals across patch edges. Avoid using the center or AABB of a hillside as the ground location. Construction, tires and fast travel need actual surface samples.

`terrain.js` updates adjacent patches together on excavation. Shared saves store sparse depth changes in centimetres. Rebuild resets these changes together with scenery damage. `rural-scenery.js` associates foundations with their supporting patches. `verges.js` batches the grass. The spatial broadphase still sees the entire map. The solver limits per-body work to participants in the current constraints. Unmounting scenery preserves the ordered list of remaining bodies. Recheck this lifecycle when upgrading Cannon.

Run `node terrain-test.cjs` to check land area, spacing, road grades, physics seams, slope jumps and excavation saves. `node country-map-test.cjs` covers the chart and individual and group arrivals. `node outdoor-vehicle-test.cjs` covers hills, air travel and water. Run `node views-test.cjs` for the original one- and four-camera scenarios and `npm test` for mode switching and full demolition.

### City streets, rooms and sea routes

Open World → Tab → Travel → City & Sea offers Market Heights, West End, College Green, South Beach, Harvest Hall and Bluewater Pier. The Harbor and Countryside tabs still offer 14 and eight stops. The five map views share positions with the landing checks in travel.js. Use Nearby to see building names. A stop places a party only if every arrival has clear ground.

The reference for central city area is the 88 × 62 m waterfront. The four additional road grids occupy 51,104 m² on the terrain, bringing the original expansion to 56,560 m². Orchard Plaza adds a 64 × 68 m site with a one-metre overlap at Market Heights. city-plan.js supplies their streets, plots, park types and travel locations. countryside.js grades the roads, terrain.js paints the surface, and city-streets.js provides public fixtures. The 106 remaining rural plots each have two rooms. Old location-based damage can be lost when a building moves. Profile IDs and purchase records are unchanged.

city-buildings.js constructs the 23 larger buildings, their supporting parts, glazing, upper floors, stair colliders and transactions. city-interiors.js supplies furniture and stock. Keep street-facing entrances and the stair landings clear. Each player’s unpaid basket belongs to one supermarket and clears on exit. Paid food extends the movement timer in venues.js. The Shops circuit and destructible tills gate sales. Harvest Hall is the regional supermarket. Keep all four tills in the stock list, so any working lane can complete a transaction. The 32 food displays are tested individually. The access road and parking are on the existing terrain. Keep retail plots in city.areas, with city.districts reserved for the signal and commute grids. Reserve new land after deterministic placement to avoid moving unrelated saved buildings.

street-life.js routes residents over sidewalks, crossings and entrances. Use town.citizens for People, friendship and rescue. The first 11 IDs in town.people retain their original harbor assignments. street-signals.js controls lights and pedestrian phases. street-traffic.js adds commuter drivers and queues. Time progresses with active play, even in distant districts. Freezing the sky in Settings does not stop shifts. The eight-minute day test advances the street simulation in 0.1 s increments. Fixed-tick scenarios cover collision, power and rescue separately.

ocean.js wraps the outer 1,776 m square around (0, −32), retaining momentum and linked passengers and loads. The 800 m terrain grid stays in place. Ships in ocean-fleet.js sail offshore, pause for boarding and resume after the crew leaves. maritime.js manages encounters, boarding, radar and payouts. sea-challenges.js keeps a timer per ship. dolphin-run.js keeps an optional course per boat. The Dock action returns each speedboat to its own mooring.

SceneryWorld in breakables.js limits Cannon integration to mobile bodies while the indexed fixed bodies remain available to queries and collision detection. Keep body ordering stable and queue removals outside internalStep. Check both npm test and node views-test.cjs after changing physics or rendering. Device frame times require hardware testing.

### Homes, hosts and playgrounds

The [city plan](CITY_PLAN.md) records the current land use. Keep it synchronized with city-plan.js, including travel stops, entrances and adjoining streets. Use ROADMAP.md for work status, Motion.md for physics choices and PROGRESS.md for verification and release history. Update both README.md and the in-game guide when controls change.

home-decor.js registers 106 country homes, 17 sliding-door homes, 12 city flats and the two upper North Quay studios. Optional furniture in housing.js has reserved positions. Each household has a separate host, kitchen table and hobby piece. households.js shares walker geometry and creates actors when players first approach. It also manages Harvest Hall clerks and shoppers. Check a ground patch or the actual upper slab before displaying a resident. Keep the door prompt available just inside an entrance, respect walls and allow repairs with scrap. Entering a home eases the camera to the side.

Visit and snack state is per seat and session. A visit ends when everyone leaves the area or has been outside for five seconds. The existing food timer gives each guest at least 30 seconds of faster movement. No new player-save fields are needed. Keep the ambient hosts separate from the 45 tracked People and rescue IDs.

city-streets.js positions playground equipment. playgrounds.js and freight.js use swing-motion.js for continuous rotation and launch momentum. west.js owns rider orientation, occupancy, masks and dismounts. Run `node playgrounds-test.cjs` for independent swings, shared spinning and breakage. Run `node households-test.cjs` for interiors, guests, refreshments, damage, repair and floor loss. Also run `node world-test.cjs` to check the original doors and `node repair-test.cjs` for shared scrap and rebuilding.

### Summit Road, City Line, flight and first person

Read [CITY_PLAN.md](CITY_PLAN.md) for coordinates and [Motion.md](Motion.md) for the controls and physics. The current private build includes these changes. Public Sites releases have separate versioning.

- city-buildings.js gives cladding a corner return, trims ledges at adjacent panel boundaries and keeps parapets from overlapping. Check the College Green school, signs and doorways from shallow angles after facade changes.
- highlands.js owns the three echo stones and beacon. ridge-bridge.js carries the switchbacks to College Green. city-rail.js connects to derailment.js at the east end of the port siding. It owns the elevated loop, four trains, queue and exit requests. west.js owns the rider seats and collision masks. Red train dots and R stops are drawn on the city map.
- flight.js handles launch, manual flight, stall and assisted approach. vehicles.js retains crew, damage, jobs and rollout. Test airliner handoff, helicopter mountain clearance, the mail job and pilot route with port-test, outdoor-vehicle-test, east-test and shifts-test.
- first-person.js provides the eye ray and per-viewport sights. game.js selects and restores camera and body visibility for each view. keys.js migrates older layouts. input.js supports pointer lock, drag fallback and touch. weapons.js traces the shot from the muzzle. Quick Draw and Blaster Ladder use party.js for hit scoring with team progress and the existing arena round rules. Check first-person-test and local.cjs --muzzle together.

### Open World performance

Open World uses the same fixed 90 Hz simulation for all views. Cannon checks kinematic objects against static scenery and other kinematic objects only for overlap events. The harbor grid skips those checks when there are no contact subscribers. Preserve dynamic pairs and their ordering, including sleeping actors, construction and damaged scenery. Within the mobile set, sort a copy by the left edge of each bounding sphere. Test overlapping intervals and restore Cannon's body order before solving. Run `node physics-grid-test.cjs` for a moving cluster, sleeping actors, construction and body replacement. Run `npm test` for comparisons with the full collision list both with and without listeners.

In game.js, the sun shadow refresh intervals are 33 ms solo and 66 ms in split screen. Radar intervals are 50 and 80 ms respectively. district-render.js caches detail by distance and excludes distant batches outside the light volume from shadow rendering. The collision anchors for batched scenery join bay.root when they acquire a rendered child such as a crack. Static, opaque boxes use their three potentially visible faces in the perspective pass and all six in the shadow pass. Keep the instance matrices orthogonal and the root at identity. The color pass skips scenery wholly behind the camera even when it casts a shadow.

Write through part.hp and part.max so site.damaged stays in creation order for repairs, crews and world saves. site.damageVersion invalidates roof surveys. A repair preview also invalidates the tested roof because the support check models a hypothetical repair. The game still advances strain every fixed tick.

The Open World framebuffer can scale from 70% to 100% of normal width and height in response to sustained slow frames. DOM controls, text and camera layout keep their CSS size. Leaving Open World restores the normal resolution.

Run `node views-test.cjs`, `node district-render-test.cjs`, `node camera-test.cjs` and `node repair-test.cjs` from playground. Use `node views-test.cjs --profile` to measure a seeded 960 × 600 scene in one and four views. It counts triangles in real WebGL, then measures CPU frame preparation with draws disabled and simulation time held still. It reports the median of five ten-frame batches and separately times 360 simulation ticks after warmup. The district render test compares pixels against six-face boxes and checks switching cameras after shadow updates. See PROGRESS.md for Chromium measurements. Check frame rates on target GPUs separately.

### Shared rendering and profiling after dc2dc81

The game prepares visible scene roots once per pose. In the city, district-render.js walks visible descendants while collecting bounds for the first camera. The underwater fog switch requests a new collection. The sea, rain and stars still follow individual cameras. The renderer temporarily substitutes the visible draw list and restores the original children after each pass. Keep gameplay updates outside that interval.

Each viewport owns its packed static scenery buffers. Cells are tested in larger blocks against both camera and sunlight. The order of the surviving cells stays fixed. Changing a piece invalidates the corresponding shape for every viewport, including views that were temporarily inactive. Check the first view after a shadow refresh as well as a repeat visit after a repair.

arena-render.js groups opaque parts by geometry, material and shadow settings. Color and depth passes use separate camera matrices. A broken or recolored part, a new attachment or a hidden rig must take effect on the very next render. Treat shared cylinders, pennants, bevels and terrain indices as immutable. Copy geometry before baking a transformed shell or editing vertices.

From playground, run these checks alongside the usual build and tests.

```sh
node physics-grid-test.cjs
node lighting-test.cjs
node district-render-test.cjs
node arena-render-test.cjs
node performance.cjs
```

The benchmark takes about a minute on software WebGL. Use one browser run at a time. To compare revisions, run the same performance.cjs by absolute path from each checkout's playground directory with the same dependencies installed. It keeps gameplay randomness separate from Three's UUID allocation. It builds Open World, adds three views, returns to Practice Pier and visits Lantern Heights and Tidal Works. This includes the cost of retaining the inactive city.

The first two frames per scene draw normally at 640 × 400. Calls and triangles are totals across the color views. After a readback the benchmark suppresses rasterization, retaining the renderer's CPU setup, shader selection and buffer uploads. It records seven batches each of ten frozen frames, ten moving frames and twenty simulation ticks. The output gives median milliseconds per unit. Moving frames step time by 1/60 s, turn the cameras and include the normal simulation, radar and shadow schedules. Do not convert these CPU times to a hardware frame rate.

The last benchmark row measures 200 location checks, first rain and a 450-piece hit queue after re-entering the city. Compare the blocked and removed totals along with the time. This uses a temporary browser profile with no player saves.

### Open World memory and upload checks after e671ac9

Run `node performance.cjs --memory` from playground for the Chromium heap and backing storage on Open World entry. This forces garbage collection before sampling, so run it separately from the normal timing benchmark. The result excludes GPU and browser-process memory. In the regular benchmark, `updateBytes` and `updates` record WebGL ARRAY_BUFFER sub-updates across the 70 moving frames. Initial allocations, textures and index buffers are outside these counters. Compare the same benchmark script in both checkouts.

Build static cell bounds before converting transforms to their original GPU precision. A signed detail band records each member's visibility, keeping the full block available for restoration. The buffer update skips unchanged leading blocks and includes any earlier pending range when a shadow-only stream becomes visible again. Recheck interleaved views with `node district-render-test.cjs`. It compares partial uploads with forced full uploads, including a camera change after the shadow pass.

The combined field bound covers a terrain patch and its grass in world coordinates. On excavation or restoration, rebuild it with all grass instances even when the previous camera hid them. Run `node terrain-test.cjs` for distant regrowth and seams. Use `node country-map-test.cjs` and `node city-rail-test.cjs` for the map and broken decks.

The rigid model builder accepts single-color primitives with positions, normals and UVs. Share matching wheels and coats only. Mutable chassis paint, dent data, moving joints and individual axles stay separate. Check `node rigid-model-test.cjs`, `node vehicle-damage-test.cjs` and `node vehicle-upgrades-test.cjs` before changing the model builder.

### Camera, arena and traffic checks after 38282d4

In district-render.js only direct children of the fixed district root can opt into whole-model culling. Set `userData.viewRadius` in metres from the group's origin. Include every child bounding sphere, moving part, attachment and shadow caster in every pose. Leave it unset for models with unlimited reach. The first camera or sunlight pass that needs a model updates its matrices. Other local cameras reuse that pose and make their own visibility decisions. Run `node district-models-test.cjs` to check bounds, off-camera shadows and a model first seen by the second camera. Run `node district-render-test.cjs` to compare with individual mesh culling, including underwater views.

Use `node performance.cjs --transforms` on both revisions with the same benchmark file. It counts calls to Three's updateWorldMatrix, draw calls and triangles over 70 moving Open World frames. Use the regular benchmark for timing because counting changes the cost of each call.

In arena-render.js, each visible scenery instance uses 41 floats for the world, model-view and normal matrices. Its shadow pass uses an independent list of 16-float matrices. Each update starts at zero and covers the active instances in that pass. Keep the CPU matrix reader in sync with the stride. Run `node arena-render-test.cjs` for WebGL range checks, damage, lighting, split cameras and rematches.

Street traffic uses ordered slots pointing at current positions. Rebuild the spatial index when the number of slots changes or a slot crosses a band boundary. Preserve registration order for braking priority. Check `node street-life-test.cjs`, `node traffic-test.cjs` and `node routines-test.cjs` for pedestrian replacement, diagonal clearances and resident schedules.

### Four-player Open World after cd805d7

In district-render.js the large static box batches use one shared WebGL 2 float texture per batch. A row holds 512 boxes with four texels each. Color replaces the three zeros in the bottom row of each affine matrix. Both the standard shader and custom depth shader restore those zeros before applying the transform. Each view sends one float index per box through the packed matrix attribute described below. Read transforms and colors with `getMatrixAt` and `getColorAt`. Keep the original order of objects, even across near and distant passes. The transfer benchmark measures recurring buffer updates and excludes the initial texture upload.

Use `userData.fixedModel` only for fixed groups of rigid leaf meshes under the district root. Their world transforms must remain unchanged after setup. Signal material changes are live. New children such as cracks use the normal traversal. Keep bendable rails and mobile models on the dynamic path. Each viewport reuses static lists only while its projection, position, fog limit, detail and sun state match. Damage and repairs invalidate the affected batches independently.

Run `node district-models-test.cjs` for stationary and turning views, damage, repair and shadows. Run `node district-render-test.cjs` for full uploads, all six box faces and submerged players. Also check `node interiors-test.cjs`, `node views-test.cjs`, `node country-map-test.cjs` and `node physics-grid-test.cjs`. For comparable counters use `node performance.cjs --transforms` on both revisions.

When changing split-screen controls, avoid redundant DOM writes. Changing visibility immediately before a minimap font change can force a synchronous style update. In the physics grid, preserve pair order and keep the clearance margin at raised road seams. The vertical suspension probe uses the current world bounds before asking Cannon for an exact intersection.

For pixel comparisons against another checkout, install the same dependencies in both playground folders and run `node split-visual-test.cjs /path/to/previous/playground` from the newer one. It runs both versions under Chromium at 640 × 400 with independent save storage and seeded gameplay. It compares ten four-player frames, all four radars, shadow submissions and draw statistics. This is intentionally strict for performance changes. A planned visual or draw-count change requires reviewing the difference. For this pass, append `--culling` to allow fewer triangles and calls while comparing the same pixels, radar images, lines, points and shadow submissions.

### Four-player frame rate after 5846706

Run `node split-fps.cjs /path/to/previous/playground --frames 10` from playground for paired tests, or omit the path to time this build alone. Use matching dependencies and one benchmark at a time. Both routes run in Chromium at 640 × 400 with four local players. The benchmark warms both pages, alternates the order of the builds, advances the same game clock at 1/60 s per frame and turns all four cameras. A blocking WebGL read after each frame includes rendering time. FPS is the number of frames divided by total measured seconds. Browser presentation and display synchronization are outside this measurement. Record the reported renderer alongside the results.

In district-render.js each large instanced box draw uses 16 cube copies and 16 indices per matrix. The vertex ID picks the right entry. The 24 vertices per cube, three-face color range and six-face depth range must agree with the source geometry. The camera list and the extra shadow casters start on separate 16-box boundaries. Fill every unused slot with −1, including after a list shrinks. Keep mesh counts in individual boxes outside the draw callbacks. Run `node district-models-test.cjs` and `node district-render-test.cjs` for alignment, shadow and full-face comparisons.

Water uses a separate index list for each camera. Preserve the full wave envelope, stretched outer grid and original triangle order when selecting visible strips. The terrain reuses its shared index and trims the draw range per camera, restoring it after each draw. Recompute row heights and bounds after both excavation and reset. Run `node lighting-test.cjs`, `node terrain-test.cjs` and the four-player visual comparison above.

### Four-player frame pacing after bd03fff

From `playground`, run `node split-fps.cjs /path/to/previous/playground --frames 28 --samples` without other browser tasks. Keep the two route orderings identical across comparisons. For a single scene use `--route separated` or `--route town`. A standalone downtown run starts from a fresh world. Compare the median, 95th percentile, maximum and the gap between the median and 95th percentile. The `shadowRefresh` and `shadowReuse` sections show their own sample statistics. The optional samples are in frame order.

Run `node split-visual-test.cjs /path/to/previous/playground --culling` to compare each view, all minimaps and the full shadow map, including the frames that reuse sunlight. Run `node district-models-test.cjs` to check window order and buffer reuse. Glass keeps the original transparent sort sphere, separate camera buffers and a shared revision for wall damage. The untextured box depth range uses all six faces but only eight distinct corners per cube. Keep the original index range for the full-face color comparison in `district-render-test.cjs`.

Rigid meshes keep their original expanded triangles for painting, deformation and normal calculation. A separate index points to the first occurrence of each identical vertex for close views. Never share indices across distinct source parts. Position or normal edits disable the indexed draw. Run `node rigid-model-test.cjs`, `node vehicle-damage-test.cjs` and `node vehicle-upgrades-test.cjs`. The fleet reads the current contacts once per simulation tick in solver order. Run `node vehicle-test.cjs contacts` after changing that path.

The world save tracks health and excavation revisions independently. Every path that changes terrain depths must go through `land.change` or the internal change function. Preserve retries after failed writes and invalidate the saved revisions on reload. Run `node ledger-test.cjs autosave`, `node terrain-test.cjs` and, after rebuilding, `node audio-test.cjs` to check soundtrack transitions and the browser fallback.

For large static spheres and cylinders in district-render.js the table still carries 16 indices per matrix. One WebGL instance draws four shapes, and four consecutive instances share one matrix attribute. The shader uses the instance number to choose a column and the shapeSlot attribute to choose an entry. Preserve the divisor, four-shape boundary before the shadow-only tail, and separate color and depth program keys. The box path retains its 16-cube groups. Check `node district-models-test.cjs packets` and both render comparisons when changing either path.

## Four-player shadows and waterfront boxing

From playground, run `node district-models-test.cjs`, `node district-render-test.cjs`, `node lighting-test.cjs` and `node boxing-test.cjs`. For a pixel check with both rings active use `node split-visual-test.cjs /path/to/reference/playground --culling --boxing`. To isolate the renderer, keep the same world, both boxing piers, the same dependency versions and the reference district-render.js. Both passes may submit fewer triangles. Keep every shadow draw and compare every pixel.

Run `node split-fps.cjs /path/to/reference/playground --shadow-mode only --frames 128` on an otherwise idle machine. This turns the four cameras, forces a shared sun update each frame and waits for the depth target while suppressing color draws. The timer starts after scene preparation. Use `--shadow-mode full` for the extra readback with real color rendering, or omit the option to measure whole frames at normal cadence. Compare p95 and the worst samples alongside triangle counts. Keep the 33/66 ms refresh schedule and device map sizes intact.

district-render.js keeps a separate depth attribute for large batches. Three uploads it before onBeforeShadow. Keep the packed divisor, clipped padding, original order, color buffer restoration and pending ranges across both twin draws. Each camera retains its own filtered table indices. A new light or camera frustum, source, version or length invalidates the static shortcut. Recheck partial and complete uploads after changing Three.

city-plan.js places the piers. boxing-rings.js builds breakable parts, stairs and map markers. boxing.js owns the two independent bouts, bag bodies, temporary weapon storage and clean exits. Update the Open World help, README.md, CITY_PLAN.md and Motion.md with changes. Check disconnected players, damage, reset, two simultaneous bouts and simultaneous winning punches.

## Downtown performance and GitHub Pages

Use `node split-fps.cjs /path/to/previous/playground --route downtown --frames 36 --samples` in playground to test the avenue and both towers with four local players. The separate `--route town` is the central harbor. Earlier notes called that benchmark downtown. Keep the two locations separate when comparing results. Run full-frame timings one at a time with the same dependencies, the same Chromium and an idle machine.

Run `node split-visual-test.cjs /path/to/previous/playground --culling --boxing --downtown` for all 17 scenes, including first-person views, night rain and loss and repair of both tower facades. Check district-models-test, district-render-test, views-test, lighting-test, country-map-test and city-rail-test. Radar layers must preserve drawing order and keep the starting phase of dashed lines when panning.

The Pages workflow publishes pushes to main that change TumbleBay.html. Run it manually on main to redeploy the same file. Build and test the standalone file before pushing. The package job stages only index.html and TumbleBay.html, both identical to the tracked build. The deployment job uses GitHub's github-pages environment. Check the Actions run for the pushed SHA, then compare both public routes with the committed file. Sites is a separate release.

In district-render.js the camera and sun can accept a dense cell at once if every corner of its original bounds is clear of every plane. Keep the per-piece checks along the edges. Indexed blocks must retain the cell bounds and source order across damage, empty blocks and shadow padding. For moving batches on sun updates, retain the original caster list until the separate depth buffer is ready. Filter matrices and tints together for P1, then rebind the source for the next camera. Run `node district-models-test.cjs shadowLists` for independent bounds, color order and shadow checks.

## Checking for z-fighting

From `playground`, run `node world-surfaces-test.cjs` and `node arena-surfaces-test.cjs`. The first uses a test-only build hook to inspect Open World box transforms before visibility culling. It checks same-facing planes with contrasting paint on a 0.1 mm grid. It also checks the area of intersecting streets and the ownership and continuity of cut trim. The second loads the arenas, local games, Practice Pier and horizon. It covers rotated boxes, rounded flats, central cap patches, race rail winding and kart edge paint. Run `node city-rail-test.cjs` after changing tracks or platforms.

Use `pave` in pavement.js for crossings within one paint layer. Retain the street centerlines for traffic and the map. Only pass the paint flag to `panels.split` for visuals. Adjacent pieces of each layer must meet at one cut and continue to belong to the same breakable cells. Check exposed ends after knocking out one panel. For race barriers use shared cross sections in race-rails.js. Check in motion too, especially distant trim and designs using custom meshes or transparent materials.

## Road and bridge checks

Run `node pavement-test.cjs` with Chromium and WebGL 2. It samples the Highlands asphalt and College Green bridge, checks a cut from inside a missing slab, then verifies the repair. `node world-surfaces-test.cjs` checks the driving surface against both ends of all graded decks. Run `node district-models-test.cjs`, `node district-render-test.cjs` and `node highlands-test.cjs` for split views, depth, rebuilding, walking and driving.

The district shader reads four flags in the last component of each static box transform and restores the homogeneous component before projection. Only the color pass skips hidden walls. Keep all corners in the depth pass. Match the top rim and grade in pavement.js and update the neighboring flags on removal and repair. Keep exposed edges and intentional gaps between planks. For the title and backup names run `node menu-test.cjs` against the built game and `node saves-test.cjs` for legacy import.

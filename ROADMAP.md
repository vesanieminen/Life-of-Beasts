# Wobble Bois backlog

Use these IDs in commits and future tickets. Everything unchecked is proposed work. Update this file when work ships. [Setup and architecture](HANDOFF.md) · [Controls](README.md) · [Reference analysis](FieldNotes.md)

## Playable baseline
- [x] **M4 Toy face and local wardrobe.** Plain defaults, two dot eyes and one line for five expressions. Seven costumes and five independently selectable categories, rotating preview and per-slot browser saves for P1–P4. The outfits follow walking and ragdoll poses in every mode. Joined humans now share the wardrobe with independent selectors and previews. Player markers follow skin color.
- [x] Isolated cargo lift from player vertical motion and added early sideways separation on head landings.
- [x] Loose object strikes, contextual facial expressions and player slide-off on landing.
- [x] **P04a** Automatic two-hand lift, protected release, forced drop, quicker attacks, same-target combos, uppercut, high kick and power push.
- [x] Solid hoop and supports, momentum-based crate knockdowns, directional double jump and tucked somersaults.
- [x] Four XL maps with moving platforms, branching routes, cargo and per-player minimaps.
- [x] Local last-player-standing matches with point targets, timers, 18 arena previews and rotations for all arenas or the twelve new ones.
- [x] Falling crates on ten arenas with a warning marker, impact knockdowns and reusable cargo.
- [x] Faster walking and sprinting, randomized starts including outer rooftops, opposite duel starts and mirrored four-player formations.
- [x] Neck anchoring, boot alignment, higher jumps and single-carrier turning.
- [x] Three original instrumentals with automatic playback after interaction, next track, music volume and independent mute.
- [x] Embedded sound effects, harbor ambience, mute, separate levels and audio smoke test.
- [x] P02 first pass. Animated fall entry, point velocities, nearby obstruction check, orientation-dependent recovery and 100 flat-ground trials.

- [x] Offline browser build and public Sites release of Practice Pier.
- [x] Walking, sprint, jump, planted steps, animated upper body, grabs, prop toss, ring scoring and assisted climbing.
- [x] One to four local players, split-screen, shared keyboard, touch and drop-in gamepads.
- [x] Articulated limp falls, left and right punches, kick, shove, carrying and throwing players, escape, two carriers lifting a third player.

## Local open world and combat

- [x] **P04b** Both valid punches on the same tick land. Earlier hits interrupt windups. Solid obstacles block strikes and grips. Added player order, post and cargo checks to `npm test`.
- [x] Title menu with Open World, Practice Pier and Battle Mode, local player roster, pause, controls, sound, shadows and camera speed.
- [x] **M6 first neighborhood**. One continuous harbor district with walk-in shops, a beach, streets, roofs, four trampolines, docks, a lighthouse footbridge, a working ferry and a labeled harbor map.
- [x] **M6 breakable neighborhood and Practice Pier**. Open cottage interiors by smashing doors or walls. Destroy individual floor sections, supports, fixtures, cargo and clouds. Rebuild either area without losing the session score.
- [x] **M7 first delivery**. Players can share a physical parcel, follow a shuffled nine-stop route with optional express bonuses, recover lost cargo and earn 25 coins per player per delivery. The optional hunt has 15 stars per session.
- [x] **M7 Recycling**. Collect three pieces of scrap together and bring them to the Garage, Market, Surf Club or West Dock for 30 coins each. The route and harbor map update as the ground changes.
- [x] **M6 Smaller breakable sections.** Two-metre street tiles and individually breakable wall, roof, sign, awning and shelf sections. Neighboring panels can support an opening.
- [x] **M6 Building details.** Four distinctive shops with themed displays, awnings, signs and roof ornaments. Cottages have gables, shutters, flower boxes, interior details and breakable seating.
- [x] **M7 Harbor jobs.** A job board with pause and skip, five shuffled activities and four routes each. Escort ducklings, extinguish fires, jump through hoops, run a relay and bowl with beach balls.

- [x] **M8 Bay Threads and local wallets.** A destructible store, three new costumes and 15 individual pieces. Job earnings, purchased clothing and equipped looks save per player slot. Set prices credit owned pieces. Existing free wardrobe choices carry over.

## Browser and local multiplayer improvements

- [x] **P04 Weapon launch.** Each ranged toy fires from the tip of the held model, with aim convergence and close checks at the wrist, along the barrel and against point-blank opponents.
- [x] **P02 / P04 / M1 Recovery.** Probe overhead clearance and let players crawl while pinned or deliberately tumbling. After standing, a short guard prevents an immediate melee hit or grab.
- [x] **P06 Harbor collisions.** Query nearby static scenery using a spatial grid. Verify that the collision pairs and solver order match a full scan, including broken and restored sections.
- [x] **M4 Costumes.** Adventurer and Explorer add ten wearable pieces. Bay Threads now offers five sets and 25 individually priced items.
- [x] **M5 Karts.** Four destructible single-seat vehicles, independent controls, steering, braking, reverse, impact knockback, ejection and recovery.
- [x] **M6 Harbor lighting and weather.** Day, sunset, moonlight, stars, illuminated buildings and rain. Saved controls for automatic or fixed conditions.
- [x] **M7 Taxi and repairs.** Drive a passenger between six rotating stops for an individual fare. Spend shared scrap on a specific cracked or destroyed section.
- [x] **M8 Trophies.** Track all 15 stars, eight job types, match wins, shopping, repairs and driving per local slot. Eight medals with progress and unlock notices.
- [x] **M8 / M9 Browser saves and controls.** JSON export and confirmed single-slot restore with validation. Both keyboard layouts support rebinding, conflict checks, independent resets and updated hints.

## Party games

- [x] Battle Mode replaces the old title menu label and defaults to Smash.

- [x] Independent camera orbit during drags and lifts, with D-pad spins and separate keyboard and touch spin controls.
- [x] Stable spinning lifts for ragdolled opponents with collision masks restored on release.
- [x] Rotate all shuffles the full arena set. Eliminated players follow a survivor with a spectator label.
- [x] Five toy weapons in Tumble Bay, on the pier and on all battle maps, including a single-shot pistol. Pads refill and follow surviving platforms.
- [x] Descending platforms can crush players, sweepers accelerate, and cars launch players on longer roads in Rush Hour.
- [x] Per-player run toggle on keyboard, gamepad and touch. Powered spin throws for rivals and cargo.
- [x] Meteor Shower, Hot Potato, Crown Rush and Smash across all 18 local arenas.
- [x] Mayhem allows players to break arena panels, cover, fixtures, moving hazards and cargo. Restore the arena at round start.
- [x] Cloud platforms in all three game areas. Contact sounds for solid objects and different materials.
- [ ] Tune music levels on speakers, weapon placement and ammo counts, sweeper speed and car launches in a four-player match.
- [ ] Playtest bomb transfer distance, crown steals, cloud escapes and meteor cadence on a four-controller couch setup.

## Tumble Bay expansion

- [x] **M1 / P02 / P03 Traversal.** Roll, slide, vault, climb, hang, grip passing vehicles, stumble and brace into a kneeling recovery. Shove during an overhead lift for an upward launch.
- [x] **M5 Fleet.** Nine more vehicles, two-seat travel, pickup beds, forklift loads, aircraft, bicycle, scooter, boat, hose, damage and service rings. Ten automated cargo trips and passenger handoff.
- [x] **M6 Street life.** Walking residents, traffic lights, cars, buses, thirteen working cottage doors, interiors, a construction wharf and rotating emergency calls.
- [x] **M7 Contracts.** Fish and sell a catch, move a sofa with a second player, operate a fire engine, deliver pizza by scooter, build with a crane, find a lost pup or help at a breakdown.
- [x] **M8 My Bay.** Four houses, four furnishings per address, eight vehicle licenses, job promotions, difficulty and pay scaling, collectible equipment and two rare outfits. Backups preserve job levels and purchases.
- [x] **Battle Mode.** CPU opponents with three skill levels, 2v2 pairings, match modifiers, new weapons and extra hazards. Bots check for safe landings and drop targets over water.

## Connected districts and local games

- [x] **M2 / M6 Open world.** Connect Harbor Freight, the funfair, airport, building site and countryside with roads and bridges. Add ten travel stops, two new residences, a freight elevator, conveyor, roller door, containers, wheel, coaster, bumper cars, hangars, farm animals and heavy equipment.
- [x] **M1 / M6 Interaction.** Swim and dive for pearls in the open sea, climb the zip tower, ride the line, pump the rope swing, operate switches and trigger explosive fuel chains. Nearby wood can ignite. Pedestrians flee accidents and the fire hose extinguishes flames.
- [x] **M5 / M7 East island jobs.** Seven more playable contracts cover compaction, patient transport, demolition, towing, harvesting, air mail and animal rescue. The public fleet has 21 vehicles and the career log tracks 22 job types.
- [x] **Local competitions.** Football, basketball, bowling, kart racing, capture the flag, hide and seek, co-op survival and demolition have dedicated layouts, CPU support and scoring. Keep the 18 regular battle arenas in their existing rotations.
- [x] **P03 / P04 / P05 Physical play.** Mass affects carried speed and braking. Add one-grip wrist, head or foot drags, hip toss, tackle, slam, knockdowns from flying rivals and two-player handling of heavy freight.
- [x] **M4 / M8 Local progression.** Name each local slot, pick body shapes and colors, customize vehicle paint, buy bigger homes, add three upgrades, hunt six pearls and unlock four achievement prizes. Preserve version 1 and 2 imports.
- [x] **P06 Browser optimization.** Cull and batch district geometry per camera, simplify distant shapes, sleep parked vehicles and resting cargo with support checks, and compare WebGL pixels before and after damage, shadows and underwater rendering.

## Recommended next playtest

With four local players, start a truck heist, assign a getaway driver and send a teammate to the jail lever. Start a squall and compare a shared view of the docks to four distant neighborhoods. Check frame times and shadows on physical devices. Return to the city after a derby to check saved damage, repairs and business payouts. Try the Giant vs three roles with different players and time a last-second zombie rescue.

Try a four-person survival round, race three laps, then have two players carry warehouse freight while the others ride the coaster and dive for pearls. Check controls and readability on the smallest viewport. Try the sofa carry on two physical controllers. Coordinate a fire crew with a driver and passenger, test hard landings on roofs and check grip release beside a turning bus. Compare early and late levels across all seven contracts. Check CPU difficulty alone and in a mixed 2v2 with a human joining mid-match. Check whether first-time players can find Contracts, Garage and the service rings without help.

Use a browser and local inputs. Try four drivers at once and check how easily a driver can find the duck's destination while another player is doing a delivery. Test parking near a damaged curb, rebuilding a shop entrance, stopping a close-range shot with a wall, crawling out from a low roof and collecting a medal. Compare the preview and a downloaded build by moving a test slot with Player saves. Check rain and moonlight with split-screen and slower phones.

Try all five featured jobs on one device. Compare balances after joining mid-session, buying individual items, finishing sets and reloading. Check the store entrance, prices and controller checkout with four players. Compare solo and four-player dash times, split a flock and take turns refilling at a hydrant. Check that the team can find a ball and aim it at the pins. Have one player carry the parcel while another collects scrap. Break a dock or the Garage forecourt and see whether the team can find the relocated rings. Rebuild, pass the parcel to a partner and try the ferry and shoreline routes. Check the camera inside shops, at the edge of a roof and in four viewports. Test that new players can find their next stop from the map. Keep online play deferred while improving activities in the existing neighborhood.

## Remaining character work

- [ ] **P01 Physical playtest.** Run the manual gates below and record OS, controller mapping, browser, device, frame times and reproduction steps. Fix crashes, lost input and stuck constraints first.
- [ ] **P02 Fall continuity follow-up.** Refine transitions on uneven ground and extend the kneeling recovery to use ground contact. Refine prone and supine get-ups and the transition out from under moving obstacles. Pass 100 repeated falls including platform edges without NaNs, permanent loss of control or leaked bodies.
- [ ] **P03 Balance.** Replace abrupt upright recovery with limited torso drives, support-foot detection, stumble steps and bracing hands. Low impacts should allow a step, medium impacts a roll, high impacts a collapse. Keep the camera independent of body roll. Compare slow-motion footage on stairs, slopes and a moving deck.
- [ ] **P04 Combat polish.** Test swept hand and foot contacts against player shapes. Improve anticipation and readable reactions. Playtest the post-rise guard. Test grip contests. Each swing must strike at most once.
- [ ] **P05 Hands and cargo.** Expand anchored grips to everyday props and vary their grip points. Try mid-air catches and two-handed rotation. Two players should carry a long board through a doorway and release independently. Cover carrier departure, blocked throws and contention in regression tests.
- [ ] **P06 Performance and stack decision.** Profile one and four viewports on named hardware. Target 60 fps at 1080p desktop and 30 fps on a representative phone. Compare Cannon with a small Rapier scene using identical fall, stack and grip tests before any migration. Browser delivery stays the default. Consider Unity URP or Godot only if production needs justify porting. Preserve input and interaction boundaries.

## Longer-term milestones

- [ ] **M1 Traversal and camera** after P02–P05. Improve acceleration, stopping, stair and slope IK, camera damping, obstacle avoidance and sensitivity. Add crouch, physical mantles and balance. Complete an obstacle course by two routes without resets.
- [ ] **M2 Expanded test playground.** Extend the warehouse with drawers, levers, more furniture and vehicle ramps. Add a marked swimming pool with floating props. Keep this map for regression testing. Aim for 8 of 10 new testers grabbing within 30 seconds, 7 scoring in two minutes and 15 minutes of voluntary sandbox play.
- [ ] **M3 LAN and online physics** is deferred. Current play is local only. Split device sampling into tick-stamped commands, assign stable object IDs and make a host authoritative over contested grips. Start with LAN, then sessions, invites, interpolation, local prediction and reconciliation. Test disconnect and reconnect with 100 ms RTT and 2% loss. After 50 contested grabs, no duplicate cargo or persistent grips.
- [ ] **M4 Character art extensions.** Consider a skinned model and shared skeleton in Blender. Preserve the dot eyes and single mouth stroke. Explore hair, cloth normals, seams, soft shadows, goggles and gloves. Check all sets in a deep crouch, overhead carry and fall.
- [ ] **M5 Vehicles.** Consider suspension, working vehicle doors, a trunk, skateboard and motorcycle. Validate pilot swaps, exterior grabs and ejection with four local players.
- [ ] **M6 Neighborhood expansion.** Expand the new home interiors and add more emergency services. Explore streaming and persistent props. Measure stalls before adding districts.
- [ ] **M7 Jobs.** Extend parcel delivery with a buoy from a shed to a ferry and rescue station. Support unloading, loss recovery, optional hints and abandonment. Expand firefighting and rescue with larger incidents. Explore cooking and warehouse work. Keep free play available throughout.
- [ ] **M8 Progression extensions.** Playtest the reward pace across shared saves. Leave cloud sync deferred. Check upgrades and restores as the save format changes.
- [ ] **M9 Release.** Expand districts only after performance and synchronization checks. Expand accessibility, onboarding, QA, localization and browser release packaging. Investigate gamepad remapping. Verify offline and hosted builds, migration, privacy and rollback.

## Manual gates for every multiplayer release

1. Join four real controllers with Start, including one after keyboard movement. Check independent cameras, pause, release and slot colors. Unplug the first pad mid-grip and join again with a different pad.
2. With both control layouts on one keyboard, check simultaneous movement and grip keys for rollover. Repeat in portrait and landscape with touch plus a pad.
3. Approach from front and rear. Try each punch, a rapid follow-up, a kick and a shove. Check missed attacks, repeated falls and floor contact at low frame rates.
4. Use one grip to drag, then lift, drop and throw. Escape with three jump taps. Have two players lift a third and disconnect each participant in turn. Verify no stranded player or stale attachment.
5. Toss a ball through the hoop, fall into the sea and climb both platforms. Check reset and score behavior. Record actual results separately from automated test output.

### Feedback pass
- [x] Overhead lift and camera framing, tangential spin releases, two-grip lift controls, controller face-button attacks, score display and water / hit / landing / scoring effects.
- [ ] Verify right-stick orbit during a two-trigger lift, D-pad spins and release timing on physical controllers. Check simultaneous swipe and spin on touch screens and four-player performance during simultaneous splashes.

## Six local browser milestones following 835ba2a

- [x] **Phase 1 · Living city.** Added daily routines, collisions, ambulance and fire calls, police pursuits, dynamic incidents and gradual construction repairs.

- [x] **Phase 2 · Physical damage and gear.** Added vehicle damage and moving grabs, grappling, parachutes, rope winches, support-based collapse and blast fragments that damage nearby objects.

- [x] **Phase 3 · Heists and jail.** Added bank and armored truck heists, private coupe theft, co-op roles, police searchlights, wanted levels and multiple jail escapes.

- [x] **Phase 4 · Homes, businesses and professions.** Added furnished apartments, businesses with repair-dependent income, personal vehicle upgrades, four profession unlocks and a shared local world save.

- [x] **Phase 5 · Sixteen local games.** Doubled the local picker to 16 games with downhill cart racing, vehicle derby, King of the hill, Floor is lava, Tug of war, Dodgeball, Giant vs three and co-op Zombie survival.

- [x] **Phase 6 · Character, scenery and controller polish.** Added planted idle feet, turning and jumping poses, smoother ragdoll transitions, themed interiors, moving sunlight, weather effects, more efficient four-player rendering and controller navigation including an on-screen keyboard.

## Open-world expansion after 50373b3

Keep the existing browser build, local play for one to four players and the original city. Verify each phase in the game before starting the next. Record checks in PROGRESS.md and sync the standalone build with its source at each checkpoint.

- [x] **1. Expand the world.** Connect winding mountain roads, cliffs and caves, farmland, forests and rivers, downtown skyscrapers with working elevators, an airport with flyable passenger planes, a container port with ships and cranes, and hidden tunnels and sewers. Make buildings enterable. Check walking, driving, flight, travel and recovery with four players.
- [x] **2. Physical interactions.** Operate doors, drawers, switches and machinery. Pick up furniture and everyday objects. Add suspension, working trunks, detachable parts, swimming with waves and buoyancy, fire spreading between buildings, electrical circuits with outages, and player-built structures. Check damage, release, ownership and rebuild.
- [x] **3. Residents.** Give NPCs reactions, memories, friendships, rivalries, families and populated homes. Let players grab, rescue and carry them. Make public transport usable and add working restaurants, hospitals, supermarkets and entertainment venues. Check a full day and a rescue.
- [x] **4. Careers and adventures.** Give firefighters, police officers, paramedics, pilots, construction workers, farmers, mechanics, fishermen, criminals and delivery drivers distinct equipment, progression and increasingly demanding missions. Connect roles in multi-stage emergencies such as a train derailment. Test solo and cooperative completion, failure and saves.
- [x] **5. Local competitions.** Add train robbery, sumo, monster truck racing, capture the chicken, explosive hot potato, destruction competitions, pirate ship battles, prison escape, avalanche survival and randomized physics challenges. Add tournaments with cumulative scores and configurable rules. Check each venue, player counts, scoring and rematches.
- [x] **6. Presentation and performance.** Improve character expression, grabbing, climbing, balance, vehicle handling, scenery, vegetation, water, reflections, weather, cameras and the split-screen HUD. Profile one and four views, optimize and run browser regression tests. Track physical hardware testing separately.

## Local basketball

- [x] **M4 · Timed shooting.** Hold Shoot and time the release by distance with no visible power meter. Feedback appears after release. Early and late releases change ball flight. Players can collect rebounds. CPU shooters use the same timing and flight rules.

## Countryside expansion after 7739558

- [x] **M6 · Terrain and settlement scale.** Expanded playable ground to about 15.3 times the former area. Eight regions surround Tumble Bay with continuous slopes, 106 country cottages spaced at least 32 m apart center to center, four causeways, two winding road loops and a tidal channel with two river crossings. Added regional travel and map views, slope-aware movement and vehicles, localized excavation and shared saves.

- [x] **M5 · Regional vehicles.** Park an accessible two-seater at each of the eight countryside travel stops. Show the closest parked vehicle and its distance on the Travel menu and preserve dedicated eastern job vehicles.

## Tumble Bay city and ocean expansion

- [x] **M6 · City scale and travel.** Retain the waterfront, connect four street grids, reach 10.37 times the original central area before Orchard Plaza and add City and Ocean charts. Provide four district stops and Bluewater Pier for one seat or the whole party.
- [x] **M6 · Usable interiors.** Build the original 22 furnished district buildings with ten walkable second floors. Enlarge the older shops and cottages. Give the countryside houses separate bedrooms. Add parks, public vehicles and two full supermarkets with eight groceries, individual baskets and working tills.
- [x] **M6 · City life.** Add 34 residents, shifts, errands, household visits, 23 commuter vehicles, 16 signal-controlled intersections, signed crossings, outages and two more clinic rescue destinations.
- [x] **M5 / M6 · Open ocean.** Expand the water area about tenfold, cross all four seams with riders and freight, find six traveling ships, board for cooperative challenges and race a dolphin. Support two offshore speedboats and dock returns.
- [ ] **Device checks.** Measure frame times and memory in four-way split screen with players in separate districts and offshore. Check boarding and staircase cameras with physical controllers.

## Neighborhood life and driving after 89e54fb

Track the physical layout in the [city plan](CITY_PLAN.md) and the driving model in [Motion](Motion.md).

- [x] **M6 · Orchard Plaza.** Opened Harvest Hall east of Market Heights. The city has 23 large buildings, three supermarkets and 28 travel destinations across all regions. The new store has 32 products, four checkout lanes, shoppers, clerks, a café area and parking.
- [x] **M6 · Households.** Furnished 137 homes including 106 countryside cottages. Added hosts, hobby conversations, evening reading, return greetings, milk and cookies for local visitors and indoor camera framing.
- [x] **M6 · Playgrounds.** Built paired swings and four-seat roundabouts in West End, South Beach and Orchard Plaza. Hold forward or back for repeated 360° loops on the seats or warehouse rope swing. Riders can spin together on the roundabout and jump off with momentum.
- [x] **M5 / M4 · Driving.** Shared tire response between road vehicles and racing karts. Added progressive steering, yaw response, surface grip, handbrake slides and motor feedback. Retained jobs, tuning and multiplayer controls.
- [ ] **Hardware playtest.** Compare grip and countersteering with physical triggers and touch. Check camera clearance in tight rooms and playground legibility in four-way split screen.

## Travel, flight and first-person play after 5c9114a

- [x] **M6 · Clear facades and routes.** Fix flickering at overlapping building corners and give Summit Road an onward connection.
- [x] **M6 · Rail.** Extend the harbor rail line around Tumble Bay with working trains and stops. Preserve the derailment career.
- [x] **M5 · Flight.** Give planes forward takeoff, banked turns, pilot-controlled altitude, speed and approach. Improve helicopter control.
- [x] **M4 · First person.** Give local players a camera toggle and aimed gunplay across existing modes, plus dedicated shooting games.

- [ ] **Playtest.** Compare cockpit pitch and bank, braking distances and stall recovery with a physical controller. Check sight alignment on phone screens, station access in a four-player session and facade flicker on device GPUs.

- [x] Reduced split-screen harbor draw submissions and repeated minimap, shadow and repair work. See the latest measurements in PROGRESS.md.
- [x] **M9 · Open World performance.** Reduce unused physics checks, scale solo resolution under sustained load, limit shadow and radar refresh and simplify distant geometry in Chromium.
- [x] **M9 · Open World frame time.** Remove empty scene nodes, skip hidden box faces and separate off-camera shadow casters. Narrow searches for collisions, construction, explosions and traffic. Reuse unchanged structural surveys and track damaged pieces for crews, repairs and saves. Preserve visual settings and simulation frequency.
- [ ] **Device checks.** Compare Chrome frame times on a hardware GPU in solo and four-way Open World. Try concurrent wardrobe changes with four physical controllers, including a disconnect, and playtest unaided basketball timing.

## On-foot movement and local games after 0f39f75

- [x] **M4 · Dash.** Add a directional ground dash with per-player recharge, remappable keys, pad and touch controls. Respect walls, knockdowns and seated activities.
- [x] **M4 · Bubble Lanes.** Increase ball mass tenfold, retain launch speed, give pins tipping contacts and verify visible falls, pin scatter and rack resets.
- [x] **M4 · Giant vs three.** Keep both arms anchored between physics ticks and repeated render frames while moving or attacking.
- [x] **M4 · Tug of war.** Keep the original rhythm game and add rapid taps, ordered sequences, one or two stick rotations, and aim plus confirmation. Allow mixed or fixed challenges with individual prompts.
- [ ] **Device checks.** Compare dash and stick response on physical pads, keyboard rollover on two shared layouts and simultaneous thumb circles on a phone. Check the tug difficulty and bowling feel with four people.

## Vehicle access and camera after b5febcb

- [x] **M5 · Vehicle exits.** Make Interact release a driver or passenger while moving, offshore or airborne. Keep assisted landing, ship boarding and bus stop requests accessible.
- [x] **M5 · Helicopter controls.** Use RT alone for takeoff and climb. Support the same input on keyboard and touch, hover on release and prevent an unintended relaunch after landing.
- [x] **M6 · Harbor parking.** Spread seven vehicles across nearby districts, keep the first taxi and work vehicles accessible and list nearby public rides in Harbor travel. See [the parking table](CITY_PLAN.md#harbor-parking).
- [x] **M4 · Camera.** Start third-person views one metre farther back. Retain manual zoom, wall clearance, speed pullback and first-person aim.
- [ ] **Device checks.** Try RT takeoff and pilot handoff on physical controllers and the additional boat and flight job actions on a phone. Compare the new framing on a four-way split screen.

## Battle presets after ce748a5

- [x] **M4 · Standard and Mayhem.** Default to Standard with small breakables and no mallets. Offer destructive rounds, mallets and stronger throws in Mayhem. Keep all six rules and 18 arenas available in both presets. Leave free play and Local Games unchanged.
- [x] **M4 · Arena size.** Expand the 14 smaller maps by 40–60% in playable area. Check all starts, drop targets and active hazards.
- [x] **M4 · Ring-outs.** Keep normal Standard throws near the center survivable, reward spin and allow a grip and Jump recovery near an edge.
- [x] **M4 · Cloud escapes.** Make clouds immune to attacks in both presets. Warn after two seconds, drop everyone at three seconds and return eight seconds later once the space is clear.
- [ ] **Playtest.** Compare center and edge ring-outs with two and four human players. Check grip timing after a spin, split-screen cloud warnings and the preset picker on physical gamepads and phones.

## Rendering and simulation performance after dc2dc81

- [x] **M4 · Local play.** Share pose preparation across cameras, skip inactive modes and batch compatible arena, pier and character geometry. Check lighting, damage, clothing and shadow passes.
- [x] **M5 · City views.** Give each camera its own scenery buffers and cull groups of cells against both the eye and the sun. Verify camera changes, underwater play, damage and rebuilding.
- [x] **M5 · World simulation.** Reduce placement, collision and demolition work. Preserve contact order, terrain, roads, fire spread, rainfall and map details.
- [x] **Benchmark.** Compare a seeded route across Open World, Practice Pier and Battle Mode. Keep the 90 Hz step, visibility, pixel ratios and shadows unchanged.
- [ ] **10× target and device checks.** Measure end-to-end frame times, long frames and GPU memory on a hardware Chrome GPU and a phone. Include four players at the market, a storm, a large collapse and travel back to an arena. Individual operations exceeded 10× here. The whole-game target remains open.

## Open World follow-up after e671ac9

- [x] **M5 · City memory.** Keep compact static cell data, reuse rigid models and avoid repeated simplification of the same geometry. Measure memory after entering Open World.
- [x] **M5 · Camera turns.** Avoid uploading unchanged scenery prefixes. Share sunlight tests across local views and reject distant ground and grass together. Verify visibility after off-screen edits.
- [x] **M5 · Minimap.** Cache roof colors and damage gaps, skip distant railway drawing and handle broken ship decks without floor records.
- [ ] **Device checks.** Compare hardware frame times and memory over a long driving session with all four cameras moving. Check fresh shadows and reuse on wet roads, approaches to the supermarket and rebuilding damaged countryside.

## Camera and simulation work after 38282d4

- [x] **M5 · Open World.** Skip the parts of unseen models until a camera or the sun needs them. Compare single and split views with individual mesh culling.
- [x] **M4 · Battle Mode and Practice Pier.** Send only the active scenery matrices to WebGL. Check shadows and camera changes against the original images.
- [x] **M5 · Traffic.** Reuse the braking index while objects stay in the same bands. Check that moving obstacles, pedestrian reactions and character poses still agree with the prior simulation.
- [ ] **Device checks.** Measure frame pacing and graphics memory on hardware during four-player camera turns, first-person switches and a return to Battle Mode after demolition. Continue the 10× target and phone checks above.

## Four-player Open World after cd805d7

- [x] **M5 · Shared scenery.** Share static box data across cameras and keep per-view lists of indices. Recheck color, depth, camera changes, damage and repair.
- [x] **M5 · Camera work.** Reuse fixed signals, walls and rigid track sections. Keep stationary views current as teammates move and change the world.
- [x] **M5 · Simulation.** Reduce wheel and broadphase checks. Verify four-player motion, contacts, vehicle grip and support at seams.
- [x] **M4 · HUD and maps.** Avoid repeated style changes and label setup in split views. Compare the minimaps before and after damage and restoration.
- [ ] **Device checks.** Measure hardware frame pacing and texture memory during four-player driving on desktop Chrome and a phone, including the first city load, a wet night, demolition and a return to the title. Check the original whole-game speed target separately.

## Four-player frame rate after 5846706

- [x] **M5 · Full rendering.** Measure completed WebGL frames with all four cameras moving, both downtown and across the island. Track FPS, median frame time and slow frames.
- [x] **M5 · Static scenery.** Draw groups of 16 boxes per instance. Preserve original order, color and independent sunlight coverage.
- [x] **M5 · Water and terrain.** Trim off-camera strips per viewport. Verify stretched waves, excavation, repairs and underwater views with image comparisons.
- [ ] **Hardware follow-up.** Repeat the paired full-render benchmark on a hardware Chrome GPU and check sustained play on a phone. Record frame pacing through rainy downtown driving and major destruction. Keep the 10× whole-game target open.

## Four-player frame pacing after bd03fff

- [x] **M5 · Slow frames.** Record the slowest frames, 95th percentile, median and shadow refresh costs on paired routes. Include the shadow map in the pixel comparison.
- [x] **M5 · Dense streets.** Cull window panes for each camera. Reuse matching model vertices and shadow corners. Check glass after demolition, vehicle dents, paint and multi-camera reuse.
- [x] **M5 · Simulation.** Index contacts once per vehicle update. Keep the physics clock and collision order unchanged.
- [x] **M4 · Periodic work.** Skip unchanged world serialization and shorten the synchronous part of music changes. Verify retries on storage failure and audio fallback support.
- [ ] **Sustained play.** Measure slow frames on desktop and phone GPUs in the city, after a large collapse, during a music transition, and while changing weather. Keep frame pacing open until device results confirm it.

## Four-player shadows and waterfront boxing

- [x] **M5 · Sun updates.** Filter individual scenery and prop instances against the active light frustum, preserve off-camera casters and reuse unchanged lists. Give each camera a compact list of visible scenery. Compare four views, all radars and full shadow maps with the original renderer.
- [x] **M6 · Boxing.** Add destructible boxing piers at West Dock and the Funfair, a solo punch drill and two independent local bouts with ringside scores.
- [ ] **Device checks.** Measure frame pacing during sun updates with a hardware GPU in Chrome and on a phone. Check the touch prompts and default angle with two simultaneous bouts and after a ring collapses.

## Downtown frame pacing and release

- [x] **M5 · Downtown testing.** Add a four-camera route at the Downtown travel stop with Skyline and Prism in view. Keep the central harbor benchmark separate. Include tower damage, rain and rebuilding in pixel comparisons.
- [x] **Downtown drain exit.** Keep the northern hatch clear of the rail ramp when climbing out. Test street height and return access.
- [x] **M5 · Map updates.** Reuse the rail paths and skip offscreen roof panels, damaged ground and icons while preserving layer order.
- [ ] **Sustained play.** Check frame intervals in hardware Chrome while four players drive, use lifts and damage both towers. Include mobile and keep image quality settings unchanged.
- [x] **M5 · Downtown rendering.** Accept fully visible cells together, test edge pieces individually and exclude moving shadow-only props from the first camera’s color pass. Preserve the shared depth map across all four cameras.
- [x] **Release.** Publish the tracked standalone build on GitHub Pages from GitHub Actions when the build changes on main.

## Surface quality

- [x] Remove competing painted faces on Open World buildings, streets, railways, bridges and props. Check street coverage, station clearance and exposed trim joints.
- [x] Check Battle Mode, local games and Practice Pier for overlapping faces. Join segmented racing barriers and test the joins and lane edges.
- [ ] Check distant surfaces on physical mobile and desktop GPUs while circling damaged buildings, track bends and bridge panels.
- [x] Align the Summit Road and Ridge Bridge driving surfaces at each slope transition. Hide buried tile sides while the pavement is intact and check the newly exposed cut after damage.
- [x] Rename the game to Wobble Bois and retain old saves and Pages links. Keep Tumble Bay as the neighborhood name.

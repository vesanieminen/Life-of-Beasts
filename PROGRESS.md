# Development log

## Baseline at 7f785a8

The public Tumble Bay prototype includes local play for up to four people, six scored arenas, three XL minimaps, Practice Pier, directional flips, articulated falls, cooperative carrying, spin throws, a solid hoop and crate knockdowns. See HANDOFF.md for build steps and ROADMAP.md for open work.

## Combat and grip update after 7f785a8

- Requested a 1.5 second cooldown, lifting by holding both grips, faster fighting-game attacks, combos and durable progress tracking. AGENTS.md sets the ongoing handoff convention.
- Replaced separate lift inputs on every device. One hand drags, two lift. Both carriers need both grips for a team lift. A 100 ms allowance preserves spin throws when fingers release slightly apart. Mobile Cross takes the old Lift slot.
- Applied cooldown to the carrier and protection to the freed player to prevent immediate handoffs between opponents. Three jumps still break free. Chose a four-second continuous hold cap to prevent indefinite restraint. Adding a carrier does not restart this timer. Props and climbing stay independent.
- Punch, kick and push startup settings are 67, 133 and 100 ms. combat.js uses a 170 ms input buffer, a 390 ms same-target chain window, short attacker-only impact pauses and stronger finishers. Two punches set up a third punch, kick or shove. The first punches have reduced knockback so follow-ups can reach. gait.js handles poses. Other players continue simulating during impacts.
- Built the standalone HTML and passed npm test with Chromium. local.cjs covers the cooldown boundary, timeout and rearming, escape protection against another carrier, lowering, both spin directions, combo branches, missed punches and controller inputs.
- Next playtest on physical controllers and phones. Check tap rhythm, feedback, split-screen readability, trigger release timing and the four-second hold limit. P04 remains open for swept strike collision, obstacle checks and simultaneous hit fairness. The current reach cone still allows hits through thin geometry.
- node devices.cjs and node audio-test.cjs passed with simulated touch, controller, keyboard, pause, audio decode, attack playback, mute and settings.
- Published [0fd82ee](https://github.com/vesanieminen/Life-of-Beasts/commit/0fd82eebf1ec619e4efaeb6094d00154ad530933) to [Tumble Bay](https://tumble-bay-practice-pier.vesa-nieminen.chatgpt.site). Sites confirmed version appgprj_6b2fc99b312481918955cddbfb53f2b3~appgver_df04523522c0819188f3815141366b6e succeeded.

## Object strikes, expressions and player landings after afa427c

Requested kicks, pushes and other attacks against objects, contextual faces with a happy jump, and no jumping on players. Chose nearest eligible target per swing, excluding held props. Kicks loft, shoves stay low and punches spin. Loose balls accelerate more than crates. Faces show calm, joy, focus, pain or surprise. Players slide off each other without recharging jump. Carries remain separate.

npm run build and npm test passed including both fists, kick and push against both props, calm/focus/jump expressions and a centered player landing with attempted jump. Next verify expression readability on small screens and tune strikes on physical pads. Cone targeting still needs obstacle checks.
node devices.cjs and node audio-test.cjs passed for simulated input, pause, playback and settings. Published Git revision 2ef8f9d31501e5fb6a33fbfda675962eb70915b6. Sites confirmed appgprj_6b2fc99b312481918955cddbfb53f2b3~appgver_7d3e9c277bd8819184d87a51c6d6f916 succeeded.

## Carry and landing fixes after 7b1a694

Requested a fix for flying after lifting a crate and jumping in XL arenas, plus stronger slide-off between players. Reproduced uncontrolled ascent on Lantern Heights even without jumping (peak 19.25). Removed the second force path from prop joints, disabled collision only with each carrier during the hold and moved wrist placement into gait.js. The cargo drive still exchanges horizontal momentum. Separated upright characters before full head contact while excluding intentional carries.

local.cjs passed with both grips held through a jump, movement and landing on each XL arena. It checks a normal jump peak, grounded return with cargo, collision restoration on drop and faster separation after a centered player landing. Next check wrist alignment during tight turns and shared lifts on physical controllers.

## Private playtest of cd93079

The first task was to run Life of Beasts here. Served the checked-in TumbleBay.html unchanged in a private Cloud preview. No gameplay changes, GitHub push or Sites release.

On Debian with Node 24.22.3 and Chromium 156.0.8078.79 using software WebGL, npm ci, npm test (including 100 directional recoveries and four simulated controllers), node devices.cjs and node audio-test.cjs passed. The served file matched the checkout byte for byte. Practice Pier rendered, 2 joined the arrow player and H opened Help without page errors. Physical controllers and phones remain untested.

A separate P04 diagnostic reproduced player-order bias on simultaneous left punches at 1.2 units. Reversing the player array flipped the winner. At x = 1.27 with players 0.68 units either side of the hoop post at z = -6, both punches, kick, shove and a grip reached through it.

## Next focus and repository upkeep

The owner asked for a recommendation and for GitHub to stay up to date. Added the standing sync and verification instructions to AGENTS.md. Recommended P04b because both issues affect who wins a close exchange. Letting two valid simultaneous hits land together is a proposed design choice.

Saved the diagnostic in `playground/local.cjs`. With `node local.cjs --probe-combat`, only P2 was hit when P1 went first and only P1 was hit in the reverse order. All five actions connected both on open decking and through the post. `npm test` passed again, including 100 recoveries, simulated multiplayer, combos, grip cleanup and XL crate jumps. The diagnostic reports observations separately from those assertions.

No runtime, bundle or public release changes. The next step is to fix P04b and make both scenarios required checks, then playtest on physical controllers and phones.

## P04b, menus and the first open neighborhood after e247a21

The owner requested fair simultaneous punches, obstacle blocking, a proper menu, local multiplayer only, a start on open-world gameplay, a GitHub update and a playable Cloud preview. M3 networking is deferred. Chose a compact harbor district and an optional delivery loop so exploration, carrying and local co-op work together in one space.

- Combat now records player impacts before applying interruptions. Two valid same-tick punches trade. For several hits on one target, the strongest launch wins and slot breaks a tie. A center-to-center ray checks solid scenery and intervening cargo for attacks and grips on players or props. Decorative meshes have no effect. Full swept hand and foot collision remains future work.
- The title offers Open World, Practice Pier and Local Matches. Added a player roster, pause, controls, sound, shadows and camera speed settings. The title scene uses a copy of the game character. Existing gamepad and keyboard layouts still work.
- Added Tumble Bay with storefronts and clerks, streets, rooftops, four trampolines, beach, lighthouse bridge and a scheduled ferry. Players share 15 collectible stars and a repeatable six-stop parcel route. Chose 25 coins per delivery and session-only scores. The harbor map shows players and destinations. Lost cargo can be recalled, and the water returns it automatically. The ferry waits five seconds and travels nine seconds per crossing.
- Next playtest the whole parcel circuit with physical controllers and phones, including exchanging the parcel, jumping onto roofs and riding the ferry under load. Verify camera clearance inside the shops. Check frame costs in four views before enlarging the neighborhood. Game saves, online play and player-driven vehicles remain outside this build.

Verified on Debian 13, Node 24.22.3 and Chromium 156.0.8078.79 using software WebGL. A clean npm ci, npm run build and npm test passed, including 100 recoveries, four simulated controllers, combos, XL jumps, first delivery, a star, parcel recovery, carrier departure, ferry crossing with a passenger and a loose crate, trampoline, water respawn and repeated map changes. node local.cjs --probe-combat showed both players hit in both orders, all five moves connecting in the open and none through the post. Earlier punches interrupted kicks and the wall blocked cargo kicks and grabs. node menu-test.cjs, node devices.cjs and node audio-test.cjs passed with simulated inputs. Checked title, neighborhood and pause rendering in the private preview. The served HTML matched the generated file byte for byte. The public Sites build was left unchanged.

## Local Matches expansion after 8493ae4

The owner requested many more versus maps, crates falling from the sky on suitable maps including Beacon Spin, slightly faster movement, varied starts farther from the center and symmetrical four-player starts.

- Expanded the roster from 6 to 18 arenas. Added containers, paired sweepers, terraces, moving pontoons, crossing traffic, flooding causeways, pinball bumpers, conveyors, trampolines, ice, ships and a fourth XL rooftop map. The picker previews the actual layout and shows a tip and cargo badge. Rotate new starts at Cargo Clash so players can try the additions immediately. Rotate all and fixed arenas remain available.
- Chose 8% faster walking and sprinting across all modes, with the original jump impulse. Added 60 formations on fixed decks, islands, bridges and roofs. Each arena avoids its last formation. Shuffled seats face inward, with opposite pairs for duels and mirrored equal-height starts for four. Adjusted Lantern Heights starts after checking visibility under the gates.
- Chose ten maps with clear landing zones for falling crates. A flashing mark and bell warn players for 1.25 seconds before release from nine meters up. A direct hit can knock a player down. The three-crate pool protects held, nearby and moving crates. The original XL decks keep their existing starting cargo. Fixed oscillator scheduling after the first live bell exposed an exception in Web Audio.
- Updated the old XL lift test to stage its original route on the central deck after verifying a randomized start. Added independent coverage for all formation heights, spacing, footing, symmetry, facing, both rotations, duels, trios, walking, sprinting, bumpers, conveyors, trampolines, warning timing, crate impact, gripping, recycling, water and map changes.

Verified on Debian 13, Node 24.22.3 and Chromium 156.0.8078.79 using software WebGL. A clean npm ci, npm run build and npm test passed. The run covered all 18 arenas, 60 four-player formations, 10 drop arenas, 100 recoveries, simulated multiplayer, simultaneous punches, obstacle blocking, cargo, match rules and the harbor route checks. node menu-test.cjs passed with arena previews, a live Beacon Spin warning, gamepad menus, settings and mode changes. node devices.cjs and node audio-test.cjs passed. Visually reviewed all 18 arena previews, portrait and landscape layouts, split-screen starts and the Beacon Spin warning. The generated TumbleBay.html matched the private preview byte for byte. Public Sites remains unchanged.

Next, playtest on physical controllers and phones. Check four-view performance on Skyline Rush, the crate cadence during close fights and whether the longer opening distances work well with the new movement speed.

## Party games, destructible arenas and power throws after 780ed91

The owner asked for a run toggle, much wilder local games, destructibility, jumpable clouds, extra power when spinning before a throw and more character impact sounds. The destruction scope is the playable solids and loose cargo in Local Matches. The harbor and practice structures and distant scenery remain intact. All three areas have physical cloud platforms.

- Added Meteor Shower as the default across the 18 arenas, Hot Potato, Crown Rush and Smash. Chose a 1.85-second meteor warning, a transferable 14-second bomb with a one-second tag lock and 12 cumulative seconds to win with the crown. Last survivor scoring still works in all modes.
- Split large flat decks into panels. Kicks without an opponent can crack the floor. Strikes, hard collisions and explosions break terrain, clouds, obstacles, machines and crates, launching visual debris. Damage resolves after the physics step so simultaneous actions see the same geometry. Rounds restore bodies, visuals, objectives and hazards. Crate drops check for a surviving landing surface.
- Added per-seat toggles for Shift, L3 and the touch Run button. A fast sustained spin boosts the speed and height of a throw, including cargo. The old tangential release remains available. Added a power indicator and wind effects.
- Generated an original effects reel with Sound. Edited, normalized and encoded seven short effects for heavy hits, metal, wood, ice, explosions, clouds and power throws. The existing effects volume and mute controls apply. Contact feedback uses closing speed, including moving sweeper tips, with a cooldown per source. Updated controls, player guide, handoff and backlog.
- The all-preview check exposed inactive maps left visible behind a match. Fixed visibility and added regression coverage. Limited render resolution and shadow cost under software WebGL. The full motion suite also caught a missing stereo position during water entry after the impact refactor. Restored splash panning.

Verified on Debian 13, Node 24.22.3 and Chromium 156.0.8078.79 using software WebGL. npm ci, npm run build and npm test passed after fixes. Tests covered all 18 arena layouts and their destruction and restoration, 60 four-player formations, 10 drop arenas, cloud landing and dispersal, real wall contact and sound cooldown, the meteor crater, bomb transfer and elimination, crown theft and victory, keyboard toggles, all previous combat and harbor checks and 100 recoveries. Measured horizontal launch speeds in m/s for straight, left-spin and right-spin throws of 6.6, 16.8 and 17.2 for opponents and 13.0, 23.3 and 23.3 for crates.

node menu-test.cjs passed with all 18 previews, rule selection, the Beacon Spin warning and mode changes. node devices.cjs passed with simulated touch, L3, pause and keyboard input. node audio-test.cjs passed with all 14 clips decoded, surf, attack, mute and settings. Reviewed four-view captures of all three party variants and the phone controls. The private preview matched the generated HTML byte for byte. Public Sites remains unchanged.

Next, play on physical gamepads and phones. Check four-view frame rates, material levels on speakers, tag distance, crown transfers and the meteor warning during busy fights. No physical device testing in this session.

## Soundtrack, weapon pickups and battle fixes after 9fe8806

The owner asked for at least three cartoon songs with independent mute and volume, stable ragdoll pickups, clearer spectator text, random Rotate all maps, weapons including single-shot pistols, crushing platforms, accelerating spinners and harder car hits on longer roads.

- Generated and reviewed three original instrumentals with Sound. Boardwalk Bounce runs 48 seconds, Whirlwind Swing 48 and Skyline Surf 50. Trimmed, leveled and encoded the stereo MP3s for the standalone build. The playlist advances automatically. Added the current title, next track, volume and music-only mute in Settings. Chose a 35% starting level to leave room for impacts and preserved existing sound preferences.
- Reproduced a spinning two-grip pickup that lifted the carrier above five meters and the opponent to 7.44 meters. Excluded active carriers from the held player's collision mask across the torso, articulated limbs and proxies. Restore contact on release or handoff. The arena and other players remain solid.
- Eliminated seats follow a survivor immediately. Gold on navy labels identify the spectator and the person they follow. Rotate all draws from a shuffled set of 18, avoiding immediate repeats across sets. Rotate new and fixed maps retain their behavior.
- Added a one-shot pop pistol and sky rocket, six-use bubble blower, three-use boxing glove and three-use mallet. Each pad refills in nine seconds if the support survives. Chose five pickups per battle and fixed practice locations. Left deliveries weapon-free. T, K, controller X and touch Use share the throw input. Carrying takes priority. Added remaining uses, XL minimap diamonds, cover checks, physical knockback, scenery damage and crown steals.
- Descending underside contact eliminates a player. Top riders stay safe. All 11 sweepers accelerate for the first 65 seconds and then hold speed so unlimited rounds remain playable. Doubled both Rush Hour roads to 36 meters. Moving front impacts launch the player in the direction of traffic and release grips. Kept the roofs jumpable.

Verified on Debian 13, Node 24.22.3 and Chromium 156.0.8078.79 using software WebGL. npm ci, npm run build, npm test, node menu-test.cjs, node devices.cjs and node audio-test.cjs passed. The full suite includes 100 directional recoveries, all 60 four-player formations, two cycles of both rotations, spectator labels and reset, previous party, harbor and combat checks, plus node local.cjs --battle. The focused run covered spinning lifts in both directions, release masks, 90 pads, 11 spinners, safe roof and platform contacts, crushing, vehicle launch, all five weapon hits, ammo, cover, pad refill and teardown.

Additional browser probes checked 24 combinations of ragdoll orientation, grip and spin for 320 ticks each. All kept the carrier below one meter and the opponent below 3.3 meters. A direct car hit produced 17.5 m/s horizontal launch speed. Staging a player on each pad for six four-player starts on each map produced 540 successful pickups. Reviewed the phone and desktop settings, shuffled selection, Rush Hour, in-hand pistol and four spectator and player views. A repeat audio run exposed a race between displaying the default title and decoding playback. Show a loading state until ready and wait for the real source in the test. Two final audio runs passed with 14 effects and ambience clips, all three songs, playlist wrap, pause, independent volume and mute, and reload persistence.

The private preview served the exact rebuilt TumbleBay.html. Public Sites remains unchanged. Next, try physical controllers and phone speakers with four people. Check weapon balance, traffic launches near the road ends and music against busy combat. No physical device testing in this session.

## Independent camera during lifts after f7b9d92

The owner reported that lifting and rotating the camera still failed and specified that the right stick should continue to rotate the camera. The earlier ragdoll test had checked the heights of both players during a spin but never measured the camera direction. A simulated right stick held right for 60 physics ticks turned the empty-handed camera 1.8 radians. During a lift it turned the camera zero radians and the carrier 5.33 radians, fully charging the throw.

- Restored both axes of right-stick camera control at the selected sensitivity during drags, lifts and throws. Mouse drag, touch swipe and P2 comma/period now orbit the camera throughout a carry too.
- Chose D-pad left/right for deliberate gamepad spins so players can look and spin independently. Keyboard players hold Z/X or U/O. P1 can still use Shift + A/D. The touch Jab and Cross buttons become Spin L and Spin R while carrying. Updated the controls guide, carry prompt and docs. Moved the solo pier score away from the prompt at tablet widths.
- Added `node local.cjs --orbit` to exercise simulated gamepad polling and check the camera direction, other viewport, grip, facing, charge, release and spin. Moved previous spin regressions to the D-pad.

Verified with Node 24 and Chromium 156 using software WebGL. npm ci, npm run build, npm test, node menu-test.cjs, node devices.cjs and node audio-test.cjs passed. Horizontal orbit now measured 1.8 radians for empty hands, one grip, overhead lift, ragdoll and crate. Looking alone left the stationary carrier's facing and throw charge unchanged. Both axes worked and the other player's camera stayed independent. After the score layout adjustment, rebuilt and checked a crate lift, right-stick orbit, D-pad windup and X throw on the private preview at 800 × 510. Confirmed the prompt and score no longer overlap. Separate Playwright mouse and emulated touch drags of 210 pixels each turned the camera 1.26 radians while holding a ragdoll. Both could spin and throw afterward.

The private preview matches the standalone build. Public Sites remains unchanged. Next, check the D-pad and trigger combination and camera sensitivity on physical controllers and test touch button placement on a phone. Input devices were simulated in this session.

## Free play demolition and M7 recycling after 7c339b2

The owner wanted everything destructible in Open World and Practice Pier, then further work from the unfinished game design. I chose Garage recycling from M7 to give the team a job that uses what players break. The counts, damage, timers, reward and recovery rules below are tuning choices. Play remains local.

- Registered 622 harbor pieces and 143 pier pieces for damage from strikes, throws, high-speed impacts and weapons. Split the main island, streets, docks, footbridge and pier into panels so players can make holes without losing a whole level. Harbor ground takes three kicks. Wooden decking takes two. A cottage door takes two kicks and players can walk in. Wall supports control the roof and its attachments. Breaking a hoop post disables scoring through the missing rim. Clouds, offshore boats and islands have breakable bodies too. Small trim goes with its parent. Water, sky, collectibles and objective markers remain available.
- Kept the bay's instanced geometry and attached each visible element to a damageable piece. Static scenery pairs are skipped during physics. Collisions, camera obstacles, ledge grips, trampoline bounces, ferry movement and map markers follow surviving pieces. A same-tick test exposed a roof that could stay up if it took minor damage before the final wall broke. Allow the cascade to queue it again.
- Added all five toy pads to Tumble Bay with a rocket and pistol near the start. In both free play areas a rocket burst checks exposed scenery within 3.6 meters. A test shot broke a cottage door and the pavement while leaving a crate behind the door unharmed. Pad availability follows surviving supports.
- Broken balls, crates and the parcel return after six seconds to keep activities available. Respawns use nearby intact ground and restore emergency panels only as needed after a total teardown. Delivery and recycling rings wait until the damage queue is finished before looking for a new spot. Pause → Rebuild area returns players empty-handed, restocks the scene and keeps the team's stars, delivery stop, coins, collected scrap or hoops. R still starts fresh.
- Green nuts drop from wreckage with up to 16 loose pickups. Collect three together and have anyone step into the lime Garage ring for 30 shared coins. Delivery directions take priority while carrying a parcel. Added a map legend, scrap counter, updated objective and help. Adjusted the score and objective placement for narrow displays and touch tablets.
- A follow-up four-player teardown reproduced a pileup when everyone and the six or seven loose objects returned to one surviving panel. Separate incoming bodies by checking dynamic occupancy and using spare corners before restoring more ground. In the repeated test, all four players stood at 0.87 meters after 180 and 800 ticks in each area. All cargo returned safely, using two emergency panels on the pier and three in the harbor. Rebuilding restored the original body counts of 165 and 668 respectively. The four-player case now runs in the demolition test.

Verified on Debian 13, Node 24.22.3 and Chromium 156.0.8078.79 with software WebGL. `npm ci`, `npm run build`, `node local.cjs --demolition`, `npm test`, `node menu-test.cjs`, `node devices.cjs` and `node audio-test.cjs` all passed. The new tests cover four-player teardown and recovery, actual kicks and a rocket shot, a door shielding cargo, a last-wall collapse, scoring with a missing hoop, broken pickup supports, parcel replacement, delivery and star preservation, shared scrap and payment after moving the ring. Existing coverage includes 100 directional recoveries, all 18 arenas, four controller slots, both rotations, independent lift cameras, 14 effects and ambience clips and all three songs.

The private preview matches the rebuilt standalone file byte for byte. Verified preview launch, the harbor map at desktop and phone widths, a three-kick hole and scrap drop on the promenade, pause, rebuild and switching to the pier. Public Sites remains unchanged. Controllers and touch were simulated. Next, try both jobs with four people on real devices, check frame times during simultaneous collapses, and test whether the team can find the relocated rings. Individual structure repairs and persistent progress remain open.

## M7 rotating jobs, M6 building details and Battle Mode after bf5986d

The owner wanted ongoing job variety, more detailed buildings, Battle Mode as the menu name and Smash selected by default. I kept multiplayer local and chose five new cooperative activities alongside the original two jobs. The layouts, controls, payouts and bonus times are design choices for playtesting.

- Added a shared job board to the harbor map. Tab, D-pad up or the Jobs button opens the map, current route, instructions, reward and progress. New sessions and completions start a featured job automatically. Shuffle all five types before refilling, with each type drawing from four distinct layouts and no immediate repeat across shuffles. Next job skips without payment. Pause jobs hides the objectives and freezes the current job while leaving exploration, delivery and recycling open.
- Duck patrol lets each player lead a separate group back to the large duck. Falling in the water separates the followers. Bucket brigade gives each player two sprays per refill, so the third fire needs a refill or a partner. Sky hoops uses jump height, Harbor dash offers a timed five-gate relay and Beach bowling uses loose rolling or thrown balls. Chose shared payouts of 30–45 coins per job, with a 15-coin time bonus for the relay. Job markers relocate after ground loss. Rebuild keeps completed steps and coins.
- Preserved the first parcel run to Rescue as an introduction. Shuffle nine destinations after that and offer 10 extra coins on every second trip for finishing within 20 seconds of pickup. Late trips still earn 25. Recycling starts at the Garage then rotates among four locations. The carrier keeps priority for directions. Starting another job while holding three scrap lets players defer recycling.
- Gave the shops different displays, signs, stock, awnings and rooftop ornaments, including lifebuoys at Rescue and surfboards at the Surf Club. Added cottage gables, shutters, flower boxes, rugs, framed sailboats and breakable seating. New trim uses instanced geometry owned by each destructible piece. Rechecked street-level cameras and raised the view when a wall blocks the player. The harbor now has 641 breakable pieces.
- Updated the title, in-play navigation, setup and controls to use Battle Mode. Smash is the first and selected rule on a fresh page. The other three rules remain selectable.

Verified on Debian 13, Node 24.22.3 and Chromium 156.0.8078.79 using software WebGL. `npm ci`, `npm run build`, `node local.cjs --jobs`, `node local.cjs --demolition`, `npm test`, `node menu-test.cjs`, `node devices.cjs` and `node audio-test.cjs` passed. The new tests stage players and objects on the routes, then run the game simulation. They completed all 20 layouts across four shuffles, checks for escort loss, joint rescue, refills, jump height, gate order, timers, shared payouts, skipping, pause, recovery and relocating markers, all nine parcel destinations and four recycling locations. A separate probe kicked a ball into the first Sand Lane target. On Old Town a loaded player facing away from a fire made no progress, then turned, put out one fire and had one spray left. Existing coverage includes 18 arenas, 60 four-player formations, 100 recoveries, all 641 harbor and 143 pier pieces, controller orbit, touch, 14 sound and ambience clips and all three songs.

Checked the live private preview, Battle Mode heading and Smash selection, the harbor, switching and pausing jobs and the map at 390 × 844, 844 × 390, 520 × 760, 1024 × 600 and 1360 × 800. The first landscape check put Resume play below the fold. Moving it to the header on short screens kept the controls in view at all five sizes. The private preview matches the standalone build. Public Sites remains unchanged. Touch and gamepads were simulated. Next, play full routes with a group on physical devices, compare relay times and bowling difficulty, and check four-view frame times around the detailed storefronts.

## M4 local wardrobes and M6 smaller harbor sections after 7ce0ece

The owner asked for black dot eyes, a single expressive mouth line, optional mix-and-match clothes on initially plain characters, and smaller pieces when damaging the main city. I chose five mouth poses, distinct body colors for the four local slots and seven complete looks. All wearables are available from the start. The original beanie and hoodie are available as Classic.

- Replaced brows, eye glints, open mouths and tongues with two fixed round black eyes and one rounded stroke. A smile, grin, slant, frown or short thick line responds to movement, fighting, hits and falls. Harbor clerks use the same simple face.
- Added Wardrobe to the title and pause menus. Pick a slot before or after joining, choose a preset, mix hats, shirts, pants, shoes and back accessories, shuffle or reset to Plain. A rotatable preview shares the actual model. Looks follow the existing animation and ragdoll transforms without adding physical bodies. Store each slot in this browser when possible and keep the current session usable without storage.
- Reduced main street panels from roughly 4.4 × 4.43 metres to 2 × 2 metres, cutting the area of a single hole by about 80%. Split walls, lintels, roofs, awnings, signs and shelves into sections no larger than 2.4 metres per side. Clip paint, box trim and lettering with their sections. Nearby masonry can bridge a small gap. Destroying the last wall brings down the remaining roof. Changed Cannon contact bookkeeping to sparse matrices to avoid clearing millions of possible pairs each tick. The harbor now has 2,572 breakable pieces, up from 641. The pier still has 143.
- Fixed the harbor job panel appearing behind unrelated menus, the roster overlapping the shirt button on narrow phones and the menu blocking pointer input on the preview. Added coverage for drag-to-turn and touch selection. Updated the standalone build, in-game controls, README, handoff and backlog.

Verified with Node 24.22.3 and Chromium 156 on software WebGL. `npm ci`, `npm run build`, `npm test`, `node local.cjs --looks`, `node local.cjs --demolition`, `node local.cjs --jobs`, `node menu-test.cjs`, `node devices.cjs` and `node audio-test.cjs` passed. Tests include preselecting a future seat, separate saved choices after reload, changing modes and rejoining, ragdoll outfits, a single street hole from kicks, independent wall and roof damage, final support collapse, four-player teardown and recovery, and all 20 job layouts.

Verified the private preview against the standalone file and checked the wardrobe at 320 × 568, 390 × 844, 844 × 390, 520 × 760, 1024 × 600 and 1360 × 800. Confirmed drag rotation, saved Froggy and Builder outfits after reload, two-player Open World, pause and resume. Public Sites remains unchanged. Controller and touch tests were simulated. Next, try a four-player demolition session on physical devices and check hats, backpacks and capes during lifts and close camera angles.

## M8 Bay Threads and individual wallets after 0edc49a

The owner wanted an Open World clothing store, purchases with job earnings, and separate saved money and unlocks for each local player. I kept the original seven outfits free. I chose the starting promenade for visibility, P1–P4 as the local identities, and the full listed payout for every slot present at completion to keep cooperative play rewarding.

- Added Bay Threads between the main street and the Surf Club. Look for the purple awning, T-shirt displays and matching shirt on the harbor map and minimaps. F, N for the arrow player, D-pad down and the viewport Shop button open the store for the nearby player and pause the shared world. The store closes if its counter or entrance is lost and returns on rebuild.
- Added Buccaneer, Moonwalker and Bumblebee with 15 pieces sold separately for 10–25 coins. The full sets cost 75, 100 and 65 coins respectively. Those are tuning choices so one normal delivery buys any single item. Previously purchased pieces lower the remaining set price. Try-ons leave the equipped look unchanged until checkout. Choosing an affordable item with a pad or keyboard moves directly to its purchase button so other previews cannot change the selection on the way.
- All five rotating jobs, delivery, recycling and timed bonuses credit the joined wallets once when completed. Show balances in the HUD, shop and wardrobe. Each slot writes its balance, owned items and equipped look together in a versioned local browser record. Read old wardrobe choices and validate loaded data. Failed writes leave the previous record intact and warn the player that changes are only in memory. Resets, mode changes, leaving and rejoining keep the wallet and clothing. Earlier session scores were never stored.
- Updated the controls, README, handoff, roadmap and standalone game. The harbor has 2,616 destructible pieces. The pier still has 143.

Verified on Debian 13 with Node 24.22.3 and Chromium 156.0.8078.79 using software WebGL. `npm ci`, `npm run build`, `npm test`, `node local.cjs --looks`, `node local.cjs --jobs`, `node shop-test.cjs`, `node menu-test.cjs`, `node devices.cjs` and `node audio-test.cjs` passed. Checked wallet changes for all 20 job layouts, nine delivery stops and four recycling locations. The shop test stages players near gates and the entrance, then uses the simulation and menu to check four separate balances, insufficient funds, a partial set, controller ownership, touch checkout, location and damage checks, reload, old and malformed data, free re-equipping and a failed storage write.

Checked the live private preview by sprinting diagonally from spawn onto the mat, tapping Shop, changing racks, leaving and opening the map. The store fit at 320 × 568, 390 × 844, 520 × 760, 844 × 390, 1024 × 600 and 1360 × 800. The private preview matches the standalone build byte for byte. Public Sites remains unchanged. Saves are local to the current browser and origin. Controllers and touch were simulated. Next, check store discovery, price pacing and switching shoppers with four people on physical devices.

## P04 muzzle fix and local browser roadmap pass after ab889a1

The owner reported shots starting in the torso and asked for the remaining design work to get the game closer to finished. The target stays browser play with local multiplayer. I prioritized fixing launches and recovery, adding things to do with other players in the existing harbor and making progress portable between browser installs. The timing, prices, payouts and control defaults below are tuning choices.

- P04 now poses the firing player on the simulation tick. The pistol, bubble blower, rocket and glove use their own model tips as world-space origins. The first shot checks the wrist and barrel against close cover and handles a rival already beside the muzzle. Brief recoil keeps a single-use weapon visible as the projectile leaves. Verified first travel and inspected a side view in Practice Pier.
- P02, P04 and M1 now check the space needed to stand. Players can crawl under a slab or move while deliberately tumbling. After standing they have a 0.4-second guard against melee and grips, ending early on attack or grip. Projectiles and environmental hazards still work.
- M5 and M7 add four destructible single-seat karts, a duck passenger and six taxi stops. F, N, D-pad down and touch share the nearest action with the shop and repairs. Jump brakes, the interaction parks and exits, and a fare pays the driver 20 coins. Steering and camera orbit stay separate. Karts eject drivers on destruction and return after six seconds if there is safe space. Each local repair spends one shared scrap after checking line of sight, supports and occupancy. Rebuilding the whole area remains free.
- M6 adds an eight-minute harbor light cycle, glowing windows and lamps, stars and showers. Settings can hold the lighting or weather fixed. The harbor now has 2,620 breakable pieces, including four karts. The pier has 143.
- M4 and M8 add Adventurer for 85 coins and Explorer for 110, bringing the store to five costumes and 25 pieces. Each slot tracks 15 unique stars, eight job types, wins, drives, repairs, purchases and eight medals. Shared jobs and stars credit everyone present. The new data extends existing wallets. Trophies is available from the title and pause menus.
- M9 adds 32 keyboard bindings across the two keyboard players, swaps, conflict checks, reset and updated hints. Settings → Player saves exports one profile and previews a validated JSON backup before replacement. The 16 KB limit is ample for one slot. A failed restore leaves the previous save intact. There is no network dependency.
- P06 indexes fixed harbor scenery in four-metre cells. On this Chromium run, `node local.cjs --profile` found exactly the same collision pairs in solver order in six scenes. Mean pair-selection times over 240 calls dropped from 1.467 to 0.222 ms solo, from 2.737 to 0.325 ms with four standing players, and from 8.320 to 0.771 ms with four ragdolls. These timings cover broadphase CPU work only. Hardware frame-rate targets remain unverified.

Verified with Node 24.22.3 and Chromium 156.0.8078.79 on Debian 13 with software WebGL. `npm ci`, `npm run build`, `npm test`, `node menu-test.cjs`, `node devices.cjs`, `node audio-test.cjs`, `node vehicle-test.cjs`, `node repair-test.cjs`, `node trophies-test.cjs`, `node shop-test.cjs`, `node keys-test.cjs` and `node saves-test.cjs` passed. The full suite includes the focused muzzle and recovery checks, 100 directional falls, all 18 arenas, destruction and restoration, 20 featured job layouts, nine delivery stops and four recycling sites. Additional checks covered four drivers, five consecutive fares, cancellations, repair spending, slot isolation, backup download, malformed and oversized files, cross-slot restore, reload and storage failure.

The private preview on port 3000 served the exact standalone build. In the running preview I walked to a kart using the keyboard, boarded and exited with touch, inspected 720 × 480 and 390 × 844 layouts under moonlight and rain, and verified the medal and settings after reload. Direct file navigation was blocked by managed Chromium. Loading the standalone HTML into a network-disabled browser ran two-player Practice Pier with no external requests. The public Site was left unchanged. This session targets GitHub main and the private browser preview.

Next, playtest the new interactions with four physical controllers, including disconnects and driving during other jobs. Check keyboard rollover, phone performance, uneven-ground recovery and the taxi economy. The roadmap still tracks advanced locomotion and carrying, the warehouse and additional districts, larger vehicles and jobs, and release QA. Online play and native ports remain deferred.

## Local harbor, traversal and Battle Mode expansion after b3deb2e

The owner asked to implement all six proposed areas together, keep multiplayer on one device in a browser and keep GitHub current. The following progression thresholds, prices, timing and default match options are tuning choices.

- **M7 Jobs.** Open World → Tab → Contracts adds Reel deal, Sofa shuffle, Fire brigade, Pizza run, Crane crew, Lost pup and Road rescue. The five existing rotating jobs wait while a contract is active. The new board can switch or end contracts. A second player is required for the sofa. Four fish species, a timing window and selling at Market, shared sofa grips, aimed water, delivery patience, a working forklift and crane, dog following and pushing a disabled car provide different objectives. The crane takes actual loose crates.
- **M6 Neighborhood.** Eleven pedestrians move independently on routes, including a light-controlled crossing. Two buses and two cars follow the loop, check traffic and stop for missing ground. Thirteen cottages have sliding doors with moving collision bodies and camera blockers. Idle incidents rotate among fires, breakdowns and lost pets. A red dot appears after 45–75 seconds and stays for 55 seconds. Accepting at the scene or on the board uses the same location and leaves the featured job intact. The streets and new wharf have 2,717 active breakable pieces in a fresh harbor plus 16 potential furnishings. The pier has 143 pieces.
- **M5 Fleet.** Four karts remain. Two pickups, fire engine, forklift, bicycle, pizza scooter, speedboat, helicopter and airplane bring the total to 13 drivable vehicles. Larger vehicles include a passenger seat and driver handoff. Cargo locks to the pickup bed or forks until released. The fire hose follows camera yaw. Aircraft use assisted altitude and require an open landing spot. Three green wrench stops repair damage. Vehicle tools use the existing Throw button.
- **P02 / P03 / P04 / M1 Physical play.** Moving Fall rolls or slides depending on the run toggle. Stationary Fall keeps the ragdoll and crawl. Sprint jumps probe in the movement direction to vault low objects. Both grips climb walls and move out around projecting eaves. A grip can hold a ceiling or a passing vehicle. The hands follow anchor positions. Added stumbling, a braced kneeling rise, ducking punches during low dodges, and Shove during a two-handed lift to launch someone upward. Right-stick orbit remains independent of grips.
- **M4 / M8 My Bay.** Four purchasable homes, four furniture choices per home and eight personal garage licenses. Purchases belong to the selected slot. Furniture appears for everyone and the public vehicles stay available without an unlock. Levels 2–5 start after 3, 7, 12 and 20 completions in each of 15 jobs. Each increase pays five extra coins per completion. Shared jobs use the least experienced participant's level for difficulty. Comet boots, Star wand and Starbound unlock at 5, 10 and 15 unique stars. Any job at level 3 unlocks Dragon. Version 2 backups support the old files. Earlier saves preserve total completions and give one run to each known job because separate counts were absent.
- **Battle Mode.** CPU rivals are optional with three skill levels. Players can join in place of a CPU. Only humans own viewports and earn saved progress. Three 2v2 pairings share scores and crown time, filling empty seats with CPUs. Teams & twists adds gravity, platform strength, weapon sets, Electric tide and Crosswinds. Skip disc bounces, Foam fan spreads and Plunger pulls. Default Smash keeps the existing human-only setup and classic pads.
- **P06 Performance.** Indexed ground lookup and changed harbor collision selection to query nearby fixed pieces per moving body. Combining all vehicle and door neighborhoods before comparing every mover had been expensive. The new query deduplicates neighbors and sorts only overlapping pairs. In six scenes the results and solver order matched the full scan. In a Chromium run averaging 240 selections, the full scan and grid respectively took 3.590 / 0.244 ms solo, 4.926 / 0.327 ms with four standing players, and 9.662 / 0.417 ms with four ragdolls. These figures measure collision pair selection alone.

Verified on Debian 13, Node 24.22.3 and Chromium 156.0.8078.79 using software WebGL. `npm ci`, `npm run build`, `npm test`, `node local.cjs --profile`, `node menu-test.cjs`, `node devices.cjs`, `node audio-test.cjs`, `node world-test.cjs`, `node work-vehicle-test.cjs`, `node vehicle-test.cjs`, `node repair-test.cjs`, `node career-test.cjs`, `node trophies-test.cjs`, `node shop-test.cjs`, `node keys-test.cjs`, `node saves-test.cjs` and `node battle-options-test.cjs` passed during development. These include all 18 arenas, CPU duels and human slot changes, team scoring, modifiers, new weapons and hazards, 100 directional recoveries, complete demolition and rebuilding, all 20 original activity layouts, nine delivery stops, four recycling sites, seven new contracts, ten pickup cargo trips, passenger handoff, pilot disconnect, service stops and version 1 backup imports.

Follow-up runs exercised all four fire scenes and five pizza routes, all four lost-pup starts and three breakdown sites. The repeated puppy route check initially assumed the base reward after promotion. It now includes the earned bonus and passed. The rebuild check now expects ten loose objects and checks that all sixteen unowned furnishing bodies remain out of the scene. The menu check waits for the first pier frame when leaving a match because the body class changed before the old scoreboard refreshed. Tests stage some positions and long drives. Input, fixed-tick movement, tools, job completion and payouts use game code.

The map and Contracts panel fit without horizontal overflow at 320 × 568, 390 × 844, 844 × 390, 980 × 600 and 1360 × 800. Short screens scroll vertically. In the private preview, verified walking to a kart, touch boarding and exit, moonlight and rain, Contracts, My Bay, CPU 2v2, medal and settings reload. The standalone HTML also ran two-player Practice Pier with networking disabled. Rebuilding produced the identical standalone file served by the private preview on port 3000.

Release targets GitHub main and the private preview. Public Sites remains unchanged. Saves are local to the current browser and origin. Controllers and touch were simulated. Pedestrians follow routes and are non-solid. Cars and buses use a traffic loop. The garage is a personal recall menu. Next, try a sofa move, hose aiming and CPU 2v2 with four people on physical controllers, then check frame times on a representative phone and tune the job and property economy.

## Connected districts, dedicated local games and player progression after a45c563

The owner asked to complete the six proposed groups, keep multiplayer local in a browser and keep GitHub up to date. The new districts share the harbor simulation so everyone can choose a different activity without a loading screen. Travel is optional. The travel stops, rewards, match rules, assist levels and physics values below are design choices for testing.

- **M2 / M6 World.** Added road bridges to Harbor Freight, the funfair, the airport, the construction district and the farm. The warehouse has a powered shutter, conveyor, freight elevator, gantry and shipping containers. The fair has eight wheel baskets, a four-seat hilly coaster and four physical bumper cars. The east island adds runway markings, hangars, a clinic, recycling, a wrecking rig, cornfields, a barn, a windmill and animals. Ten travel stops support one person or the party. North Gardens has two larger residences.
- **M1 / M6 Interaction.** Use the ladder and zip line, pump the rope swing, operate switches and dive in the sea. An 18-second air supply and automatic ascent let players explore three reefs without losing their spot. Broken streets still use rescue. Damaged fuel drums can chain, push loose objects, ignite nearby wood and scare pedestrians. Nearby fire spreads within a bounded area and the engine's hose puts it out. Destructible ride supports control attached scenery and release passengers on failure.
- **M5 / M7 Jobs.** Added Bin patrol, Ambulance call, Wrecking crew, Tow patrol, Harvest run, Air mail and Sky shepherd to the second contract page. These use vehicle equipment, the stretcher, crops, mail drops and the rescue harness. The harbor now has 21 public vehicles, 14 selectable contracts and 22 job types in the career log. The original activities and temporary street calls remain available.
- **Local games.** Battle Mode → Local games offers football, basketball, bowling, kart racing, capture the flag, hide and seek, co-op survival and demolition. Each has a dedicated venue and scoring rules. Assisted shooting, automatic throttle and fixed competition surfaces keep goals, lanes and laps playable. Survival runs three waves with separate enemy collision groups and no CPU cameras or player rewards. The original 18 battle maps retain normal damage and rotation.
- **P03 / P04 / P05 Combat and handling.** Added mass-sensitive movement, tackles, one-grip wrist, head and foot drags, hip tosses, downward slams and secondary impacts from flying opponents. Sound cooldowns no longer suppress physical knockdowns. Two heavy loads west of town can be dragged solo, lifted from opposite ends and thrown by either carrier. They are excluded from standard hand and vehicle loaders.
- **M4 / M8 Progress.** Named P1–P4 profiles, five cosmetic builds, twelve alternative body colors, garage colors and three finishes, 13 licenses, six homes and garden, aquarium or roof pad upgrades. Added six hidden pearls and four achievement rewards. Version 3 exports retain version 1 and 2 import paths. The underwater pickup test caught a movement-state check that excluded divers and now checks both players' saved collections.
- **P06 Rendering and physics.** Batch and cull scenery per camera, simplify distant shapes and retain per-piece visibility after shadow passes. Parked cars and resting loads sleep on tracked supports. Removing the support wakes the load. The four-player broadphase sample reproduced the reference pairs in the same order. Across 240 iterations per state in the shared environment, four upright players averaged 0.896 ms for indexed pair selection and 20.804 ms for the full scan. This measures pair selection only. It is not a frame rate.

### Verification

On Debian 13 with Node 24.22.3, Chromium 156.0.8078.79, Playwright and software WebGL, the following checks passed.

- `npm run build`, `npm test`, `node local.cjs --probe-combat` and `node local.cjs --profile`. The suite covered 100 recoveries, simultaneous attacks and blocked reach, 60 four-player formations, all 18 ordinary arenas, grip release, orbit, projectiles, delivery, all 20 rotating layouts and four-player demolition and rebuilding of 143 pier pieces and 5,215 active harbor pieces. Purchased fixtures are tested separately.
- `node islands-test.cjs`, `node east-test.cjs`, `node wrestling-test.cjs`, `node local-games-test.cjs` and `node district-render-test.cjs`. These include four-person travel, all fair rides, moving freight, loss of a static support, three underwater pearl pickups, fire spread and hose cleanup, seven new job payouts, four combat cases, CPU laps, eight concurrent survival actors, teardown and pixel comparisons across viewports, shadows and repairs.
- `node world-test.cjs`, `node work-vehicle-test.cjs`, `node vehicle-test.cjs`, `node repair-test.cjs`, `node trophies-test.cjs`, `node shop-test.cjs`, `node keys-test.cjs`, `node saves-test.cjs`, `node career-test.cjs` and `node battle-options-test.cjs` passed. Long routes use staged starting positions and exercise the real game interactions and fixed simulation at each objective.
- `node menu-test.cjs`, `node devices.cjs` and `node audio-test.cjs` passed. Map, Travel and both contract pages were checked at 320 × 568, 390 × 844, 844 × 390, 980 × 620 and 1360 × 800. The standalone preview passed profile reload, travel to both islands, starting Harvest run, simulated controller and keyboard flows, a late second keyboard player in survival, touch kart entry and exit, CPU team play, saved settings and medals. With the network offline, the packaged document loaded and ran a two-player pier session without external requests.

The release target is GitHub main plus the private preview. The public Sites build is unchanged. Saves remain local to the browser and origin. Actual controllers, phone hardware and sustained frame rates on the owner's equipment remain unverified. Next, try a full four-person round on physical controllers and check low-height split-screen readability, loaded turns, the three survival waves and rescue handoffs.

## Six sequential phases after 835ba2a

The owner requested all six phases in order with a verification gate after each one. Keep local multiplayer and the standalone browser build. Durations, economy, controls and play balance below are implementation choices.

### Phase 1 · Living city

Added daily routines, collisions, ambulance and fire calls, police pursuits, dynamic incidents and gradual construction repairs.

routines.js schedules 11 residents. response.js manages traffic emergencies and pursuits. dispatch.js schedules shuffled incidents starting after 38 seconds and defers automatic calls during jobs. crews.js shares safe placement checks with repairs.js, with a 36 second delay and 2.4 seconds per part. These timings leave room for players to repair things first.

Passed node routines-test.cjs, node traffic-test.cjs, node dispatch-test.cjs, node crews-test.cjs, node world-test.cjs, node repair-test.cjs and node local.cjs --demolition (143 pier and 5,220 harbor pieces). Packaged radio opened and started a robbery at 320×568, 844×390 and 980×620. Checked for the first browser checkpoint. Sites unchanged. Next up are physics and tools.

### Phase 2 · Physical damage and gear

Added vehicle damage and moving grabs, grappling, parachutes, rope winches, support-based collapse and blast fragments that damage nearby objects.

gear.js handles grapple and parachute. winch.js applies cable tension, releases the parking brake only under load and checks line of sight. vehicle-damage.js deforms the drivable fleet and handles detachable parts on vehicles with doors or wheels. mobility.js follows a moving grip around corners. structures.js tracks supported roof spans. For local performance physical rubble is capped at 24 slabs within 60 m. demolition.js sweeps shrapnel paths for secondary damage. Matching limb velocity on swimming jumps fixed a regression in the harbor checks.

Passed node vehicle-damage-test.cjs, node gear-test.cjs, node cable-test.cjs, node structures-test.cjs, node local.cjs --demolition, node local.cjs --bay and node islands-test.cjs swim, plus vehicle service, passenger, driving, parking, paint, incidents, riding and hanging regressions. Checked the second browser checkpoint. No public release. Next up are heists and police.

### Phase 3 · Heists and jail

Added bank and armored truck heists, private coupe theft, co-op roles, police searchlights, wanted levels and multiple jail escapes.

bank.js and heist-truck.js share a mission board in heists.js. law.js tracks stars, pursuit, jail state and release per local player. The maximum sentence is 30 seconds. Travel is unavailable during pursuit or detention. Pursuit speed scales with movement mode to allow a solo runner to complete the cash route. Heist payouts go to wallets without counting as civilian promotions. Ordinary transport remains free.

Passed node heists-test.cjs, node bank-test.cjs, node truck-test.cjs, node law-test.cjs, node local.cjs --demolition and node vehicle-test.cjs drive service. Checked packaged heist navigation at three sizes. Fixed the full rebuild invariant for parked police helicopters. Browser checkpoint only. Next up are ownership and persistence.

### Phase 4 · Homes, businesses and professions

Added furnished apartments, businesses with repair-dependent income, personal vehicle upgrades, four profession unlocks and a shared local world save.

Version 4 player saves hold per-slot business interests and vehicle tuning and accept versions 1 to 3. Garage bonuses follow the driver. Profession equipment applies in the open world only. businesses.js pays active owners every 60 seconds of trading time. housing.js adds two elevated apartments reached by ramp. world-save.js uses location and kind to save structural HP at two-second intervals and on leaving, independently of player export files. Furniture ownership restores from profiles. Cargo, moving vehicles, live incidents, mission progress and police heat reset between sessions. Partial damage retains its HP and a crack marker.

Passed node ledger-test.cjs, node reload-test.cjs (two document reloads), node career-test.cjs, node apartment-test.cjs, node vehicle-upgrades-test.cjs, node professions-test.cjs, node saves-test.cjs and node local.cjs --demolition (5,614 harbor pieces). Browser checkpoint only. Next up are eight local games.

### Phase 5 · Sixteen local games

Doubled the local picker to 16 games with downhill cart racing, vehicle derby, King of the hill, Floor is lava, Tug of war, Dodgeball, Giant vs three and co-op Zombie survival.

courts.js registers eight additional lazy venues from island-games.js, motor-games.js, tug-dodge.js and monster-games.js. Each supplies its rules, scene setup and controls to local-games.js. CPU seats fill the giant matchup. Zombie survival uses the four extra collision layers. The local picker sets role, time and CPU choices according to the game. Timers, hit points and scoring thresholds are balance choices.

Passed node local-games-test.cjs, node island-games-test.cjs, node motor-games-test.cjs, node tug-dodge-test.cjs and node monster-games-test.cjs. The rotation test starts each new mode, renders a frame, checks scores, finishes timed rounds and restarts before returning to the pier. Browser checkpoint only. Next up are presentation, performance and controller polish.

### Phase 6 · Character, scenery and controller polish

Added planted idle feet, turning and jumping poses, smoother ragdoll transitions, themed interiors, moving sunlight, weather effects, more efficient four-player rendering and controller navigation including an on-screen keyboard.

gait.js blends between the drawn pose and the physics rig on fixed ticks. It keeps existing attack, recovery and guard timings. interiors.js attaches themed displays, floor designs and artwork to the existing breakable surfaces in five shops, cottages, villas and two apartments. daylight.js moves the light and shadow camera, animates rain on the GPU and uses one shadow map. Above a 42 m group span the map follows P1 to preserve nearby detail. district-render.js reduces detail for distant meshes. game.js updates scene transforms once for all open-world views.

pad-menu.js provides the name keyboard and directional repeat. Hold a direction for 410 ms to repeat, then 126 ms for subsequent steps. Samples count for at most 90 ms to handle dropped frames. Confirm and buy never auto-repeat. menu.js preserves nested navigation and adds bumper shortcuts. The browser’s own file picker still handles save imports.

The first five checkpoints reached GitHub main in order at a9f568b, 5d20ff8, 4451bd1, 7792f2a and 2e070c2. The integration checks found that shrapnel could destroy burning wood before it spread to the next stack. incidents.js now releases embers within the original range and spread limit. The repair check now verifies that existing gaps survive a mode switch and an explicit rebuild restores the original body count. A slow wardrobe frame could turn a single press into a held input. Controller checks now cover taps across slow frames, intentional repeats, and holding Up to open the harbor map without moving the selection.

The four-view rendering comparison went from 1,191,206 to 975,828 triangles and 1,389 to 1,240 draw calls including the new interiors. These are counts for the sampled scene. Hardware frame rates still need measuring.

Verification passed in Chromium with WebGL 2. `npm test` covered 100 directional recoveries, all 18 arenas, four local slots, 20 job layouts, 143 pier pieces and 5,614 active harbor pieces. Standalone suites passed for gait, interiors, lighting, district rendering, pad menus, menus, devices, audio, world, islands, dispatch, east, wrestling, work vehicles, vehicles, repair, reload, trophies, shop, battle options and keys. The revised fire chain also passed four consecutive runs. The private preview and packaged HTML checks covered touch kart entry and exit, CPU teams, rain, moonlight, profile and settings reload, travel, the farm contract, split-screen survival and offline two-player practice without external assets.

The release target is GitHub main and the private browser preview. Public Sites remains unchanged. Saves are local to the browser and origin. Only individual player records travel with an exported backup. The next check is four physical controllers, real touch hardware and sustained frame times in a storm, a pursuit and a four-player survival round.

## Open-world expansion after 50373b3

The owner requested all six parts of the new plan. Added the complete sequence to ROADMAP.md, keeping local browser play, ordered verification and GitHub checkpoints. The starting revision matches GitHub main. The public Sites release is separate.

### Northern coast

Expansion phase 1 connects Gem Ridge, Twin Rivers, Downtown and Container port to the original islands. highlands.js builds two sloping roads over three cave entrances. valley.js adds working mill controls, orchard and forest. downtown.js keeps the sewers dry below the surface and operates the two tower lifts. port.js runs the loading crane and its safety stop. The fleet uses an ordered passenger list. The four-seat airliner cruises at 18 m. Travel and scenery share the existing world.

Passed coast-test.cjs, highlands-test.cjs scenarios, downtown-test.cjs scenarios, port-test.cjs, world-test.cjs town, islands-test.cjs travel, vehicle-test.cjs passenger flight and local.cjs --demolition with 9,777 active harbor pieces. Inspected WebGL views of all four regions. The packaged map showed all 14 stops and completed travel to the port. Browser checkpoint only. Next up are physical interactions.

### Construction, cargo and power

Expansion phase 2 adds construction.js for temporary structures, sundries.js for 10 loose props and three sliding drawers, and wave height, wakes and buoyancy in lagoon.js. vehicle-springs.js samples support independently under each wheel. vehicle-trunks.js and vehicle-damage.js handle transport and lid loss. power.js models main and backup supplies, two cutouts and fire between adjacent buildings. Power cuts prevent new lift calls while allowing a trip in progress to finish. The electrical fire is optional on Bay radio.

Passed construction-test.cjs, sundries-test.cjs, power-test.cjs, dispatch-test.cjs, ledger-test.cjs, trunk-test.cjs, vehicle-test.cjs drive passenger freight, vehicle-upgrades-test.cjs handling, islands-test.cjs swim, district-render-test.cjs, highlands-test.cjs and local.cjs --demolition. Moved a breaker clear of the public pickup. The complete demolition check then passed with 10,026 active harbor pieces. Browser checkpoint only. Next up are residents and public services.

### Residents, buses and public services

Expansion phase 3 adds household routines and memory in neighbors.js and routines.js, the directory in people.js, physical carries and hospital returns in rescue.js, two buses on a five-stop route in transit.js and interactive counters in venues.js. Relationships are local to the browser and slot. The temporary grocery order, lunch boost and active calls clear on rebuild. Service prices and timers are tuning choices.

Passed neighbors-test.cjs, routines-test.cjs, world-test.cjs town, rescue-test.cjs, transit-test.cjs, traffic-test.cjs, venues-test.cjs and local.cjs --demolition (10,036 pieces in the harbor). Verified the packaged People panel and marker toggle at 320×568, 844×390 and 980×627. Moved the arcade clear of a shelf and fixed narrow screens. Browser checkpoint only. Careers are next.

### Careers and train rescue

Expansion phase 4 adds ten career routes in shift-routes.js, animated equipment in shift-props.js and a physical rail incident in derailment.js. shifts.js handles the clock, crew credit and objective markers. shifts-menu.js selects the leader and duty. Version 5 backups include per-slot shift counts and import versions 1 to 4. The 260-second rail deadline, 40–60 coin base pay, 90 coin emergency award and promotion thresholds are tuning choices. Rebuild ends the current shift without payment.

Passed shifts-test.cjs (field, rank, expert, failure, vehicles), shifts-save-test.cjs, saves-test.cjs, career-test.cjs, port-test.cjs, derailment-test.cjs and local.cjs --demolition (10,043 harbor pieces). Verified menu navigation on five screen sizes, all 11 choices and rendered equipment. Moved overlapping field markers and the flight console before retesting. Solo and cooperative crews completed the emergency. Browser-only checkpoint. Local competitions are next.

### Ten more local games and tournaments

Expansion phase 5 registers ten venues through courts.js and three game modules. local-picker.js controls the format, timing, scoring and hazard settings. cup.js keeps one session’s shuffled order and seat totals separate from match scores. Local co-op enemy waves never enter the standings. Timed games use the selected limit even if the opening game has no timer. A roster change during play retries the current round.

Passed cup-test.cjs including 26-game transitions with one and four players, local-games-test.cjs, stunt-games-test.cjs, chase-games-test.cjs, chaos-games-test.cjs, island-games-test.cjs, motor-games-test.cjs, monster-games-test.cjs, tug-dodge-test.cjs, battle-options-test.cjs and pad-menu-test.cjs. Checked scoring and results at three viewport sizes and ten live WebGL previews. The long cup test accelerates clocks and simulates the end of untimed rounds. Individual games have separate rule tests. Browser-only checkpoint. Presentation and performance are next.

### Character control, driving and split-screen performance

Expansion phase 6 updates movement, supported grips, blinking and balance, driving and follow-camera.js. The manual camera window is 1.35 seconds. split-hud.js keeps status per view. coastal-scenery.js and sea-surface.js add vegetation, weather and sky, sun and moon reflections without a second scene render. The shared rendering changes cache scenery by cell, simplify distant shapes, batch destructible signs in sign-atlas.js and reduce sea triangles per view from 70,688 to 23,328. Camera blockers and short physics queries use spatial indexes. Construction remains dynamic. Active contract actions take priority over the adjacent Market bus queue. Recent suspension support lets a stopped ambulance unload and a taxi accept a rider.

Run `node views-test.cjs` for one camera on the Promenade and four across the Promenade, Market, Downtown and Container port. Using Chromium with software WebGL at 960 × 600, compared with 2dd9fab, one frame went from 269 calls and 490,966 triangles to 238 and 403,822. Four views together went from 1,100 calls and 1,990,756 triangles to 1,031 and 1,622,140. These are submitted geometry counts in a fixed browser scenario. Random props can vary slightly. Physical controllers and device frame rates remain manual gates.

Passed npm test with all 18 arenas, 20 job layouts and 10,043 harbor pieces. Passed views-test.cjs, district-render-test.cjs, camera-test.cjs, driving-test.cjs, movement-test.cjs and the vehicle, eastern contract, coast, lighting, island, rescue, bus, shop, career, train, tournament, save, menu and device checks. Rechecked the fish stall beside the bus stop and ambulance unloading after correcting both interactions. The audio test timed out under concurrent load. A separate rerun passed all three songs, effects, mute and saved volume. The standalone game passed a private preview check and an offline two-player Train robbery cup. All six expansion phases checked in Chromium. Physical controller, touch hardware and device frame-rate checks remain open. No public deployment.

## M6 · A much larger, rolling countryside

The owner asked for 10–20 times the world size, a greater range of landforms, gently varying connected ground and many buildings with more space between them. I used horizontal playable area for the scale comparison. A one-metre center sample of the new dry terrain outside the road decks gave 337,197 m². Including 1,284 m² of new road and bridge panels and the original 23,626 m² gives about 362,107 m² or 15.3 times the former area. The footprint includes walkable structures and steep hills, excludes open water and does not count upper floors twice. I kept the original city, cave and job layouts intact, including their established level platforms.

Added eight regions, four causeways, two winding road loops, roughly 4.27 km of new road curves and two raised bridges. The highest new ground is about 42 m above the harbor streets. Layout choices include a two-metre height grid, a minimum 32 m between building centers and level foundations. There are 114 new enterable buildings with an average nearest-neighbor distance of 39.3 m. Added 1,750 larger plant and outcrop placements plus animated grass. Three chart scales and 22 travel stops support individual and whole-party journeys. The renderer, terrain contacts, tide line, vehicle handling and shared excavation saves use the same height samples.

The first demolition run exposed oversized rural panels. Subdivided the walls, lintels, pitched roofs and roof colliders. A focused sprint test reproduced an uphill jump failure caused by the old world-vertical speed threshold. Now it measures lift relative to the grade. A randomized incident check also found the lost pup inside the Central bus queue. Moved its patrol and added an acceptance check for all four locations.

Passed npm test including 18 arenas, 20 job layouts, independent cameras and four-player demolition and rebuilding of 143 pier and 17,615 open-world pieces. Focused Chromium checks passed for terrain, the three map views, travel, outdoor vehicles, movement, camera, lighting, district rendering, construction, reloads, structures, highlands, coast and all 11 world-test.cjs scenarios. Separate doorway checks covered 342 rays, walks in all eight regions, 186 pitched-roof samples, excavation and collapse. Rechecked uphill sprint jumps, all terrain and travel scenarios, world jobs and the packaged file after the final movement and pup adjustments. The bundled preview passed profile reloads, simultaneous travel to different regions, career, contract and local game checks. An offline two-player Train robbery cup also passed.

The fixed Chromium geometry check at 960 × 600 submitted 254 draws and 408,564 triangles on the Promenade, and 1,074 draws and 1,639,584 triangles across four views. This does not measure device frame rates. Next check a long four-player trip with physical controllers and measure frame times on target devices. Rebuilt the standalone HTML and checked the private preview. No public deployment.

## M4 / M5 · Basketball release timing and countryside vehicles

The owner asked for skill in basketball throws and vehicles spread beyond the main city. I chose hold and release on the existing Shoot controls, with a green window that moves later and gets narrower with distance. Release timing changes the actual arc. Human shots have no random penalty. CPU players vary their timing by difficulty. Both teams still play to six, with two or three points based on the shooter's position. The meter and feedback stay on the shooter's view. Steals, pauses and canceled inputs clear the charge. A baseline test exposed shots reversing off the end line, so the launch and intended rim crossing now stay inside the court.

Moved the orange pickup to Fir Hollow and the green wagon to Reedwater. Added pickups at Cider Hill, Ochre Bluff and Heather Fell, wagons at Sunspit and Buttercup and a helicopter at Cloudcap. All eight stops start with two public seats within 13 m. There are now 30 public vehicles plus two private coupes. The Travel menu checks actual positions within 16 m so a vehicle driven away no longer appears at its old stop. Vehicle recovery uses local ground height and eastern jobs select their assigned fleet by region.

Passed npm test including 18 arenas, 20 job layouts, controller and keyboard checks and destruction and rebuilding of 143 pier and 17,621 open-world pieces. Passed all eight basketball-test.cjs scenarios, local-games-test.cjs, cup-test.cjs, keys-test.cjs, pad-menu-test.cjs, devices.cjs, vehicle-test.cjs, driving-test.cjs, trunk-test.cjs, outdoor-vehicle-test.cjs and country-map-test.cjs. Passed eastern parking, freight, towing, animals, paint and cancellation checks. A separate shot sweep covered 139,140 combinations of facing, position and timing with zero unexpected scores or missed green releases. Chromium touch tests covered hold, cancellation, release and score. Inspected one-, two- and four-player meters.

Rebuilt TumbleBay.html. The private preview showed all eight vehicles, Cloudcap arrival and a two-player keyboard game with a timed basket for a 2–0 lead. No public deployment. Next check release timing on physical gamepads and touchscreens, particularly at faster match speeds. Physical input latency and frame times remain unmeasured.

## M5 / M6 · City neighborhoods, daily life and the open sea

The owner asked for larger buildings with actual rooms and second floors, a central Tumble Bay and sea each about ten times larger, realistic shops with groceries, traffic lights, a continually running city simulation, ocean wrap and chance encounters with boardable ships and minigames.

I used horizontal area for both scale targets. The original central waterfront is 88 × 62 m. I kept its jobs, docks and surrounding destinations connected and added four districts on 51,104 m² of land. That brings the central city to 56,560 m², or 10.37 times the waterfront, before counting upper floors. The 1,776 m ocean square contains about 2.79 km² of water compared with about 0.278 km² in the former 800 m square. The in-game day stays eight minutes long. Life goes on across the map while Open World is running, with no background process or offline simulation. Prices, schedules, rewards and exact layouts are tuning choices.

Market Heights, West End, College Green and South Beach have sidewalks, signed crossings, street lights, a fountain square, playground, garden, ramps and four parked public vehicles. Added 22 enterable buildings, including ten two-storey flats, schools and clinics with stairs. Two 24 × 19 m Fresh Basket stores have eight foods, individual baskets and working checkouts. The other new buildings measure 18 × 16 m. Expanded older harbor shops and cottages. Each of the 110 rural houses now has a separate furnished bedroom. Some old countryside sites moved or gave way to the new districts. Profiles and purchases retain their identifiers. Old damage keyed to moved pieces may disappear.

Added 34 residents with places to work, shop, rest and live, 23 commuter cars and 16 new signal-controlled junctions. People now covers 45 residents. Wrecking a signal, losing electricity or damaging an entrance changes behavior. Patients can go to either new clinic or the original Rescue. Added City and Ocean charts, labeled Nearby views, 27 travel destinations, two additional speedboats and six roaming ships. Match cargo, net fish or run through beacons together. A jumping dolphin can lead a fast boat through a timed slalom. Crossing the ocean boundary moves connected bodies together.

Adjusted physics to integrate mobile bodies while keeping fixed geometry in the collision grid and preserving Cannon ordering. Increased the shared damage save limit to accommodate the larger scene. Tests caught clearance problems at older shops, a blocked breaker, a steep helicopter apron, a camera looking through an awning and a broken pier that still blocked swimming. Adjusted fixtures, grades, camera bounds and water checks. Moved Lost galleon into open water beside the causeway. Updated shoreline and slope probes for the new topography. The Lost pup test now checks a complete rotation from any point in a shuffle and rejects consecutive repeats.

Verification passed in Chromium with npm test, including 18 arenas, 20 job layouts, independent camera and controller checks, and four-player demolition and rebuilding of 143 pier and 26,660 open-world pieces. Reran the stronger cargo restoration check with node local.cjs --demolition. The new city-buildings-test.cjs, city-travel-test.cjs, street-life-test.cjs and maritime-test.cjs suites passed. These covered 22 storefront camera paths, entrances, stair walking, separate baskets, all 110 cottage passages, all five new stops with four simultaneous arrivals, an eight-minute simulated day, outages, clinic rescues, all four wrap directions, a broken pier, nine sea scenarios including group rewards, shipwreck and timeout. The final awning and broken-pier adjustments were verified with the building and sea suites and the packaged preview.

Focused checks passed for terrain, world, country-map, outdoor-vehicle, lighting, district-render, views, menu, power, bank, shop, ledger, saves, routines, traffic, transit, venues, rescue, neighbors and structures. Passed vehicle-test.cjs passenger freight water, islands-test.cjs swim and sundries-test.cjs buoyancy. The fixed views check at 960 × 600 recorded 277 draws and 408,280 triangles for one camera and 1,180 draws and 1,663,012 triangles total for four. The packaged browser preview verified 27 travel listings, City and Ocean maps, mobile layout and two simultaneous players in Market Heights and at Bluewater Pier.

Rebuilt TumbleBay.html for GitHub and the private preview. No public Sites release. Physical controller feel and frame rates on target hardware remain unverified. Next check four simultaneous views on a device with separate city, indoor, countryside and sea players.

## Neighborhood visits, Harvest Hall and driving after 89e54fb

The owner requested a much larger supermarket that fits the city, distinctive inhabited homes with conversations and hospitality, playable swings and playgrounds, racing-style driving and ongoing updates to the correct planning files.

I chose the east edge of Market Heights so a new parking entrance could join an existing street without cutting the ring road. Orchard Plaza replaces four seeded cottages. The 106 remaining country homes retain their addresses. A removed building's damage may no longer correspond to a structure. Profile records and purchased homes stay in place. The city has 23 large buildings and three supermarkets. Harvest Hall is 54 × 38 m, 4.5 times the footprint of Fresh Basket. It has 32 products, four checkout lanes, four clerks, two browsing shoppers, café seating, a parking lot, a public wagon and a Travel stop.

Added individual hosts to 137 addresses, including both floors of the six apartment buildings and the two North Quay studios. Eight hobby furnishings, varying finishes, kitchen tables and details distinguish the homes. Hosts move around at home, read at night, welcome visitors and carry milk and cookies to the table. I used session memory for return greetings and one serving per local seat per visit. A serving provides at least 30 seconds on the food timer. These ambient characters share geometry and stay separate from the existing 45 People entries and their persistent friendships. A slight shoulder offset keeps visitors from obscuring the food. Door use and repairs retain priority where needed. Scrap can drop beside a wall and stays above elevated terrain.

West End, South Beach and Orchard Plaza each have two independent swings and a shared four-seat roundabout. Playgrounds use the existing fair's boarding, dismount and collision-mask cleanup. The pendulums and roundabouts retain momentum and support timed launches. Road vehicles and race karts share steering response, yaw inertia, bounded lateral tire forces and a grip-button handbrake. Grass and high snow reduce road grip. Steering remains available while braking. Motor sound follows throttle and speed through the Effects channel.

Added CITY_PLAN.md alongside city-plan.js. Updated ROADMAP.md, HANDOFF.md, Motion.md, README.md, in-game help and the repository's documentation instructions.

Chromium verification passed with npm run build and npm test. Coverage included 18 arenas, 20 job layouts, independent camera controls and four-player demolition and rebuilding of 143 pier pieces and 27,443 Open World pieces. Focused checks passed for city-buildings, city-travel, country-map, terrain, apartment, interiors, playgrounds, world, routines, repair, camera, driving, driving-input, vehicle, vehicle-damage, vehicle-upgrades, work-vehicle, outdoor-vehicle, local-games, views and devices. The new tests exercised the approach road and entrance, all products and tills, the backup lane after damage, swing pumping, four riders, steering on grass, countersteering, touch release, trigger input and motor shutdown. I corrected a doorway action conflict, scrap clearance and braking grip found during these checks.

The packaged private preview passed all 28 travel listings, City and Ocean charts, arrival at Harvest Hall and independent P2 travel to Bluewater Pier. I checked the phone-sized Travel panel, store, playground and indoor views in Chromium. The views test submitted 287 draws and 414,316 triangles for one camera, and 1,198 draws and 1,678,148 triangles for four cameras in total.

Households, street-life and audio-test also passed. The household scenarios checked reachability and unique decor combinations at all 137 addresses, nighttime reading and morning movement, multiple visitors, repeat greetings, hillside scrap recovery, table repair and an upper-floor collapse. Audio checks covered the clip bank, existing playlist, mute, pause and volume persistence.

Rebuilt TumbleBay.html for main and the private preview. No public Sites release. Physical controller feel, phone performance and four-way frame times on target devices still need a hardware playtest. Next compare steering and slide recovery with physical triggers on the road from Market Heights, then check the swing launch and kitchen framing in split screen.

## City Line, Summit Road, aircraft handling and first-person play after 5c9114a

The owner reported flicker along building edges, a railway confined to the harbor, planes that rose vertically and steered like cars, and a summit road that went nowhere. They asked for first-person aiming, a view toggle in existing modes and new shooting games.

The second screenshot was Gem Ridge. Its three cave stones already lit a beacon. The new summit prompt explains the stones, and a signed six-metre bridge continues to College Green. Changed the returns at the ends of facade panels and doorways, separated ledges and roof borders, and filtered jagged shadows along the cladding. Checked the school from both sides in Chromium.

The existing streets left room for an elevated railway. I chose an approximately 873 m loop, a rising connection to the port siding and four lifts at College Green, Market Heights, South Beach and West End. Four trains stop for four seconds every twenty seconds. The map shows stations and moving trains. A party can wait, ride, request an exit, disembark or jump. Damaged spans close the service until repaired. The shared world save indexes the spans before reading damage. The derailment career retains its own siding.

I chose assisted flight to suit the short runways. Fixed wings accelerate before rotation. Pilots control bank, pitch and throttle, can stall and recover, and can request a forward descent, flare and rollout or go around. Helicopters retain terrain assistance and accept vertical input. Fixed an intermittent ambulance handoff where the vehicle was supported within a small contact gap. Adjusted the old takeoff tests to check runway travel and climb. Added a check that a passenger cannot abort the pilot’s takeoff.

Each player can switch view with B, slash, right-stick click or the on-screen crosshair. First person uses the eye ray for targeting and preserves barrel and cover checks. Quick Draw awards the first pistol hit. Blaster Ladder requires hits with four successive weapons. Both also accept the last survivor. The other modes keep their existing objectives. Updated the city plan, motion notes, roadmap, handoff, README and in-game guide.

Verification passed with npm run build and npm test in playground. The full suite covered 18 arenas, 20 job layouts, 60 four-player formations, weapon origins, camera orbit, demolition and rebuild of 143 pier and 28,006 harbor pieces, delivery, mode changes and controller simulation.

- World and travel checks passed with city-buildings-test.cjs, highlands-test.cjs, city-rail-test.cjs, city-travel-test.cjs, derailment-test.cjs, transit-test.cjs, crews-test.cjs, reload-test.cjs and world-test.cjs. Updated a stale cottage test to follow the actual roof supports. Confirmed four riders, cancellation, safe street exits, persistent damage and automatic reopening after crew repairs.
- Flight and driving checks passed with flight-test.cjs, vehicle-test.cjs, outdoor-vehicle-test.cjs, driving-test.cjs, work-vehicle-test.cjs, port-test.cjs, east-test.cjs and shifts-test.cjs. The go-around check uses a clear approach because the obstructed beach after the initial climb rejected landing.
- First-person and input checks passed with first-person-test.cjs, fps-input-test.cjs, battle-options-test.cjs, local-games-test.cjs, camera-test.cjs, views-test.cjs, devices.cjs, keys-test.cjs, pad-menu-test.cjs and menu-test.cjs. Packaged Chromium testing caught a pointer-lock race and firing while holding aim. Capturing the drag first and listening for both mouse buttons fixed those cases. Tested angled shots, muzzle obstruction, hit scoring, trigger edges, kart cockpit heading and independent local views.
- The private preview served the built HTML byte for byte. Packaged browser checks passed for pointer lock, sight zoom and simultaneous aim and fire, mobile view switching, both map scales, all 28 travel destinations listed, Harvest Hall and P2 travel to Bluewater Pier.

Rebuilt TumbleBay.html for main and the private preview. No public Sites release. Physical controller feel, real phone performance and device-specific shadow quality remain unverified. Next, fly the airport route with a controller, try the new battles in four-way split screen and check facade edges on a hardware GPU.

## Public Sites release of e39f895

Published GitHub main revision e39f895b23ca1f78c3b163c5865a6a0c885f80d9 to the existing public Tumble Bay site. The rebuilt HTML matched the tracked build byte for byte. Release did not require a separate gameplay test run at the owner's request. Sites confirmed version appgprj_6b2fc99b312481918955cddbfb53f2b3~appgver_0853a8d39dc8819189b72b6d6f46af76 succeeded from Site source 205653873aa070025ecd87f6f9788456867c4905. The physical playtest items above remain open.

## Playable HTML preview

Added /preview.html alongside the main Sites page. It serves the same standalone build from GitHub revision e39f895b23ca1f78c3b163c5865a6a0c885f80d9. Verified HTTP 200 and byte-for-byte equality with the packaged game. Sites confirmed version appgprj_6b2fc99b312481918955cddbfb53f2b3~appgver_ab6d3ef08b148191b1a24c58a2534cbb from source 204575c69e934ce6c5a1b8f16151d31bd068c955. Keep both HTML paths in sync on the next release.

## Split-screen harbor performance

Reduced distant detail in multiplayer, capped shared shadow refresh at about 15 Hz, capped harbor minimaps at 12.5 Hz and shared the citywide damaged-piece scan across local players. The lower refresh rates and LOD thresholds are tuning choices. Rebuilt TumbleBay.html. views-test.cjs reported 1,185 calls and 1,675,170 submitted triangles before this change versus 1,033 and 1,569,774 afterward at 960 × 600 in four separate districts. Scenery totals vary slightly with random props. district-render-test.cjs passed shadow, underwater, demolition and rebuild checks. repair-test.cjs passed target selection, occupied sites, spending and restoration. Next measure sustained frame pacing on a physical GPU with four active players.
Added adaptive split-screen 3D resolution for sustained slow frames. It reduces fill cost in 10% steps down to 70% of each dimension and restores detail in 5% steps. HUD text keeps its original resolution.
Final views-test.cjs passed with resolution reduction, recovery and solo restoration, four HUDs and four minimaps. An exploratory 12-frame software WebGL readback trial gave about 2.59 seconds per frame before and 2.58 seconds on the final build. Other test processes overlapped parts of the trials, so these timings do not establish an FPS improvement. Use the fixed geometry counts above for the reproducible workload comparison. Measure CPU and GPU time separately on player hardware next.
Published revision f9ffc3995cf9054d4d216da123c834e9b7f34303. Sites confirmed version appgprj_6b2fc99b312481918955cddbfb53f2b3~appgver_243b1b136af88191b0ca67e72451c607. The live /preview.html response matched the rebuilt standalone HTML byte for byte.

## Full swing loops, local wardrobes, basketball timing and Chrome performance

**Request.** Sync GitHub, let swings rotate all the way around, hide basketball power, improve Chrome performance in Open World, let joined players dress independently, match player colors to skins and stop CPU rivals from following eliminated players into water. Fast-forwarded main from e39f895 to e6a7c34 before editing.

**Completed.** The six playground seats and warehouse rope now loop in either direction. The rider follows the full circle, coasts with drag and launches on the tangent. Sunset Court keeps distance-based timing, rebounds and CPU shots. A raised ball shows the player is aiming. Only the shooter gets feedback after release. Battle CPUs check targets and platform support between decisions, retreat or retarget after a fall and check the landing before crossing a gap.

Each joined human has an independent wardrobe panel, cursor, rotation and saved profile. Roster changes work while paused. Both keyboard layouts and multiple controllers can change different pieces in the same frame. Bay Threads still locks purchases to the shopper. The model, menu swatches, map, personal scores, split-screen markers and personal equipment use the same skin selection. Red and blue still identify teams.

**Implementation choices.** Holding a direction supplies continuous torque. Drag controls angular speed. Basketball shows a result for 0.8 seconds and retains the previous timing windows. Narrow displays use one category at a time per player. Each preview copies from a shared render target on change. In Open World the physics grid omits kinematic overlap tests when nobody subscribes to them. Dynamic collision order and the 90 Hz step stay unchanged. Distant batches omit small details and skip shadow work outside the light volume. Solo now uses adaptive resolution, a 33 ms shadow interval and a 50 ms radar interval. Updated the city plan, motion notes, roadmap, handoff, README, in-game help and standalone build.

**Chromium comparison.** On Chromium 156.0.8078.79 with SwiftShader at 960 × 600, compared e6a7c34 to this build at the same fixed camera positions. Each CPU sample timed 360 simulation ticks after warmup. With one player, mean time per tick fell from 7.03 to 2.45 ms. With four it fell from 6.93 to 1.93 ms. Single-frame triangle counts fell from 410,726 to 337,222 solo and from 1,566,556 to 1,352,124 across four views. Draw calls increased from 274 to 277 and 1,036 to 1,049. In four frames with synchronous pixel readback, software rendering time per frame was essentially unchanged solo (1,166 to 1,166 ms) and decreased from 2,171 to 1,914 ms with four players. Random props and host load vary. These figures do not predict hardware FPS.

**Verification.** Rebuilt with `npm run build`. `npm test` passed, including collision order, controller drop-in, arena scoring, shared jobs, wardrobe physics and demolition. Updated the optional `node local.cjs --profile` benchmark to bound the time spent on repeated full scans. Stopped the older long run after the updated six-scene comparison passed. The solo scene sent 50 of 709 broadphase pairs to the solver pipeline. With an overlap listener, all 709 matched the full scan. An initial test after listener removal exposed Cannon's empty subscriber arrays. Checking subscriber counts fixed it and the tests now cover both paths.

All 26 additional Chromium scripts passed in playground, listed here without their .cjs extension.

- playgrounds-test, islands-test, basketball-test, cpu-test and battle-options-test
- wardrobe-test, menu-test, devices, keys-test, pad-menu-test, career-test, shop-test, trophies-test and saves-test
- world-test, district-render-test, views-test, camera-test, lighting-test, repair-test, gear-test, law-test, city-rail-test, traffic-test, transit-test and vehicle-test

The wardrobe scenarios used four simulated controllers, mixed keyboards and pads, disconnects, a paused rejoin, save reads, skin changes and independent resets. Inspected desktop and mobile layouts down to 320 × 568. The packaged private preview passed 28 travel listings, the city and ocean maps, Harvest Hall and separate P2 travel to Bluewater Pier.

**Release and next checks.** Rebuilt the repository HTML and refreshed the private preview. The public Sites release remains on f9ffc39. Check Chrome frame pacing on a hardware GPU in town and offshore, simultaneous wardrobe input on physical pads and phones, and the feel of basketball release timing and swing launches with local players.

## Dash, Bubble Lanes, the giant's arms and six ways to play Tug of war

**Request.** Starting at 0f39f75 on main, add dash, make the bowling ball at least ten times heavier at the same speed, get the pins falling, reconnect the giant's hands and keep the original tug game alongside five new challenges.

**Completed.** Dash moves the existing body on the ground, follows movement or facing and stops against a wall. It works in Practice Pier, Open World, arena battles and local games with normal on-foot movement. Bubble Lanes now uses a mass of 24 instead of 2.4 and retains the 14-unit launch speed. Spin follows the launch direction. The pin's foot, belly and head produce tipping and secondary contacts. Impacts make sound on contact. The ball drops out before a padded wall and fallen pins remain visible until the roll is scored. This change is specific to the ten-pin lanes. The beach ball job is unchanged.

Giant vs three now clears the last display scale before solving the arms. The shoulder regression failed on the second render before the fix. Both arms now stay attached during repeated renders away from the origin, turning and punching. In Tug of war, players can pick Pull on green, Button mash, Button sequence, Spin one stick, Spin both sticks, Aim and press or Mixed challenges. Each viewport shows the current seat's controls, with a second thumb stick on touch when needed.

**Tuning decisions.** The default dash inputs are 1, backslash, gamepad Y and a touch button. Both keyboard bindings can be changed. A 0.16-second burst on a 1.1-second cooldown gives room to dodge without taking away hit reactions or changing the sprint toggle. It does not activate in the air or while carrying cargo or people. Mixed starts with two green beats, then shuffles the other five without repeating one until all five have appeared. The timed game keeps its accelerating rhythm when selected on its own. Teams compare average effort at the same deadline. Signed stick movement filters out rapid rocking and the slower stick determines twin progress.

**Verification.** Rebuilt TumbleBay.html with `npm run build`. `npm test` passed, including 100 directional recoveries, combat and carry checks, all 18 arenas, local controllers, wardrobe physics, shared jobs and demolition. All 21 additional Chromium scripts passed in playground, listed here without .cjs.

- dash-test, bowling-test, monster-games-test, tug-challenges-test, tug-dodge-test, local-games-test, cup-test, battle-options-test, island-games-test and basketball-test
- devices, keys-test, pad-menu-test, menu-test, first-person-test, fps-input-test, wrestling-test, gait-test, movement-test, cpu-test and power-test

An immediate center release knocked down eight pins compared with five before the change. A wide miss scored zero. Three of 43 sampled release timings scored strikes. These were selected timings around the center line, not an estimate of the overall strike rate. Verified pin rotation before scoring, rack and lane isolation, and repeated giant poses. Checked mixed rotation, correct and incorrect button combinations, two keyboards, analog motion, four-player team scoring, CPU victories and cleanup. Inspected split layouts down to 720 × 460 and touch at 390 × 844 and 640 × 360. On the packaged private preview, emulated touch registered a dash, both circles turning at once in opposite directions and a complete four-button sequence. The preview made no external asset requests.

**Release and next checks.** The standalone HTML and the private preview include these changes. Public Sites remains at f9ffc39. The next playtest should use physical controllers, a phone and a shared keyboard to compare stick sensitivity, key rollover, dash distance, bowling control and CPU difficulty with four people.

## Public Sites release of d39f40b

Published GitHub main revision d39f40b48c832d02affa5cc709da60f24535c1c7 using its committed standalone HTML for both / and /preview.html. Sites confirmed version appgprj_6b2fc99b312481918955cddbfb53f2b3~appgver_3cf5c27f1e308191bc69e89fc365de0e from source aeb8fc6ed897c64e10d67466e472147d2794b57b. Skipped release tests at the owner's request. Preserved the earlier uncommitted wardrobe and battle edits in a local stash outside this release.

## Open World performance after f1f08fe

The request was to make the main Open World mode run better while preserving quality. The existing resolution policy, shadow and radar intervals, fog, visibility distances, terrain, weather, lighting, population, camera layout and 90 Hz physics are unchanged.

**What changed and why**

- The harbor was visiting 26,918 empty groups every frame. Their scenery was already in instanced draws. Keep the physics records and attach a group when it gains a visible child, including the first crack. Preserve the local transform for repairs.
- Pack off-camera casters behind the visible instances and submit them only for the sun. For opaque, orthogonal scenery boxes, draw the potential front face of each opposing pair. Keep the original corners, diagonals and normals, all six faces for shadow depth and the full mesh for moving props. An experimental water draw order was discarded after it changed shoreline pixels.
- Sweep moving candidates by their sphere bounds and restore Cannon's pair order. Use the existing spatial index for construction and explosions. Check nearby traffic in the same braking order, avoid redundant signal and pose updates, and restrict sliding door checks to possible obstructions.
- Track changes to piece health and capacity. Maintain a damage list in creation order for repair targets, maintenance and saving. Reuse unchanged roof surveys, with explicit invalidation for canceled repair previews. Existing strain and failure timers still advance on each physics tick.

**Comparison with f1f08fe**

Ran the same seeded `views-test.cjs --profile` harness on both versions in Chromium 156.0.8078.79 at 960 × 600. CPU preparation uses the median of five ten-frame batches with draw calls disabled, the simulation paused in place and the shadow map reused. Tick time is a separate average over 360 warmed-up simulation steps. Triangle counts come from real WebGL color passes across all active views.

| Measurement | Solo before | Solo after | Four before | Four after |
| --- | ---: | ---: | ---: | ---: |
| CPU preparation per frame | 21.04 ms | 7.21 ms | 40.69 ms | 22.29 ms |
| Simulation per tick | 1.43 ms | 1.00 ms | 1.83 ms | 1.31 ms |
| Submitted triangles | 338,388 | 261,462 | 1,354,314 | 1,092,576 |
| Draw calls | 279 | 279 | 1,052 | 1,052 |

**Verification**

- `npm run build` and `npm test` passed. The main suite covered ordered contacts, all 18 arenas, destruction and restoration of 143 pier and 28,006 harbor pieces, rocket cover, all 20 job layouts, independent outfits and four controllers.
- Additional Chromium checks passed in physics-grid-test, views-test, district-render-test, repair-test, construction-test, structures-test, crews-test, reload-test, saves-test, city-buildings-test, interiors-test, households-test, camera-test, lighting-test, street-life-test, traffic-test, world-test, islands-test, law-test, routines-test and vehicle-test. The new tests cover collision order and candidate counts, a repaired crack, damage ordering, abandoned roof work, braking across a band boundary and comparison with all six box faces.
- Seeded 640 × 400 WebGL readbacks at the pier, reverse view, market, valley, store, sea and high railway compared both fresh and reused shadows. Twelve of fourteen images matched byte for byte. The two high railway images each differed in three distant pixels by at most 2 of 255 per color channel. The five additional district test views matched the full-face reference exactly. The comparison used the same random job for both builds.
- The standalone HTML served on the private preview matched the build byte for byte. Tested all 28 travel listings, city and ocean maps, Harvest Hall and two-player travel to Bluewater Pier with no external asset requests.

**Limits and release**

SwiftShader rendered every frame on the cloud CPU. A separate 960 × 600 trial advanced the game by 17 ms per frame and blocked for a pixel readback after each render. A short four-frame trial went from 1,039 to 1,139 ms solo and from 1,826 to 1,873 ms with four views. Reversing the run order, warming up for four frames and holding W for twelve frames went from 1,054 to 915 ms solo and from 1,901 to 1,861 ms with four views. This software renderer was slow and variable. The CPU and geometry savings are measurable, but hardware frame rates remain unverified.

Rebuilt the standalone game for GitHub and the private preview. The public Site remains on d39f40b. Next, measure hardware-accelerated Chrome frame times on a walk and a drive through town, then repeat with four players in different districts and during a building collapse.

## Public Sites release of 1270a29

Published GitHub revision 1270a293138ba2c73be62fa08980c458de7b1369 using the committed standalone build. Both public routes matched the bundled HTML with a cache-busting query. Sites confirmed version appgprj_6b2fc99b312481918955cddbfb53f2b3~appgver_857aefb7b5548191aac9a0cb009f3b79. No gameplay tests were run for this deployment.

## Vehicle exits, helicopter takeoff, parking and camera after b5febcb

**Request.** Let players leave vehicles anywhere, spread vehicles out from the city center, pull the player camera back a little and make the helicopter lift off on RT alone.

**Work and tuning choices**

- Interact releases a driver or passenger immediately, including during takeoff, rollout, flight and offshore travel. Check the doors, corners and nearby dock before using the water or an airborne exit. A boxed-in rider can climb onto the chassis. If even the roof is sealed, use the normal recovery spawn. Clear old ground contact and allow 0.28 seconds of impact grace. A passenger takes control when the driver leaves.
- Preserve direct ship boarding on Interact. Dash gives boat riders a way to jump into the water beside a ship. During Air mail and Sky shepherd, Dash handles approaches and go-arounds so the aircraft action still operates the job equipment. Bus passengers can Jump out immediately or request the next stop.
- Use the existing rise input for helicopter takeoff, including RT, E, L and touch +. Release to hover. Require a fresh press after a landing to avoid relaunching with the trigger held.
- Move seven vehicles from the original waterfront to seven outlying stops. Keep six central vehicles and two at the docks for early rides, jobs and launches. The fleet still has 37 public vehicles and two private coupes. Travel shows the nearest available public ride within 16 m when opened.
- Increase default third-person distance by one metre across modes, retaining collision checks, speed pullback, manual zoom and first person. Update the city plan, motion notes, handoff, roadmap, controls and in-game help.

**Verification**

- Passed `npm test` and `npm run build` in playground.
- Passed vehicle-test (11 scenarios including sealed and open roofs), flight-test (8), maritime-test (11), transit-test (4), east-test (12), outdoor-vehicle-test (5), work-vehicle-test (3), vehicle-upgrades-test (2), vehicle-damage-test (4), city-rail-test (4), camera-test (4), first-person-test (7), dash-test (4), city-travel-test (4), driving-input-test and fps-input-test in Chromium.
- The private preview matched TumbleBay.html byte for byte. The standalone build passed all 28 travel listings, city and ocean maps, Harvest Hall and two-player travel to Bluewater Pier with no external asset requests. All 14 Harbor stops and six public ride labels were present and reachable at both 360 × 720 and 1280 × 720.

**Limits and release.** Rebuilt the standalone game for GitHub and the private preview. The public Site remains on 1270a29. Input checks used simulated controllers and touch. Next, try pilot transfer and RT on physical pads, check the ship and job actions on a phone and assess four-player framing on a hardware GPU.

## Standard and Mayhem after ce748a5

**Request.** Implement both proposed Battle Mode presets, larger arenas, more recoverable throws and temporary clouds immune to attacks. Keep Open World unchanged, sync GitHub and run a test build here.

**Work and decisions**

- Made Standard the default alongside Smash. Its damage filter accepts loose crates and marked buoys, posts and trees. Fixed cover, vehicles, moving hazards and platforms resist attacks. Scripted sinking decks still run. The Classic pads replace the mallet with the skip disc. Filter before shuffling so other pad sets also exclude mallets.
- Mayhem restores structural damage, platform strength options and mallets in the weapon pool. Both presets support all six regular arena games. Quick Draw and Blaster Ladder keep their dedicated weapons. The preset picker hides for Local Games, including Physics mayhem.
- Expanded the projected playable footprint of all 14 smaller layouts by 46.5–51.5%, excluding clouds and counting stacked tiles only once. Kept all four XL arenas and character sizes. Adjusted formations, hazards, markings and crate targets. Rush Hour roads now run 22 m each way from the center.
- Tuned horizontal rival throws to 70% in Standard, rising to 92% with a full powered throw, and 120% in Mayhem. At rest an overhead throw on Breakaway Bay launches at about 4.62 m/s in Standard and 7.92 m/s in Mayhem. Players can catch one exposed edge per fall with either grip and have 1.65 seconds to press Jump. Cargo keeps its original throw physics.
- Both presets use one timer per cloud. Landing gives two solid seconds before a one-second shake, fade and warning. After eight seconds without support the cloud comes back when clear, fading in over 0.6 seconds. No attack can damage a battle cloud. Pier and Open World clouds retain their previous behavior.
- Updated the controls, in-game help, motion notes, roadmap and handoff. Rebuilt the standalone game and served it on the private preview.

**Verification**

- Passed `npm run build` and `npm test` with 14 groups. Coverage included 60 four-player formations, both rotations, all ten crate-drop arenas, 90 weapon pads, the 11 rotors, demolition and rebuild of 143 pier and 28,006 harbor pieces, all 20 job layouts and four-player input.
- Passed 14 new Chromium scenarios across arena-scale-test, battle-presets-test, cloud-test and battle-throw-test. Checked every arena under both damage rules, center and edge throws, powered throws in both directions, grip recovery and expiry, cloud immunity, shared drops, blocked returns, split-screen fading and transitions to both free-play areas.
- Passed cpu-test, battle-options-test, pad-menu-test, camera-test, first-person-test, local-games-test, movement-test and wrestling-test. Checked controller selection of both presets, the full 26-game picker and the original eight local competitions.
- The standalone preview matched TumbleBay.html byte for byte. Started both presets and verified the Standard picker fit at 320 × 568, 360 × 720, 844 × 390, 960 × 650 and 1280 × 790. Switching back to Mayhem restored the chosen deck strength. No external asset requests or game script errors occurred in that check.
- Passed `node menu-test.cjs` on the packaged build, including the live Beacon Spin drop warning, arena previews, controller menus, mode changes, Open World jobs and settings persistence.

**Limits and release.** Input and viewport checks used Chromium, simulated controllers and emulated touch. No physical controllers or phone were available. The private preview and GitHub build include the changes. The public Site remains on 1270a29. Next, compare throw distances and ledge timing with human opponents, especially on four-way split screen.

## Rendering and simulation performance after dc2dc81

**Request.** Aim for a tenfold speedup across the game while keeping visual quality and gameplay intact.

**Implementation**

- Share unchanged geometry across players, costumes, vehicles and props. Bake moving shells from private copies. Batch matching arena, pier and character meshes with the original model-view and normal transforms. Keep damage, costume changes and first-person visibility live.
- Update visible roots once per pose and skip inactive modes. Collect city bounds during the first view and revisit them for underwater visibility. Check groups of cells against the sun and each camera. Allocate viewport buffers as needed and invalidate all affected views on damage and repairs.
- Reduce repeated terrain, road, radar, fire spread and roof checks. Reuse two triangle grids across 411 terrain patches. Keep local heights and normals independent for excavation.
- Reject separated collision pairs early, index placement obstacles, use Cannon body indices for membership and remove groups of bodies together. Keep the 90 Hz tick, solver, impulses and ordering. An experimental solver cache gave inconsistent savings and was left out.
- Keep antialiasing, device pixel ratios, adaptive resolution thresholds, draw distances, shadow quality and update schedules at their previous values. Add a reproducible browser benchmark and update the roadmap, handoff and motion notes. No controls or city plan changed.

**Quality checks**

- Compared 14 seeded 640 × 400 Open World readbacks against dc2dc81. The PNGs matched byte for byte at spawn, facing away, by the market, in the valley, inside the store, at sea and on the hill with both fresh and reused shadows.
- The arena renderer passed 11 WebGL comparisons with matching color and shadow triangle counts. These cover Practice Pier, four fighters with different clothes, Beacon Spin, cracks, a shattered panel, Lantern Heights, bowling and a rematch. The comparison allows up to 24 different edge pixels at 440 × 270 with a maximum channel change of 32/255. Lantern Heights went from 1,092 to 215 color calls and 745 to 169 shadow calls in its high camera.
- The isolated physics replay matched all 11 reference snapshots of body order, sleep, poses, velocities, contacts and impulses. The four-ragdoll Tidal Works case filtered 449 candidates instead of 11,832 and still yielded 119 pairs. All 411 terrain patches matched in the paired comparison. All 23,937 rain streaks matched, as did 80 fire sets, 14,293 painted floor transforms and 18 radar captures.
- Passed `npm run build` and the 14 gameplay groups in `npm test`. Passed battle-presets-test, arena-render-test, cloud-test, battle-throw-test, menu-test, wardrobe-test, first-person-test, camera-test, physics-grid-test, reload-test, repair-test, views-test, lighting-test, district-render-test, bowling-test, local-games-test, vehicle-damage-test and world-test. The packaged menu test exercised controller inputs, saved outfits and settings, a live crate warning and switching between game modes.
- Passed 21 scenarios across country-map-test, islands-test and terrain-test. The final district tests checked interleaved viewport buffers, sun and underwater passes, intact scene children, damage and rebuilding in multiple views. The lighting test counted one active city transform per four-view frame and zero after returning to the pier.
- Verified that the private preview serves the generated TumbleBay.html byte for byte.

**Measured route**

Ran `node performance.cjs` with Chromium 156 and SwiftShader at 640 × 400 from the old and new playground directories in sequence. Both used the same route, inputs, seed and full render scale. A first trial showed slightly different geometry totals after joining the city. Both builds now begin the benchmark with the same simulated clock to avoid a one-tick discrepancy at a floating-point boundary. A direct four-player comparison matched all four viewport PNG regions exactly. The table shows median CPU milliseconds per moving frame from seven ten-frame batches. It includes simulation, camera turns, scene setup, material and buffer work, HUD and scheduled shadow updates. Actual pixel draws were disabled during timing. Color calls and triangles came from a separate fully rendered frame in each scene.

| Scene | Players | Before (ms) | After (ms) | Speedup | Color calls before → after | Triangles in both |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Open World | 1 | 25.30 | 14.49 | 1.75× | 279 → 268 | 252,564 |
| Open World | 4 | 45.04 | 28.52 | 1.58× | 1,041 → 909 | 1,084,538 |
| Practice Pier | 4 | 42.45 | 7.79 | 5.45× | 2,583 → 795 | 739,892 |
| Lantern Heights | 4 | 39.23 | 8.67 | 4.52× | 3,338 → 594 | 513,772 |
| Tidal Works | 4 | 48.40 | 8.19 | 5.91× | 2,344 → 573 | 465,956 |

World setup took 6,351 ms before and 3,463 ms after. The following one-off timings come from the end of the route. They measure individual bursts of work and can vary with CPU load.

- Checking 200 placements took 1,357.3 ms before and 3.9 ms after (348×). Both builds reported 50 blocked locations.
- Building the first rain buffer took 545 ms before and 16.5 ms after (33.0×).
- Processing 450 hits and the resulting collapse took 313.4 ms before and 18.8 ms after (16.7×). Both builds removed 836 bodies.

**Limits and release**

The whole-game 10× target remains open. Shared cloud CPU times vary, and SwiftShader cannot establish frame rates on a hardware GPU. Use a hardware Chrome GPU and a phone next to test frame pacing and memory over a long four-player session with rain, travel and demolition. This update is for GitHub main and the private preview. The public Sites build remains at 1270a29.

## Further Open World optimizations after e671ac9

**Request.** Find further opportunities to improve performance after the previous pass. Keep the same gameplay and graphics quality.

**Changes**

- Profiled moving solo and four-player views in Chromium. The renderer still visited 353 terrain and grass pairs before checking camera visibility. It also resent unchanged leading blocks of instance transforms and colors when distant scenery changed.
- Grouped the terrain and grass bounds, cached static sunlight coverage until refresh and limited buffer updates to changed data and the following blocks. Kept any pending shadow-only updates. Rebuilt field bounds using all instances after excavation so grass returns even if the previous camera hid it.
- Replaced retained scenery matrices, colors and individual visibility closures with the exact packed float values and references to signed detail levels. Kept original construction precision for world bounds. The intact cell doubles as its full-detail render block.
- Shared repeated wheels, pedestrian coats and coarse indices. Baked rigid triangles directly into the final arrays and kept chassis edits private. Skipped redundant canvas changes and off-screen railway painting on the minimap. Fixed a crash when a destroyed ship deck named dock has no floor record.
- Added buffer update counters and a separate memory option to `performance.cjs`. An experiment caching every moving object's transform offered little benefit even in a still pose, so it was left out. No changes to the fixed step, controls, city layout, graphics settings or visibility ranges.

**Focused comparisons**

- The entry snapshot from `node performance.cjs --memory` after garbage collection went from 306,016,876 to 253,908,764 JavaScript heap bytes. Backing storage grew from 157,841,394 to 160,366,595 bytes. The two counters together fell by 49,582,911 bytes (10.7%). They exclude GPU and browser-process memory.
- All 852 sampled models matched their original vertex attributes. Unique geometries in the sample fell from 542 to 403, saving 11,913,264 bytes of geometry data. This contributes to the memory result above. Four alternating comparisons of rigid baking and distance indices gave a combined median of 805.85 ms before and 317.05 ms after, with 2,575,608 vertices and 796,050 indices matching exactly.
- All 252 radar and chart comparisons matched pixel for pixel across pristine, damaged and restored city states. Median CPU time per moving minimap on the mixed route fell from 0.415 to 0.323 ms intact and 0.704 to 0.450 ms damaged.

**Verification**

- Passed `npm run build` and `npm test` (14 groups), plus country-map-test, city-rail-test, rigid-model-test, vehicle-damage-test, vehicle-upgrades-test, east-test, street-life-test, shifts-test, vehicle-test, views-test, terrain-test, lighting-test and district-render-test. The render test compared interleaved views with full buffer uploads and full-face geometry. The terrain test excavated and restored a field after a distant view set its visible blade count to zero.
- Repeated `node local.cjs --demolition` with compact storage, including destruction and rebuilding of all 143 pier and 28,006 harbor pieces. Compared 14 final 640 × 400 WebGL frames with e671ac9 across seven locations with refreshed and reused shadows. All PNGs matched byte for byte.
- Rebuilt the standalone game and verified that the private preview serves the same bytes.

**Browser route**

Ran the updated `performance.cjs` in sequence from e671ac9 and this checkout using Chromium 156 and SwiftShader at 640 × 400. Calls and triangles matched in all five rendered scenes. Open World entry took 5,691 ms before and 5,137 ms after. For the 70 moving frames, the counters measure vertex and instance buffer sub-updates. The CPU times include simulation, camera turns and renderer setup with pixel drawing disabled.

| Scene | Players | Updated bytes before | Updated bytes after | CPU ms per moving frame before | After |
| --- | ---: | ---: | ---: | ---: | ---: |
| Open World | 1 | 66,597,436 | 37,053,424 | 14.62 | 16.76 |
| Open World | 4 | 179,131,580 | 102,721,788 | 31.90 | 30.01 |
| Practice Pier | 4 | 38,314,032 | 38,314,032 | 13.93 | 9.96 |
| Lantern Heights | 4 | 48,304,396 | 48,304,396 | 10.63 | 9.59 |
| Tidal Works | 4 | 41,058,380 | 41,058,380 | 13.93 | 8.73 |

Open World sub-update bytes fell by 44.4% solo and 42.7% in four views. CPU timings varied even in the three scenes with unchanged buffer totals. The separate solo physics sample varied from 0.765 to 1.48 ms per tick despite no solver changes.

To check the solo slowdown, ran a second seeded comparison with both builds loaded and alternated which page ran first over twelve batches of 20 moving frames per build. Solo median CPU time was 13.87 ms before and 13.56 ms after, with means of 14.17 and 14.33 ms. The four-view median went from 23.98 to 20.34 ms, with means of 24.72 and 21.11 ms. Solo CPU results are inconclusive. The clearest gains are lower city memory, less upload traffic and reduced four-view CPU time.

**Limits and release**

These measurements do not establish a hardware FPS gain. The 10× whole-game goal remains open. Next, measure sustained frame pacing and CPU and GPU memory on a hardware Chrome GPU with four local players driving through a storm and returning after large-scale demolition. The changes are for GitHub main and the private preview. The public Sites build remains at 1270a29.

## Rendering and city simulation after 38282d4

**Request.** Make another optimization pass while preserving the previous quality. Keep the repository and private build current.

**Changes**

- Profiled moving Open World cameras in Chromium. Collecting district models took about 22% of the solo sample. The renderer now checks a whole model against the camera and sun before updating its parts. Selected conservative bounds for vehicles, people, railway props, traffic signals and housing. Preserved the original draw order. A later camera can be the first to need the model.
- In Practice Pier and Battle Mode, combined scenery matrices into one WebGL update per visible batch. Sent only the active part of the color and shadow buffers, each with its own count. Shared world bounds across cameras for the same pose. Character rigs keep independent buffers.
- Kept the traffic index between ticks while its spatial bands and registration count stay unchanged. Look up live positions, preserve braking priority and reject distant objects before exact clearance checks. Apply resident arm rotations once after deciding the final pose.
- Added automated tests for model bounds, second cameras, off-screen shadows, individual mesh rendering, WebGL update ranges, moving and replaced pedestrians and diagonal obstacle clearance. Added `node performance.cjs --transforms` for repeatable Open World counters. Kept the 90 Hz step, contact rules, graphics settings, detail distances, map, controls and content unchanged.

**Focused comparisons**

- In a seeded 120-frame camera turn, Three's updateWorldMatrix calls fell from 666,439 to 380,843 solo and from 678,031 to 510,729 in four views. Both runs submitted the same draw calls and triangles, with 29,188 calls and 36,506,562 triangles solo and 62,439 calls and 80,844,646 triangles in four views.
- A separate Practice Pier and Battle Mode comparison matched every RGBA byte and draw, triangle and shadow counts in 13 views, including moving cameras, damaged panels and a rematch. The WebGL regression checked 118 color and 28 shadow updates, including 71 partial uploads.
- A paired run isolating the simulation changes matched sampled state over 54,000 traffic steps, 30,000 city steps and 1,920 driving ticks each for one and four players. Across 900 four-player city steps, Math.hypot calls fell from 278,100 to 40,500, Map.get calls from 349,266 to 179,718 and Euler-to-quaternion updates from 255,511 to 212,874.
- The committed 70-frame transform benchmark uses a shorter route with a different warm-up. It recorded 387,839 → 242,666 calls solo and 394,867 → 324,910 with four players. Draws and triangles matched throughout the moving sample (18,172 and 18,387,064 solo, 44,178 and 52,449,466 with four players).

**Verification**

- Passed `npm run build` and all 14 groups in `npm test`, including demolition and rebuilding of 143 pier and 28,006 harbor pieces. Passed lighting-test, district-render-test, district-models-test, arena-render-test, views-test, derailment-test, law-test, vehicle-test, vehicle-damage-test, households-test and world-test. Also passed all 12 scenarios in street-life-test, traffic-test and routines-test.
- Rechecked the final build against 38282d4 in Chromium with SwiftShader. All 14 Open World images matched byte for byte at 640 × 400 across seven locations, each with a fresh and reused sun map. Compared the grouped and individual mesh paths in five views, including a swimmer, and checked damage and restoration. The private preview served the same bytes as the rebuilt standalone file.

**Browser timings and WebGL transfers**

Ran the same `performance.cjs` sequentially against 38282d4 and this checkout. The five reference views matched in draw calls and triangles. Open World entry took 4,584 ms before and 3,958 ms after. All 200 placement checks yielded the same blocked total (50) and the impact queue removed 836 bodies in both builds. The following counts cover 70 moving frames. Timings include CPU preparation, uploads and simulation with rasterization skipped.

| Scene | Players | Buffer updates before → after | Updated bytes before → after | CPU ms per moving frame before → after |
| --- | ---: | ---: | ---: | ---: |
| Open World | 1 | 1,501 → 1,501 | 37,053,424 → 37,053,424 | 13.65 → 14.98 |
| Open World | 4 | 6,053 → 6,053 | 102,721,788 → 102,721,788 | 22.09 → 26.80 |
| Practice Pier | 4 | 19,633 → 9,671 | 38,314,032 → 23,137,472 | 8.89 → 8.51 |
| Lantern Heights | 4 | 26,257 → 11,603 | 48,304,396 → 33,686,804 | 7.26 → 11.52 |
| Tidal Works | 4 | 21,369 → 10,075 | 41,058,380 → 24,938,956 | 7.48 → 8.52 |

Four-player Pier and Battle Mode buffer updates fell by 51–56% and bytes by 30–40%. The sequential CPU sample was slower in four scenes. Open World camera preparation alone went from 11.34 to 8.10 ms solo and 19.48 to 17.45 ms in four views.

To check timing variability, loaded both builds together and alternated which page ran first over 12 batches of 20 moving frames. Repeated with the page creation order reversed. Each page had a 35-frame warm-up. For solo Open World the paired medians were 16.07 → 11.69 ms and 12.72 → 10.52 ms. For four views they were 31.53 → 23.54 ms and 22.54 → 20.67 ms. The combined median of all 24 batch averages fell from 15.13 to 11.46 ms solo (21 of 24 improved) and from 24.89 to 23.31 ms with four players (17 of 24 improved). The four-player results fluctuated more, including a slower mean in the reversed run.

One paired four-player run over 12 batches per scene gave 6.46 → 6.47 ms on Practice Pier, 9.31 → 7.29 ms on Lantern Heights and 8.79 → 8.00 ms on Tidal Works. Pier timing was essentially flat. The differences between these runs and the sequential sample make buffer and transform counts the more reliable measures of saved work.

**Limits and release**

These samples use software WebGL. They establish the changes in CPU work and transfers for these scenes only. The 10× whole-game target remains open. Next, measure sustained frame pacing and GPU memory on a hardware Chrome GPU and a phone, including four cameras switching to first person and returning to an arena after demolition. This build is for GitHub main and the private preview. The public Sites build remains at 1270a29.

## Public Sites release of 696c799

Published GitHub main revision 696c799c77ccf3cd690c74462be7029dcf25c4dd using the committed build. Both public routes matched the standalone HTML byte for byte with the deployment-specific query. Sites confirmed version appgprj_6b2fc99b312481918955cddbfb53f2b3~appgver_2b8a67d2eed4819188a672c03eb8a17a from source 6acfbaf6a7d8dcd2a5f3244f7494115db1a48ce1. No gameplay tests were rerun. Hardware performance checks remain open.

## Four-player Open World performance after cd805d7

**Request.** Optimize Open World further, especially with four players, while preserving quality. GitHub main had advanced to cd805d7, which recorded the public deployment of 696c799. Used that checkout as the baseline.

**Decisions and changes**

- Profiled solo and four moving views. The 55-frame four-camera sample sent 66,590,460 bytes of WebGL vertex and instance buffer updates. Distant static boxes accounted for 48,396,876 bytes. Moved the largest box batches to a shared, immutable float texture. Cameras now send a four-byte index per visible box in the original order. Both color and depth shaders recover the original transform and tint. The regular path remains available for smaller batches.
- A prototype using separate near and distant materials changed one pixel in each of two test frames. Switched both passes to the same material and table. The final split-screen comparison matched all bytes.
- Reuse the static lists for unchanged views. Track sun refreshes, camera movement, view settings and edits independently. Cache the original world bounds of fixed signal and building meshes and rigid rail sections. Keep moving parts and damage decals on the regular traversal.
- Skip impossible collision pairs and test vertical wheel probes against current surface bounds before asking Cannon for precise hits. Preserve contact order. Avoid redundant HUD mutations and minimize canvas font setup. Keep the same radar refresh, resolution, shadows, fog, visibility ranges, 90 Hz physics, handling and controls.

**Focused comparisons**

- Four-player comparisons isolated the physics changes over 1,740 ticks each on foot and driving. Sampled body states, contacts, suspension, grip and vehicle attitude matched. Over the first 300 driving ticks wheel-ray intersection calls fell from 104,752 to 4,800 and broadphase tests from 92,350 to 24,746. On foot broadphase tests fell from 199,015 to 40,355.
- Across 100 four-player frames the sampled HUD went from 1,700 DOM mutations and 81 style recalculations to zero of either. Font assignments fell from 1,008 to 168. All 252 sampled map and minimap images matched byte for byte across intact, damaged and restored layouts.
- Compared ten 640 × 400 split-screen WebGL frames with the baseline. All 40 viewport submissions matched draw, triangle, line, point and shadow counts. All 19,456,000 RGBA bytes matched across those frames and 40 radar buffers. Tested separated and turning cameras, first- and third-person play, fresh and reused shadows, sunset, rainy night, damage, repair and two swimmers with two dry players.

**Verification and measurements**

- Added and ran `node split-visual-test.cjs` against the previous checkout. It reproduced the exact matches across all 19,456,000 RGBA bytes and the draw statistics. Rebuilt the standalone game and verified that the private preview served the same bytes.
- Passed `npm run build` and all 14 groups in `npm test`, including four-player demolition and rebuilding of all 143 pier and 28,006 harbor pieces. Passed district-render-test, district-models-test, interiors-test and views-test. All 14 solo images matched the previous build at seven locations with fresh and reused shadows.
- The simulation checks passed all 22 scenarios in physics-grid-test, trunk-test, outdoor-vehicle-test and vehicle-test. The HUD checks passed all 19 scenarios in country-map-test, transit-test, heists-test and first-person-test. Added checks for stationary cameras, damage, repair, the P4 shop prompt after someone leaves, inactive collision masks and suspension over a rotated support.
- Ran `node performance.cjs --transforms` on both revisions. The moving sample turns each camera for 70 frames with full CPU preparation and buffer transfers. Calls and triangles matched. The counters exclude initial allocations and the one-time upload of the box data texture. The additional resident texture trades GPU memory and vertex texture reads for smaller recurring transfers.

| Players | Updated buffer bytes before → after | Matrix updates before → after | Moving draw calls | Moving triangles |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 37,053,424 → 7,589,440 | 242,666 → 219,077 | 18,172 | 18,387,064 |
| 4 | 102,702,332 → 18,016,868 | 324,910 → 252,012 | 44,178 | 52,449,466 |

Four-player recurring buffer bytes fell 82.5% and matrix update calls fell 22.4%. Solo reductions were 79.5% and 9.7%. The isolated frozen-frame timing from the same run varied from 5.62 to 5.45 ms solo and 11.23 to 12.14 ms with four players.

**Moving-camera timings**

Loaded the reference and candidate together. Alternated the first page to run over 12 paired batches of 20 moving frames after 35 warm-up frames. Repeated with the page creation order reversed. These CPU samples include simulation, culling, HUD, shader setup and buffer transfers. They skip rasterization.

| Players | Median CPU ms per frame before → after | Mean before → after | Faster paired batches |
| ---: | ---: | ---: | ---: |
| 1 | 8.01 → 7.75 | 8.53 → 8.01 | 19 of 24 |
| 4 | 15.51 → 14.16 | 15.54 → 14.69 | 15 of 24 |

The four-camera median fell 8.7% across all batch averages. Individual runs varied. The first page order gave 15.98 → 15.07 ms and the reverse order gave 14.71 → 13.61 ms.

**Limits and release**

With rasterization enabled, six paired four-player frames in Chromium SwiftShader at 640 × 400 had median times of 1,573.45 → 1,601.45 ms and means of 1,584.32 → 1,575.70 ms. This short software-rendered sample showed no clear improvement in complete frame time. The texture approach saves recurring transfers while requiring a one-time upload and extra vertex texture reads. Hardware FPS, GPU memory and the 10× whole-game goal remain unverified. Next, measure sustained frame pacing and graphics memory on a hardware Chrome GPU and a phone with four players driving in rain, demolishing scenery and switching views.

The source, tests, documentation and rebuilt standalone game are for GitHub main and the private preview. The public Sites build remains at 696c799.

## Four-player Open World frame rate after 5846706

**Request.** Improve actual four-player Open World FPS without lowering quality. The previous pass measured CPU and transfer savings while complete software-rendered frame times stayed mixed. This time the main comparison includes WebGL rasterization.

**Profiling and changes**

- Isolated categories of draws in a scratch copy. With a fixed four-player camera layout, skipping static boxes reduced a 1,485 ms frame to 646 ms in one diagnostic run. No draws are disabled in the shipping build.
- The large static box batches now draw 16 unit boxes per WebGL instance. Each matrix carries 16 original table indices. Kept face order, materials, transforms, shadows and the logical box list exposed through the mesh. Incomplete groups use clipped padding and the shadow-only list starts on its own boundary.
- Intersect each camera with the complete possible wave displacement over the original irregular grid. Submit only the water strips that could be visible. Terrain meshes retain their vertices and shared indices, trimming wholly invisible rows using current height bounds. Grass remains independent. Neither change alters the physical surfaces.
- Rejected an extra per-box street-corner check. It saved about 3.5% more submitted triangles on the four-camera route but raised recurring buffer bytes from 18,045,560 to 20,558,624 and added CPU work. Kept the simpler cell selection.
- Added a paired full-render benchmark and an optional `--culling` mode for the pixel comparison. The normal comparison still checks exact submission counts. The new mode allows fewer calls and triangles and still checks all pixels, lines, points and shadow draw counts. No changes to adaptive resolution, antialiasing, detail, draw distance, shadow settings, 90 Hz physics, gameplay or controls.

**Full-render benchmark**

Ran `node split-fps.cjs /path/to/5846706/playground --frames 10` in Chromium with the SwiftShader software renderer. Both builds used 640 × 400, four moving cameras at full render scale and three shadow refreshes per route. Alternated the builds after two warm-up frames. Each timed frame includes a blocking WebGL read to finish the GPU work. The simulation clock advances by 1/60 s per sample. Browser presentation is outside this timing.

| Route | FPS before → after | Mean ms before → after | Median ms before → after | p95 ms before → after |
| --- | ---: | ---: | ---: | ---: |
| Separated | 1.157 → 1.438 | 864.49 → 695.21 | 841.25 → 654.05 | 1,073.70 → 1,129.10 |
| Downtown | 0.632 → 0.791 | 1,582.86 → 1,264.59 | 1,560.20 → 1,241.55 | 1,872.90 → 1,449.60 |

Throughput rose 24.3% on the separated route and 25.2% downtown. With ten frames the p95 value is the slowest sample, which got worse on the separated route. Color draw calls remained at 4,685 and 8,589 respectively. Color triangles fell from 5,423,278 to 4,471,316 and from 10,969,804 to 10,123,282.

A second Chromium check at 960 × 600 used the separated spawn positions with their default headings. Each frame waited for the next browser animation callback. A blocking read at the end of each six-frame block confirmed all work had completed. Ran two blocks per build in reference, current, current, reference order after warm-up. With all four views rendering at full scale, 12 frames took 20.990 s before and 17.126 s after. This gave 0.572 → 0.701 FPS (+22.6%). No browser or WebGL errors occurred. The simulation again used a fixed clock.

**Verification and release**

- Rebuilt twice with `npm run build` and confirmed identical output. All 14 `npm test` checks passed, including four-player demolition and restoration of 143 pier and 28,006 harbor pieces.
- Passed `district-models-test.cjs`, `lighting-test.cjs`, `terrain-test.cjs`, `district-render-test.cjs`, `interiors-test.cjs` and `views-test.cjs`. Checked 48 water views covering 559,872 cells, partial box groups, shadow-only casters and terrain after digging and reset.
- `node split-visual-test.cjs /path/to/5846706/playground --culling` matched all 19,456,000 RGBA bytes from ten four-player scenes and all 40 minimaps. Coverage included rain, city damage, restoration, underwater views and shadow reuse.
- The private port 3000 preview served the same bytes as TumbleBay.html. The public Sites build remains on 696c799.
- This machine has software WebGL. The short runs show a rendering gain here. Hardware GPU performance, sustained frame pacing and the wider speed target are still open. Next, check four-player rainy downtown driving and destruction on desktop Chrome with a GPU and on a phone.

## Four-player Open World frame pacing after bd03fff

**Request.** Eliminate frame drops with four local players and preserve visual quality. The previous ten-frame benchmark included a slower worst frame on the separated route. This pass tracks the 95th percentile, maximum and the gap between the median and the 95th percentile over longer runs. Desktop GPU and mobile frame rates remain unverified.

**Changes and checks**

- The original glass draw sent 1,492 panes per camera. Kept its transparent sort sphere, pane order and exact matrices. Test consecutive groups and then the panes against the full camera frustum with a small rounding margin. Keep an independent list per player and refresh it after wall damage, repair or camera changes. The first separated frame submitted 127 pane instances across the four cameras, down from 5,968. The first downtown frame used 405.
- Reuse the eight exact corner positions of a box for the depth pass. Keep every original triangle, face order and shadow refresh. Reuse static light coverage only while the projection and shadow state match. Close vehicle and resident models share repeated vertices through an index while preserving the original expanded data for dents and independent paint.
- Read the solver contact list once per fleet update, retaining its original order for both vehicles. A new test initially sampled parked cars after they had gone to sleep. Waking them before a real simulation step supplied contacts for the check. All 12 vehicle scenarios then passed.
- Health and excavation revisions let autosave skip rebuilding an unchanged snapshot. A storage failure always retries. The regression damaged 4,096 pieces, changed the terrain and verified zero collection scans on 30 unchanged saves, then checked another edit to the same cell, write failure, retry and crater reset.
- Decode bundled audio bytes with native base64 support and a direct loop on older browsers. In a separate Chromium microbenchmark, two warm-ups and 16 alternating samples per build measured the synchronous byte conversion for Boardwalk Bounce. The median fell from 65.7 ms to 0.85 ms and the slowest sample from 188.6 ms to 3.0 ms. This excludes asynchronous audio decoding and playback. The same test with an unchanged 4,096-piece save went from 0.6 ms median to below the timer's precision.
- Left image quality settings, adaptive resolution, detail, antialiasing, fog, day cycle, physics frequency, save cadence and all game controls unchanged.

**Rendering trials**

The first paired run included glass, shadow and model changes. When players were separated, the 95th percentile fell from 797.5 to 614.8 ms. Downtown, the mean fell from 1,104.3 to 1,072.9 ms but p95 rose from 1,301.7 to 1,308.0 ms and the slowest sample rose from 1,308.0 to 1,379.8 ms. This motivated another pass on dense views.

Tried 16 spheres or cylinders per instance in a scratch build. A short downtown test submitted 0.9% more color triangles due to unused slots. Switched to groups of four for these shapes, sharing one 16-index matrix across four instances and clipping unused slots. Batches of 320 or fewer keep their original path. This is a rendering choice. All source geometry, lighting, damage ownership and distance bands are preserved.

**Paired measurements of the final code**

Ran `node split-fps.cjs /path/to/bd03fff/playground --frames 28 --samples` in Chromium with WebGL 2 on ANGLE Vulkan SwiftShader. Each sample included four moving views at full 640 × 400 render scale and a blocking read to finish rendering. The builds alternated with the same seeded gameplay, fixed 1/60 s clock steps and two warm-ups. Each route included seven shadow refreshes per build. These timings exclude display presentation. The 28-frame p95 is the second slowest frame.

| Route | FPS before → after | Median ms before → after | p95 ms before → after | Worst ms before → after |
| --- | ---: | ---: | ---: | ---: |
| Separated, 28 frames | 1.753 → 1.829 | 550.15 → 536.70 | 701.70 → 772.10 | 756.60 → 812.00 |
| Downtown, 28 frames | 0.906 → 0.938 | 1,067.70 → 1,041.10 | 1,426.20 → 1,326.30 | 1,540.70 → 1,344.60 |
| Separated, 84 frames | 1.870 → 2.019 | 520.30 → 488.80 | 609.90 → 583.40 | 990.70 → 768.80 |

The 28-frame sample improved downtown p95 by 7.0% and worst time by 12.7%. With players separated, the same short test recorded a 10.0% slower p95 and 7.3% slower maximum despite a lower median. To check this variation, ran the unchanged build with `--route separated --frames 84 --samples`. The longer run improved p95 by 4.3%, worst time by 22.4% and throughput by 8.0%. The gap from the median to p95 still rose from 89.6 to 94.6 ms. Across the 21 frames with shadow refreshes, p95 rose from 636.4 to 763.1 ms while the median fell from 562.2 to 505.5 ms. Retained the four-shape groups for lower peak upload work and fewer submitted instances. Occasional slow frames remain. These short software-rendered comparisons do not predict a device's sustained FPS.

**Work per frame**

Counted geometry and uploads separately on the same pair of 28-frame routes. This diagnostic bypassed WebGL rasterization. Its timings are excluded from the FPS results.

| Counter | Separated before → after | Downtown before → after |
| --- | ---: | ---: |
| Window instances over 28 frames | 167,104 → 3,179 | 167,104 → 10,833 |
| Static and dynamic district sphere and cylinder instances over 28 frames | 22,747 → 8,070 | 56,079 → 19,239 |
| Total color triangles | 12,126,000 → 11,829,650 | 27,132,494 → 26,872,740 |
| Largest single frame of WebGL buffer updates in bytes | 318,512 → 304,048 | 498,484 → 416,844 |

**Verification and release**

- Rebuilt TumbleBay.html and compared the private preview response against the file byte for byte. All 14 core checks passed, including demolition and rebuilding of 28,006 harbor pieces, all control slots, local matches and mode changes.
- Passed district-models, district-render, interiors, views, city-buildings, lighting, terrain, rigid-model, vehicle, driving, vehicle-damage, vehicle-upgrades, ledger and audio browser tests. Checked support order, window selection and destruction across four slots, index and shadow corner identity, partial uploads, all three songs and 14 effects and ambience clips.
- `node split-visual-test.cjs /path/to/bd03fff/playground --culling` matched 35,840,000 RGBA bytes from ten rendered four-player views, 40 minimaps and ten complete shadow maps. Tests include rain, reused sun maps, first person, underwater scenes, damage and rebuilding. No camera submitted more triangles or draw calls in these comparisons.
- The release for this session is GitHub main and the private preview. The public Sites build remains on 696c799. Next, measure sustained play on hardware Chrome and a phone, especially rainy downtown driving, major demolition and travel between districts.

## Public Sites release of 73b3af3

Published GitHub main revision 73b3af33486146d9b1e1128b0dfdbb299253686b using the committed build. Both public routes matched the standalone HTML byte for byte with the deployment-specific query. Sites confirmed version appgprj_6b2fc99b312481918955cddbfb53f2b3~appgver_ebd1decb92a481919008e237adae4e13 from source 19f420391893fa86e13120001647bd4d0bbcd1a3. No gameplay tests were rerun. Hardware frame pacing checks remain open.

## Four-player sun updates and Open World boxing after 1c18069

**Request and choices**

The owner requested another pass on four-player Open World frame drops during shadow updates with full quality, plus playable boxing arenas. Chose two local rings, a short solo drill and two-player sparring. Kept the shared 90 Hz simulation, 33/66 ms sun refresh intervals, map resolution, antialiasing, render scale, lighting, fog, detail distances, mesh shapes and damage rules.

**Rendering**

- In a separated-player diagnostic, 769 moving boxes went to the light and only 30 bounds intersected its frustum. Large static cells also crossed the map boundary. Filter individual transformed bounds for batches of 16 or more, retaining a 2.5 cm margin, original order and casters behind the first camera. The two alternating draw objects restore their own color matrices after the depth pass.
- The first shadow-only prototype matched all 35,840,000 RGBA bytes on the ten existing scenes. During development, with the original pier placement and 20 forced updates per route, the shadow pass p95 fell from 183 to 127 ms separated and 91.2 to 69.8 ms downtown. Full-frame p95 was mixed, rising from 903.1 to 1,065.7 ms separated and falling from 1,784.8 to 1,689.8 ms downtown. This prompted a second pass on the work shared by all four views.
- A trial uploading separate extra camera attributes reduced color triangles but increased 36-frame buffer writes from 9.47 to 11.69 MB separated and 14.39 to 18.27 MB downtown. Instead, the final renderer binds the compact camera attribute directly for large indexed batches. Reuse unchanged lists, preserve clipped packet padding and upload only changed ranges. The light sees the complete source before camera selection.
- Added shadow-only and full-frame diagnostic modes to split-fps.cjs. They force one real sun pass per frame and wait for its target before drawing the color views. The isolated timer excludes scene preparation. The normal benchmark keeps the game’s refresh intervals and includes CPU preparation and rendering of four complete views.

**Waterfront boxing**

- Pier Boxing has a blue canvas at the south end of West Dock. Comet Boxing has a purple canvas below the Funfair’s Sky Wheel. Both have steps, ropes, corner pads, entrance signs, ringside bells and BOX map markers. The first proposed pier by the fishing dock blocked the ferry. Moved the arena to West Dock, shifted a decorative sailboat and moved the dock label. The ferry passenger and cargo checks passed after the move. Drove a speedboat through the western channel.
- Interact to face a spring bag and match ten calls in 30 seconds. A second local player can join on the same mat for a 45-second bout to seven punches. Score simultaneous contacts together and let nearby spectators follow the score. The rings work independently. Raised the third-person camera during bouts to keep the target visible. Leaving, damage, disconnects, respawning and mode changes clean up the bout and bag.

**Final verification**

- Ran the old renderer from 1c18069 and the revised renderer in alternating order using the same final world. Compared every JavaScript file and shell.html to confirm only district-render.js differed. Used Chromium with ANGLE SwiftShader at 640 × 400, full scale and the usual 640 × 640 software shadow target. These CPU-rendered rates do not predict hardware Chrome FPS.
- `npm run build` and `npm test` passed all 14 core checks, including destruction and rebuilding of 143 Practice Pier and 28,190 harbor pieces. The private preview on port 3000 served the rebuilt standalone file byte for byte.
- Passed district-models-test, district-render-test, views-test, lighting-test and all six boxing-test scenarios in Chromium. Checked static reuse, old and new camera lists, offscreen casters, moving geometry, packet order, both sets of stairs, markers, keyboard and simulated pad input, two concurrent bouts, simultaneous wins, countdown, exit, gear, collapse and repair.
- `node split-visual-test.cjs /path/to/reference/playground --boxing --culling` matched all 43,008,000 RGBA bytes from 12 four-player frames, 48 radars and 12 full shadow maps. Covered moving cameras, first person, weather, underwater, demolition, repair, reused maps, bag training and simultaneous bouts. No camera submitted more calls or triangles. Shadow draw counts were identical.

**Shared shadow pass**

Used `node split-fps.cjs /path/to/reference/playground --shadow-mode only --frames 128 --samples`. In the first pair of routes the new renderer submitted fewer triangles on every one of the 256 updates. Frame pairs used the same seeded gameplay, camera turns and fixed time increments. The 95th percentile got worse on the first downtown run despite a lower median and maximum. To examine that variation, repeated the downtown route twice with `--route town`.

| Route | Depth triangles before → after | Median ms before → after | p95 ms before → after | Worst ms before → after |
| --- | ---: | ---: | ---: | ---: |
| Separated | 12,851,436 → 10,745,748 | 28.80 → 25.45 | 45.2 → 34.6 | 93.3 → 62.2 |
| Downtown | 35,987,750 → 30,264,326 | 63.05 → 57.40 | 98.4 → 111.0 | 315.1 → 158.8 |
| Downtown alone, run 2 | 32,041,886 → 26,327,654 | 54.35 → 46.50 | 82.1 → 64.0 | 249.4 → 258.7 |
| Downtown alone, run 3 | 32,041,886 → 26,327,654 | 53.80 → 47.20 | 81.9 → 77.2 | 111.2 → 194.6 |

The standalone downtown runs start earlier in the simulation, with a different set of visible moving objects. Across all 384 downtown observations per build, the mean fell from 62.07 to 55.65 ms, median from 57.55 to 49.60 ms and pooled p95 from 86.9 to 84.4 ms. The two shorter standalone routes each had a worse single maximum. Spikes remain.

**Normal four-player rendering**

Ran `node split-fps.cjs /path/to/reference/playground --frames 28 --samples` with seven refresh frames per route. Each full frame includes all four views, a simulation step sequence, HUD updates and a blocking read, excluding display presentation.

| Route | Color triangles before → after | FPS before → after | Median ms before → after | p95 ms before → after | Worst ms before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Separated | 11,829,650 → 10,750,514 | 1.567 → 1.573 | 624.9 → 614.2 | 883.7 → 897.6 | 921.3 → 905.8 |
| Downtown | 26,974,076 → 25,297,244 | 0.787 → 0.827 | 1,235.2 → 1,200.5 | 1,471.3 → 1,406.8 | 1,809.9 → 1,412.6 |

The mean complete frame containing a shadow update went from 702.7 to 697.8 ms separated and 1,314.4 to 1,283.1 ms downtown. Separated throughput was nearly unchanged and its p95 was 1.6% slower. Downtown throughput improved by 5.1% and the worst full frame by 22.0%. The samples do not establish stutter-free play. Next, check frame pacing and memory on hardware Chrome and a phone during extended driving, weather changes and demolition.

Release scope is GitHub main and the private preview. The public Sites build remains on 73b3af3.

## Downtown four-player frame drops and GitHub Pages after db2c448

**Request and scope**

The owner requested another performance pass on the remaining four-player Downtown frame drops, preserving quality, then direct deployment to GitHub Pages via Actions. The earlier benchmark called the central harbor downtown. Added a distinct `--route downtown` at the Downtown travel stop with four views along the avenue, toward Skyline and Prism and back from the port. The existing `town` and `separated` routes remain available with their previous positions.

**Changes and checks**

- One Downtown turn submitted 17,024 static boxes across the four views. Accept fully enclosed runs of eight or more shapes with a single cell test. Retain the individual checks at the edges, using the existing center and scale for axis-aligned unit boxes. On shadow updates, filter moving props and their colors for the first camera after preparing the independent depth list for all four cameras. The renderer changes preserve camera distance, detail, render resolution, antialiasing, lighting, shadow cadence and simulation speed.
- Rejected broad wall occlusion and changing which faces of moving boxes are drawn after finding pixel differences. A conservative wall check did pass visual comparisons, but saved only 0.11% of submitted color triangles and added CPU work. Removed it.
- Grouped consecutive roof and damaged-ground markers by their combined bounds, reused City Line paths and skipped offscreen icons. In a separate moving-camera CPU check, all 300 map images matched across intact, damaged and restored scenes. Median map time went from 0.5792 to 0.4458 ms intact and 0.7083 to 0.5292 ms after damage. These measurements cover the minimap alone.
- `node split-visual-test.cjs /path/to/db2c448/playground --culling --boxing --downtown` matched all 60,928,000 RGBA bytes across 17 four-player frames, 68 radars and 17 full shadow maps with the same shadow draw counts. The five new scenes cover the avenue, independent camera turns, first person, night rain, destruction and restoration of both tower facades.
- GitHub Pages was already configured for Actions. Workflow 97356b2 stages only the tested standalone build at the root and at TumbleBay.html. The package job has read access, and only the deployment job requests Pages and identity token writes. Verified the package step locally against both filenames.

**Performance and remaining work**

- Compared against db2c448 on the same Chromium SwiftShader instance. In the 36-frame Downtown run at 640 × 400 with a blocking GPU read, p95 fell from 1,211.1 to 1,079.3 ms and the maximum fell from 1,305.7 to 1,132.5 ms. Median went from 859.15 to 866.35 ms. Mean was 891.6 then 879.8 ms. Both builds refreshed the sun 9 times and reused it 27 times. Color triangles went from 16,655,396 to 16,648,936 with the same 18,044 calls.
- A separate 128-frame CPU diagnostic skipped rasterization. Median scene preparation went from 10.00 to 9.45 ms, with p95 changing from 14.8 to 15.0 ms. Overall CPU-only p95 went from 46.8 to 49.3 ms. Uploaded bytes dropped from 36,529,448 to 36,172,936. Timing differences are noisy, especially for the small number of long frames. These tests do not establish hardware FPS or show that every stall is gone.
- Next check sustained hardware-accelerated Chrome play, with all four cameras moving and both office towers taking damage. Keep the display resolution, graphics settings, shadows and gameplay fixed for comparisons.

**Downtown regression found during release checks**

- The street-height assertion in `downtown-test.cjs tunnels` failed on db2c448 and the new renderer. The north hatch placed a player in the City Line rail ramp at (80, −87), settling at 1.36 m. Moved only this climb-out 0.85 m toward the street. Kept the cover, track, tunnel entrance and return interaction in place. Tower, tunnels and rebuildDowntown passed with the original height limit and new checks for clearance and return access. The frame measurements above preceded this independent correction. The timed route does not use a hatch.

**Build and release checks**

- Passed npm run build, all 14 npm test groups, district-models-test, district-render-test, views-test, lighting-test, country-map-test, city-rail-test, boxing-test and downtown-test. Repeated the 17-frame visual comparison and all 14 core groups with the hatch fix in place. The standalone build reached Open World in a fresh Chromium test with no WebGL errors. The local server on port 3000 served identical bytes.
- The owner requested GitHub Pages directly from Actions. Pushing this build to main triggers the workflow. Verify the public files and record the deployment revision below. No separate Sites release is planned.

## GitHub Pages deployment of ae9704b

[Actions run 52742999266](https://github.com/vesanieminen/Life-of-Beasts/actions/runs/52742999266) succeeded for [ae9704b](https://github.com/vesanieminen/Life-of-Beasts/commit/ae9704b5a5253fd83c21fa9cd8865e6fee9ee4fb) on main. The package and deployment jobs both passed. The [game root](https://vesanieminen.github.io/Life-of-Beasts/) and [standalone path](https://vesanieminen.github.io/Life-of-Beasts/TumbleBay.html) both returned HTTP 200 and matched the tested 5,335,930-byte file byte for byte. SHA-256 `1781e536dfaa4c52d88067471d998c63d3b2c9c3f7939a5e3fa3de07a29b98bb`. The separate Sites deployment was unchanged. Future changes to TumbleBay.html on main deploy automatically. This documentation entry leaves the deployed game unchanged.

## Z-fighting across the game

The owner asked for a game-wide search for overlapping faces. Refit the geometry at the source. Kept depth testing, draw distance, resolution, materials' lighting and shadow settings in place.

- Open World buildings now have separate surfaces for cladding, windows, corner returns, sills, floors, stairs and roofs. Breakable trim layers use staggered internal cuts so a missing panel exposes distinct ends. The 8 mm step is a visual tuning choice. Each pair of adjoining pieces uses the same cut. Collision splits stay on their original grid.
- Crossings now lay each strip down once. Removed duplicated road markings and overlapping ground tiles, fitted bridge ends to their banks and separated track, deck, lip, station and signal faces. South Beach now aligns the platform alongside the track. Checked clearance at all four stations. Also corrected props, signs, piers, boxing steps and interiors.
- Joined the race barriers at shared section edges and fitted the kart lines against the asphalt. Separated competing paint on Battle Mode and local game surfaces, including Cloud Citadel, Lantern Heights, Rush Hour and the Practice Pier poles.

**Verification**

- In Chromium the Open World comparison against 3a4d28b went from 151,477 potentially conflicting face pairs across 122,948 boxes to zero across 122,722 boxes. This counts same-facing areas with different paint on the same 0.1 mm plane grid, including hidden cut ends. It does not count individual visible glitches. The permanent test also rejects identical static boxes, checks paving coverage and verifies cut continuity and collision ownership on three axes. A separate street and rail inspection found no remaining overlaps among the 6,852 selected shapes including rotated spans and post caps.
- The arena inspection went from 1,465 candidate pairs to zero across 18 arenas, 26 local games, Practice Pier and the horizon. Both surface suites passed, including checks for 11 closed or capped barriers and kart paint boundaries. Reviewed WebGL views of building corners, storefronts, streets, bridges, railways and game layouts.
- Passed npm run build and all 14 npm test groups, including four-player demolition and rebuilding. Passed district-models, district-render, lighting, city-buildings, city-rail, downtown, east, port, bank, law, derailment, boxing, world, repair, country-map, households, sundries, apartment, highlands, playgrounds, street-life, terrain, arena-render, motor-games, stunt-games, tug-dodge, chase-games, bowling, local-games, arena-scale and battle-presets checks. The standalone file reached Open World in a fresh Chromium session at 756 × 450 with WebGL error 0 and the context intact.
- Limits and next check — the world box scan is axis-aligned. The tests do not model every camera angle, arbitrary mesh, transparent surface or moving contact. Some thin panel seams remain on roads and bridges. Check those and distant surfaces on physical mobile and desktop GPUs in motion and after damage.
- Publishing this build from main through GitHub Pages Actions. Record the verified revision and public bytes below. No separate Sites release.

## Pages status for the surface fixes

Verified [11dbf84](https://github.com/vesanieminen/Life-of-Beasts/commit/11dbf84d37d9c03084bb368e883c55aedcfffb3d) on origin/main. The tested game is 5,339,046 bytes with SHA-256 `2366b3cd17347e328d87c5a0204a8696e461c1e7b377ffa93b6de444d56bff2b`. Reviewed old and new WebGL views from the same camera positions at Harbor School and Willow Avenue.

The [push run](https://github.com/vesanieminen/Life-of-Beasts/actions/runs/52788355276) waited over 11 minutes without an assigned runner. Dispatched [the same workflow on the same SHA](https://github.com/vesanieminen/Life-of-Beasts/actions/runs/52790396104) and cancelled the unstarted first run to release the deployment slot. As of 16:23 UTC the replacement package job was still queued and neither public URL had updated. Both returned HTTP 200 with the prior 5,335,930-byte file. Sites was unchanged. Check the pending run and compare both URLs against 11dbf84 before marking this release live.

## Wobble Bois and continuous road surfaces

The owner requested the name Wobble Bois, fixes for the remaining road and bridge seams and deployment through GitHub Pages. Confirmed the previous [Pages retry](https://github.com/vesanieminen/Life-of-Beasts/actions/runs/52790396104) succeeded. Both public paths returned HTTP 200 and matched 11dbf84 before this change.

- Reworked the menu wordmark with Wobble in white and Bois in gold. Renamed the browser tab, Practice Pier header, new backup files, project guides, workflow display name and album tags. The music frames are byte-identical. Kept Tumble Bay as the neighborhood, the existing repository and Pages paths, TumbleBay.html and the saved data format and storage keys. Existing bookmarks and profiles should continue to work.
- At grazing angles Chrome sometimes showed the hidden sides of adjacent boxes through the top. In the fixed 640 × 400 test views there were 368 stray samples in the Highlands street area and 164 on the College Green bridge. Both areas now show zero. At construction, match upper edges in each grade and mark only fully covered sides. Reuse the box transform table and update adjacent walls when pieces break or return. Preserve the depth pass, antialiasing and the separate breakable tiles.
- Aligned the top edges of 78 Summit Road and 48 Ridge Bridge sloped panels to the driving grid. The old center rotation left gaps of about 4.1 cm and 2.2 cm at changes in grade. Corrected the paint at the boundary of College Green. A cottage apron extended through one river bridge shoulder. Rechecked the heightfield after grading both crossings, keeping the bank flush at each end. Aligned the bridge stripes with the approach roads.
- Verified menu branding in Chromium at 1280 × 800, 840 × 550, 390 × 844, 320 × 568 and 844 × 390. Inspected WebGL views of the harbor, Highlands junction, Summit Road, bridge crest, descent, College Green approach, outer causeways and river deck. Checks use Chromium software WebGL. Physical mobile and desktop GPUs remain a separate check.
- Passed npm run build, all 14 npm test groups, pavement, world-surfaces, arena-surfaces, district-render, district-models, lighting, repair, terrain, highlands, menu, saves and audio suites. The new tests cover T junctions, damage before and after the first frame, two road crops, the exposed cut, both banks of both river spans and all graded panels. A fresh standalone browser session reached Open World with a 756 × 450 drawing buffer, no context loss and WebGL error 0.
- The Pages workflow will publish the tracked HTML on push. Verify the run and record both public file checks below. No separate Sites release.

## Wobble Bois live on GitHub Pages

[Actions run 52952850846](https://github.com/vesanieminen/Life-of-Beasts/actions/runs/52952850846) packaged and deployed [078936c](https://github.com/vesanieminen/Life-of-Beasts/commit/078936c976583444e692bd42cf1420bd9142869b) successfully. Both the [game root](https://vesanieminen.github.io/Life-of-Beasts/) and [standalone path](https://vesanieminen.github.io/Life-of-Beasts/TumbleBay.html) returned HTTP 200 with exactly the tested 5,340,903 bytes. SHA-256 `f7209b6d0b9300803025dde884fd5378c940c3fcd710b29ce7e5038decc77e52`. A fresh Chromium session on the public URL verified the wordmark, page title, menu and transition to Open World. The 960 × 587 WebGL buffer reported no context loss or error. Sites stayed unchanged. This log entry leaves the public build unchanged.

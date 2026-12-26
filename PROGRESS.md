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

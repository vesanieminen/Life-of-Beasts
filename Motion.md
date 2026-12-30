> The design direction still applies. For the latest rig see the final section and [handoff](HANDOFF.md).

# Life of Beasts | Motion direction

**Keep the toy-like art. Give the character weight.** Ragdoll motion belongs in the game. Aim for believable balance, contact, momentum and recovery. Let comedy come from a player's situation and choices. Avoid constant wobble, arbitrary spin, weightless launches and rubbery limbs.

## Reference observations
In the supplied Gang Beasts footage at 01:17.0 the two characters are standing. At 01:17.5 they are in contact near the ground. By 01:18.0 both are down and separated. Red moves toward the rooftop fan and is standing again by 01:19.0 while green remains low. The useful feature is how clearly a spectator can see the change in balance. The clip does not establish physical parameters or input timing. The Wobbly Life opening also includes dialogue during a fall, so its elapsed time is unsuitable as a recovery target.

## Current implementation
The pier uses a small forward tip from rest and a capped tip aligned to travel when moving. Angular damping slows spinning. Drag acts during ground contact. A hard landing sets a recovery delay based on downward speed. Ground contact advances that timer. A 440 ms eased rotation replaces the old upward kick, with the collision solver supporting the body. Reduced sway keeps ordinary walking steady. These are assisted prototype approximations.

## Next rig
Use separate pelvis, torso, upper and lower limbs, and neck with anatomical swing and twist limits. Test planted feet, a bracing step and hand protection before allowing a full collapse. Recover from the actual pose with a prone or supine rise and check overhead clearance. Scale response by contact impulse and support area. Keep the camera independent of body roll. Review slow-motion footage on stairs, moving decks and slopes before tuning the strength of player-to-player contact.

## Regression checks
Run npm test inside playground. A held collapse from rest must settle below 0.55 world units at the core with under 0.2 horizontal drift. Releasing must restore standing height above 0.8. A 3.5 unit drop must trigger a temporary fall and return to standing. Retest both hand grips, controlled throws and climbing after changing the solver.

## Locomotion update
The rendered legs now use a hip, knee and ankle solution during locomotion. Stance travel follows horizontal displacement measured after each physics step. The other foot swings forward with toe rotation, and the torso leans, twists and shifts over the supporting foot. Running increases stride and adds a brief flight phase. Jumping uses a tucked pose and landing briefly compresses the body. Hands defer to physical constraints during interaction. Ragdoll simulation retains the original rigid limb proxies. On turns and uneven surfaces some visual foot sliding is still possible.

The straight-line stride test checks vertical body excursion, foot clearance and per-step stance drift. Run node devices.cjs after building for emulated touch and controller checks.

## Local play and upper-body rig
Each active player samples controls and prepares joint drives before a single shared physics step. Contact processing and camera rendering follow that step. The visible upper body now has separate spine and neck pivots and two-segment arms. Elbows bend toward an outward pole while hands track the simulated grip during interactions. Physical limbs in limp mode still use one body per limb. Split-screen shares one shadow pass across all cameras.

## Sparring and articulated falls
The current limp rig uses a torso, pelvis, skull and three bodies per limb. Cone and twist limits constrain neck, waist, shoulders, hips, ankles and wrists. Elbow and knee hinges have soft motor stops. Standing and recovery still use simplified collision shapes. Keep grounded impacts, clear anticipation, short recovery and no health penalties. See combat.js for timings and doll.js for constraints.

## Fall continuity

On transition, sample the procedural pose, seed physical joint directions with bounded swing and inherit velocity at each body position. Recovery considers nearby cargo and player cores before standing. The torso orientation selects a prone or supine brace. The automated test cycles through 100 flat-ground falls in four directions. Validate slopes, steps, sustained overhead obstructions and interrupted recovery on devices next.

## Rig and carry update
The rendered head uses the neck anchor with bounded relative skull rotation. Reset all boot axes during procedural walking and limit free foot twist against the shin during falls. A solo carrier's turn rotates the held player's core, proxies, articulated bodies and velocities around the carrier. Two carriers continue to use an averaged position target. The jump launch speed is 10.4 with gravity 16. Test ordinary jump landings separately from high drops.

## Road vehicles and circuit karts

The fixed step is 1/90 second. In tires.js the steering rack winds on progressively and centers faster. Steering lock falls as speed rises. The chassis carries a portion of the previous yaw rate into each tick. Resolve world velocity in the new tire frame and limit sideways correction by available traction and longitudinal demand. A collision, a boost into a bend or a loose surface can leave lateral velocity after the step.

Holding a grip above walking speed increases yaw and reduces rear grip. Release to recover traction. Braking retains some steering authority and eases off during a slide. Road vehicles use suspension contact, damage, upgrades and terrain grip. The kart circuit keeps automatic throttle, bolts and lap gates. Road vehicles keep the opposite-throttle stop before reverse. Check steering at rest, reverse, uphill starts, grip recovery and the effect of an upgraded pickup's brakes with `driving-test.cjs`, `vehicle-upgrades-test.cjs` and `outdoor-vehicle-test.cjs`. Use `local-games-test.cjs` for the circuit, including CPU completion.

## Playground motion

Each playground seat has a 3.1 m pendulum. The warehouse rope is 5.1 m long. Both use `swing-motion.js` at 90 Hz. Holding forward or back applies torque through the entire circle, including the top. Gravity changes speed around the arc, drag limits speed and an empty swing slows faster. The rider rotates with the seat or handle. Launch velocity follows the tangent at the rider's radius with a 6 m/s upward jump. Dismounting restores upright orientation and collision masks. Check both directions, release, simultaneous seats and broken frames with `playgrounds-test.cjs` and `islands-test.cjs ropes`.

A roundabout sums the riders’ left and right input, applies drag and limits angular speed. Each rider leaves with the tangent at their own position.

## Battle movement and timed shots

In arena battles, scale the horizontal component of a released rival's capped impulse. Standard scales from 70% at rest to 92% at full spin. Mayhem uses 120%. Hip tosses and upward shoves use the uncharged factor. Keep the vertical arc and loose cargo throws unchanged. Open World, Practice Pier and Local Games use their previous forces.

Hold either grip during a fall to catch an exposed deck within 1.02 m. A catch ends the tumble, follows the panel for up to 1.65 seconds and consumes the attempt until the next landing. Jump launches the fighter high enough to clear the lip before applying inward motion. A missing or submerged panel releases the grip. Exclude covered seams and clouds.

A cloud's first supporting contact in a battle starts the shared countdown. Keep the collider steady while the mesh shakes and fades from second two to three. Remove support for eight seconds and wait for any overlapping body to clear. Restore support and fade in over 0.6 seconds. Reset on a new round.

CPU fighters abandon a pursuit immediately when the opponent loses the deck, gets crushed or is eliminated. Without a viable target they steer toward intact ground. Before taking a running jump, check for a landing along the intended heading. Use `cpu-test.cjs` to test a collapsing platform, retargeting and a reachable jump.

Sunset Court uses elapsed simulation time between Shoot press and release. Distance at release sets the timing window. The ball rises on the press without showing a power bar. The shooter's hint shows the timing result for 0.8 seconds after release. Early and late releases still alter flight and the ball must cross the rim on the way down.

## Flight

Use the shared 90 Hz step. On the ground the aircraft can taxi. Fly starts a runway roll for fixed wings. The small plane rotates at 8.1 m/s and the airliner at 9.4 m/s. Assisted pitch trims out after the initial climb or yields to manual pitch. Forward thrust, quadratic drag and pitch change airspeed. Speed relative to rotation speed controls available lift. Banking redirects lift into the turn, and a slow plane drops its nose. Roll and pitch are eased out near the runway to keep the belly collider clear. The cockpit, pilot and passengers follow the same orientation.

Land searches for a supported footprint ahead and rechecks during descent. It flares and rolls forward. The flight action requests an approach or a go-around. During Air mail or Sky shepherd the Dash binding does that while the action operates the job equipment. Helicopters use a separate hover controller with terrain lookahead, vertical power and a stationary landing. A fresh positive collective input on the ground starts the rotorcraft. Holding it climbs and releasing it holds altitude. A held input during touchdown cannot launch a second time.

Interact immediately releases the occupied seat, including during takeoff, landing and flight. Prefer a reachable step onto the road or dock. Otherwise check the space beside the vehicle or over its chassis. A rider stepping out retains horizontal motion, sheds upward lift and regains normal collision filters. Clear the last on-foot ground contact and allow 0.28 seconds of protection from vehicle impacts. The next passenger takes over and an empty airborne vehicle uses its existing recovery path.

These are assisted arcade flight controls. Check the roll, climb, bank, dive, stall, recovery, cancellation and pilot transfer when changing flight.js or vehicles.js.

## Rider motion and aiming

Four City Line trains move by distance along the same chords used to build the rails. Each call lasts four seconds. A cubic easing curve gives sixteen seconds of travel with zero speed at either end. Orient the cab and coach independently through curves. Passengers use the ride collision filters. Restore those masks on exit, jump, destruction and mode change.

The first-person eye ray uses the camera yaw and pitch in each viewport. On foot the avatar faces the view and can strafe. A gun converges on the first object or rival under the crosshair. Trace the arm, barrel and projectile segments in order. Retain the third-person aim assist and the independent carry controls. The right stick looks around and its click changes view.

## Dash, giant arms and local games

Dash runs at the normal 90 Hz physics rate. A fresh press on foot locks the input direction in world space, using the facing direction if the stick is neutral. The initial horizontal speed is 21 units per second and decays toward 11 over 0.16 seconds. Vertical motion and deck motion continue. A frontal contact ends the burst. Cooldown is 1.1 seconds from the press. Dash grants no invulnerability. A held button cannot retrigger it. Riding, swimming, carrying, climbing, knockdown and games that position their players directly take priority.

Giant vs three uses the regular arm solve. Reset the player's display transform before each physics pose and render pose. The shoulder position comes from the chest matrix, so a scale left on the scene would displace both shoulders before the next enlargement. Scale the posed character 1.73 times around the feet once per rendered frame.

Bubble Lanes launches the radius 0.42 ball at 14 units per second with mass 24, up from 2.4. Match spin to horizontal velocity divided by radius. The small foot, round belly and head give each 0.52-mass pin a stable base and two off-center contacts. Pin collisions can topple neighbors. The padded rear wall catches pins and the ball exits just before the wall. The rack stays visible until scoring 2.42 seconds after release.

For Tug of war, count fresh presses and signed angular travel around each stick. Ignore small deflections and jumps across the center. Track the largest completed arc so backtracking cannot build up turns. Use the smaller of the two totals for the twin challenge. Aim and press requires at least 77% deflection and a direction within about 14° of the target when the named button is pressed. Normalize each team's total by its seat count and settle the lead at the same deadline for everyone.

## Open World collision work

The simulation still steps at 90 Hz. Fixed scenery stays in the four-metre grid. Sort a copy of the remaining bodies by the left edge of each bounding sphere on the X axis, stopping at the first sphere beyond the current right edge. Keep sleeping loads and player-built obstacles in the search. Rebuild the copy on insertion or removal and restore Cannon's original pair order before solving. This keeps simultaneous hits, ragdoll contacts and pile-ups consistent. Construction and blast queries use the same local grid before their existing overlap and cover checks.

In Battle Mode and on Practice Pier, reject body pairs separated on X or Z using the sum of their bounding radii. Keep the remaining contacts in the original loop order. The harbor sweep also checks Z before filtering pairs. Destruction queues remove bodies together between steps and preserve the indices' relative order. Check the results against the reference pairs in `physics-grid-test.cjs` after any Cannon upgrade. The fixed step, solver iterations, contact materials and impulses are unchanged.

## Waterfront boxing

Each ring runs its own bout at 90 Hz. Boxers still move, jump, dash and turn normally. Raise the third-person camera during a bout so the toy’s head clears the target at short range. Keep manual orbit, pitch and first person available. Ease back to the saved angle when the bout ends.

Use the existing two punch inputs. Filter out kicks, shoves, grips, tools and weapons while in a bout. Score sparring contacts only after checking both punches for the tick. Both fighters can score a seventh point together. In solo practice the spring bag checks range, height, facing and an unobstructed path. A wrong punch moves the bag without advancing the sequence. Remove its body on join, exit, ring damage or mode change.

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

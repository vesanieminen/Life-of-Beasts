> Historical design notes from the original solo build. Use [README](README.md) for live controls and [HANDOFF](HANDOFF.md) for implementation status.

# Tumble Bay | Practice Pier
## What the three recordings show

Times are local to the supplied MKVs. These are selected visual samples. The gaps between them include player input and dialogue, so they cannot establish animation duration or solver settings.

| Clip and time | Visible evidence | Design implication for our game |
|---|---|---|
| Menu and intro 00:03, 00:15 | A landscape fills the title screen. A free swinging character sits off to the side. Loading uses an illustrated panorama and a short tip. | Show what players can do before they start. A live pier with a rolling ball would do this cheaply. |
| Menu and intro 00:28, 00:38 | A first-person view of a controller gives way to an exaggerated impact in a hand-drawn cutscene. | One visual joke can establish the rules of cartoon injury. Use a failed dive into a stack of floats as a future opener. |
| Beginning 00:02–00:06, 00:14 | The player lies on the road while a nearby person has a conspicuous marker. Dialogue appears. By 00:14 the player stands facing down the street. | Make the first recovery safe. Keep the next interesting person or prop visible from ground level. |
| Beginning 00:36, 00:49, 01:05 | An illustrated three-step job offer becomes a small objective. Movement instructions and a directional arrow appear while walking between buildings. | Let players rehearse a verb when it becomes useful. Collapse the instruction once they succeed. |
| First job 00:18, 00:33, 00:45 | The route crosses a parking lot into a shop. An arrow indicates where to go. At the shelf, prompts distinguish left and right grab. | Keep one goal visible across traversal and manipulation. Give hands distinct inputs and make acquisition forgiving. |
| First job 00:49, 01:05, 01:13, 01:21 | The view features a purple vehicle. The player carries the item through the doorway. Later it stands beside the raised hatch, then lies tilted at the back. | This is the most useful test case. A player should be able to put something down, change position, and try again without losing progress. Allow clearance for both the player and cargo at doorways. |
| First job 01:27, 01:38 | A contextual interaction appears beside the car. A trailing vehicle view has a different control list. | Make the current input context explicit. Preserve the destination during camera transitions. |
| First job 01:52, 01:56, 02:00, 02:03 | Fence slats fill one sample. The player is then visible at the hatch, carrying the item, and receiving thanks with green reward text. | Test occlusion beside doors, fences and tall cargo. Confirm delivery at the recipient so unloading has a purpose. |

The large head and compact body occupy roughly a quarter to a third of the picture height in several on-foot views. The broad roads, saturated houses and relatively quiet pavement help keep the small figure legible. The samples do not reveal whether the cargo is locked in place, how the hand attaches, how the camera handles every obstruction, or who simulates networked collisions.

## Play the experiment

Open TumbleBay.html in a desktop browser with WebGL 2. Everything is bundled. Walk straight forward for about half a second, stop near the striped ball just left of center, hold Q then E, add F and tap T while facing the ring. Release the hand keys before trying again. R restores the pier and resets the count.

| Action | Keyboard and mouse | Standard gamepad mapping |
|---|---|---|
| Walk, sprint | WASD, Shift | Left stick, L3 |
| Look, zoom | Drag, wheel | Right stick for look |
| Left and right grip | Hold Q and E independently | LT and RT |
| Raise, throw | Hold F, tap T | Y, X |
| Jump, pull up | Space | A |
| Hang | Hold a grip against a platform edge | Either trigger |
| Tumble, recover | Hold G, release | B |
| Pause, reset | Esc, R | Start, View |
| Show controls | H | Select the help button with a pointer |

Try the low platform on the left first. Pull up, cross to the higher tier, then walk off the back for a hard landing. Toss a crate and compare its response with a ball. The ring counts clear center crossings by released props in either direction.

## Technical decisions

The prototype uses Three.js and cannon-es so a tester can open one file. It runs a 90 Hz fixed simulation with a capped catch-up budget. The body core stays upright during locomotion. Four rigid limbs follow orientation targets through angular velocity correction and point joints. Going limp releases the drives and core rotation. Grip constraints attach near the surface and assisted carrying compensates for the pull on the player. Ledge detection supports scripted pull-ups. The camera checks platform boxes for obstruction.

The largest risk is losing precise control when an object pushes back. Next, measure hand drift, unwanted acceleration, and ease of releasing cargo. A second risk is camera visibility during falls. A third is disagreement between two players grabbing the same object.

### Production options

| Candidate | Strength for this project | Cost or question to test |
|---|---|---|
| Unity 6, URP, PhysX, C# | Configurable joints, animation rigging, input actions and a straightforward stylized asset pipeline | Tune mass ratios and joint drives. Test prediction and correction with real shared contacts. |
| Unreal Engine 5, Chaos, C++ and Blueprints | Strong physical animation, rig tools and replicated gameplay framework | More project complexity. Profile target devices and learn the physics replication modes early. |
| Godot 4 with Jolt | Open source, quick iteration and small builds | Budget engineering time for tooling around physical poses and network reconciliation. |
| Current browser stack | Rapid distribution, source-level control, inexpensive experiments | More work for production animation, authoring, content streaming and device support. |

For a small team targeting desktop and controllers, start a Unity URP spike if the handling trial succeeds. This recommendation assumes no existing engine investment. Use Blender for sculpting, retopology and skinning. Bake cloth normals and seam details into shared material sets, tint masks per clothing slot, and use roughness variation to separate knit, rubber and skin. Keep the beanie silhouette and eye highlights legible at gameplay distance. Use a shared skeleton, accessory sockets, hidden-body masks and expression shapes. Test every outfit in the same crouch, overhead grab and fall poses. The current model uses rounded primitives and solid colors.

### Architecture and release gates

1. **Control trial.** Separate sampled input, fixed-step motor, pose targets, grip state and rendering. Drive a pelvis and limited joints toward an animated reference pose with capped proportional and damping forces. Reduce drives on impact, then blend back from a safe floor pose. Add shoulders, elbows and knees before trying free climbing. Run 100 fall cycles with zero invalid transforms or lost controls. Aim for 8 of 10 first-time players to grab and release within 30 seconds, and 7 to score within two minutes. Profile a 16.7 ms frame budget at 1080p on a named target machine.
2. **Shared pier.** Start with two local input contexts, two cameras and a single simulation. Add a LAN host using the same input commands. For online tests use a server-authoritative simulation, tick-stamped input, predicted local movement, interpolated remote bodies and reliable grip changes carrying actor, hand, object ID and local anchor. Keep contested bodies on the server and permit multiple anchors. Test Unity Netcode for GameObjects with custom snapshots against a prediction-oriented stack such as FishNet before committing. At 100 ms round trip and 2% packet loss, test 50 simultaneous grabs with no duplicate cargo or persistent grips after disconnect.
3. **Wardrobe.** Fit all four supplied outfit concepts to one rig. Verify that changing garments never changes reach or mass. Check clipping during every grip and recovery pose.
4. **One short route.** Carry a loose buoy from a dock shed onto a small ferry and unload it at a rescue station. Add a marked destination, optional help and recovery for lost cargo. Require ten complete trips including dropped cargo, reversed routes and interrupted loading.
5. **Expansion.** Add a second district only after measuring streaming stalls and server physics cost with several occupied vehicles. Reuse grip, seat and cargo components across new activities.

### Verification and limitations

The included scripted Chromium check exercises the simulation directly. It verifies walking displacement, one and two grips, lift height, drift under 0.2 world units, release and score, limp entry, recovery height, jump height, edge attachment and pull-up. A separate browser smoke test captures the built page and sends keyboard input. Physical gamepads, human playtests, networking and sustained frame-rate targets remain unverified. The current pier is single-player. The head shares the torso body, the limbs have one segment each, and mantle placement is assisted. The shoreline, boats and posts are scenery. There is no vehicle, mission system or wardrobe yet.

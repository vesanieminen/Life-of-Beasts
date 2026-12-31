# Wobble Bois
Explore Tumble Bay with one to four local players. The title menu offers **Open World**, **Practice Pier** and **Battle Mode**.

[Play on GitHub Pages](https://vesanieminen.github.io/Life-of-Beasts/) or open TumbleBay.html in a desktop browser with WebGL 2. Press H for controls. See [Motion direction](Motion.md) for current physics decisions and [Field notes](FieldNotes.md) for historical observations. Start with [Handoff](HANDOFF.md), the [city plan](CITY_PLAN.md) and [Roadmap](ROADMAP.md) for current status and priorities.

From playground, run npm ci, npm test and npm run build with Node 22 or later. Set CHROMIUM to the browser executable if needed. The build generates the standalone file in the project root. For static hosting, copy that file to dist/index.html. Runtime assets are procedural or bundled with notices. Reference recordings are excluded.

## Getting started

Choose a mode with a click, a tap, the arrow keys and Enter, or the gamepad D-pad and A. Open **Local players** at the bottom of the title screen to check the roster or add an arrow-key player. Use Esc or Start to pause, resume, open controls or settings, or return to the title. Camera speed, shadows, harbor lighting, weather and sound settings persist when browser storage is available.

On a controller, move through menus with the left stick or D-pad. Hold a direction to repeat. Change a value with left or right, select with **A** and go back with **B**. Press **LB / RB** to move between My Bay tabs or switch between arena battles and local games. Press **Y** to start a match from setup.

**Settings → Keyboard controls** lets both keyboard players choose their keys. Choose an action and press the new key. Reusing one of your own keys swaps the actions. The other player’s keys are protected. Esc, Tab, H, R and 2 stay reserved. You can reset either layout or both. The controls below are the defaults.

### Wardrobe

Name a local slot in **Settings → Player saves → Save name**. On a controller, press **A** on the name field for the on-screen keyboard. Use **X** to erase, **Y** to save and **B** to cancel. In Wardrobe, pick Classic, Bean, Plump, Brawny or Chibi and choose the default body paint or one of twelve colors. Each P1–P4 slot keeps its own name, build, colors, money and purchases. The shape and color choices are cosmetic.

Players start as plain toys. Open **Wardrobe** on the title screen (the shirt icon on phones) or in the pause menu. Only joined players appear, and everyone can change outfits at once. Your dot, map marker and individual score color follow your skin. Team scores keep the team colors.

- **WASD** controls P1. Press **2** to add or remove a second keyboard player on the **arrow keys**. To mix keyboards and pads, use WASD before joining the pads.
- Press **Start** to join with a controller. Use the left stick or D-pad. **A** advances, **X** resets, **Y** shuffles and either shoulder button turns your preview.
- Move up or down to pick a category and left or right to change the item. On touch, use the arrows in your own panel. **Done**, **Esc** or the first player's **B** returns everyone to the previous menu.

Try **Classic** for the red beanie and hoodie, **Skipper**, **Builder**, **Froggy**, **Allstar**, **Superstar** or **Cherub**. Mix hats, shirts, pants, shoes and back accessories independently. Drag the preview to spin it or use the turn button. **Shuffle** picks a combination and **Reset** returns just that player to **Plain**.

Looks apply immediately in all three modes. Each player's look saves in this browser when local storage is available. The slot keeps its look if someone leaves and rejoins. Outfits are cosmetic and keep the same movement, mass and reach. P1 models the selected look on the title screen.

### Open World

Explore the waterfront, walk through the market and rescue station, bounce onto roofs and cross the northern bridge to the lighthouse. Find 15 gold stars together. On the south shore, a ferry runs between the east and west docks. Walk aboard from either side. It waits five seconds at each stop and carries loose cargo.

The harbor goes from noon through sunset, moonlight and sunrise in eight minutes of play. Windows and streetlights glow after dusk. **Settings → Harbor light** lets you hold a favorite time of day. **Harbor weather** lets you choose changing skies, clear weather or showers. Showers leave handling unchanged. During a squall, gusts can blow you sideways on the waterfront.

Use **F** on the main keyboard, **N** on the arrow keyboard, **D-pad down** or tap the nearby prompt to interact. Open and close cottage doors, hop in a vehicle, work a crane or take a sofa handle. Pedestrians walk the sidewalks and wait to cross. Watch for moving buses and cars, especially near the traffic lights.

### City streets

Open **Tab → Travel → City & Sea**. Explore the street grid on **City** and see building names on **Nearby**. Each district has a public vehicle by its park.

| Stop | Things to try |
|---|---|
| Market Heights | Shop at Fresh Basket, eat at Blue Plate, visit the clinic or meet by the fountain. |
| West End | Play on the swings, roundabout and trampolines, try a helmet at Bay Hardware or go upstairs at Harbor School. |
| College Green | Visit the garden and bookshop. Explore Sunrise Flats and Care Clinic via the stairs on the right. |
| South Beach | Ride the ramps, play on the swings, shop for food or visit the apartments. |
| Harvest Hall | Explore the big supermarket, find a wagon in the car park or take the roundabout for a spin on the east lawn. |

**Harvest Hall** stands in Orchard Plaza, east of Market Heights. Drive east on the street just south of the fountain, or travel straight to the entrance. The store has 32 products across Orchard, Bakery, Pantry and Chilled. Look for salmon, bagels, coffee or ice cream. Watch shoppers browse and take your basket to any working checkout. Both smaller **Fresh Basket** shops still sell eight staples.

Interact at a display to add an item. Interact again to put it back. Pay before leaving. Each coin buys 15 seconds of a 15% movement boost. Each player has a separate basket and wallet. Leaving the shop cancels an unpaid basket. If the till breaks, repair it. For a blackout, check the Shops breaker west of Market and Mains by Garage.

### Visiting a neighbor

From **College Green**, walk into Sunrise Flats and turn left into the kitchen. Try the upstairs kitchen too. The harbor houses, two North Quay studios and countryside cottages also have hosts. Each home has its own mix of colors, furniture and decorations. Look for fish tanks, pianos, sewing machines and model boats.

Use **Interact** near the host. Watch them bring milk and cookies to the table, then interact there for at least 30 seconds of faster movement. Every local player can take one serving per visit. Talk again to hear about your host’s hobby. Leave together to end a visit. Hosts remember returning players during the session. The 45 people on the **People** page still have their own friendships and errands.

### Playgrounds

Find **Playground** on the Nearby map in West End, South Beach or beside Harvest Hall. Interact near a free seat to ride. Use **Jump** or **Interact** to hop off.

- Hold forward or back to keep doing full loops. Release to coast or reverse direction to brake. Time the jump to launch as the seat rises. Each swing moves independently.
- Steer left or right to turn the roundabout. Up to four players can ride. Push together for extra speed or push against one another to slow down.

### Waterfront boxing

Look for **BOX** on the map. For **Pier Boxing**, head west from the Promenade to the crane and walk south to the end of West Dock. For **Comet Boxing**, head past the Funfair’s Sky Wheel to the purple ring. Walk up the steps with empty hands.

- **Train solo.** Interact on the canvas. Face the bag, get within reach and match ten Jab or Cross calls in 30 seconds.
- **Spar locally.** A second player can Interact in the same ring to join. After the bell, land seven punches or lead when 45 seconds run out. Simultaneous hits count for both players. Four people can play two separate bouts.
- **Leave.** Interact again or walk off the canvas to end the bout. If the ring breaks, rebuild it to play again.

| Input | Interact | Jab | Cross |
| --- | --- | --- | --- |
| First keyboard | F | Z | X |
| Second keyboard | N | U | O |
| Controller | D-pad down | LB | RB |
| Touch | Tap prompt | Jab | Cross |

### Bluewater Pier and the open sea

Choose **Tab → Travel → City & Sea → Bluewater Pier**. Take a speedboat and look for the gold ships on **Ocean**. Sailing across any chart edge brings you out on the opposite side with your passengers. Use **Dock** to go home. If both boats are gone, interact at the pier to call an available one back.

Interact beside a ship from the water or your boat to board. Join a friend on deck for a shared timer. A win pays **35 coins per crew member**. Interact at the stern to leave early, or anywhere on deck after the round.

| Ship | Challenge |
|---|---|
| Boxcar Belle | Interact with crates and match three pairs in 65 seconds. |
| Flying Fish | Stand in the gold ring and cast when the moving target turns green. Net three fish in 34 seconds. |
| Sunbeam | Run through eight mint lights in 28 seconds. |

A jumping dolphin can appear while you’re speeding across open water. Steer through four mint rings in 16 seconds for **18 coins per rider**, or keep sailing.

### City Line

The black and yellow line on the map is an elevated loop around the harbor. Look for an **R** at College Green, Market Heights, South Beach or West End. Interact at a blue lift to board or wait for the next train. Walk away to cancel. All four players can ride together. Interact in motion to request the next stop, or during a stop to leave immediately. Jump to leap off. If the line closes after damage, repair the broken section or rebuild the area.

The port siding joins the eastern track. The rescue train in the derailment career stays at the port.

### Travel and exploration

Open **Tab → World** for the island chart. Select a gold marker to open Travel at that stop, or choose **Tab → Travel → Countryside**. Choose **All players** or an individual seat. Leave vehicles and cargo behind. If the landing is blocked, the group moves to a nearby clear space or stays put. Choose **Harbor** for the original 14 stops. **Nearby** shows the local roads, buildings and players.

From Tumble Bay, take the roads west of Warehouse, east of Airport, north through the Twin Rivers pine woods or south from the southeast beach. The causeways lead to two winding road loops. Try the mountain pass at Cloudcap, the lakes at Fir Hollow, the barns at Cider Hill, the sand dunes at Sunspit, the river bridges at Reedwater, the red rock at Ochre Bluff, Buttercup’s pastures and the high moors of Heather Fell.

Walk into the houses through their open fronts. Kicks and explosions hollow out the hillside and can undermine walls or trees. Ground damage stays in the shared browser save. Rebuild the area to fill the holes and restore the buildings.

| Stop | Things to try |
|---|---|
| Warehouse | Open the roller door, start the conveyor and ride the orange freight lift up to the gantry. Interact at a yellow handle on a long crate to drag it. Take opposite ends with a friend to lift it. Either player can throw in the direction they face. Interact again to let go. |
| Zip tower | Interact by the ladder and again at the top to ride the line. Hold forward or back on the rope swing to loop around the bar. Jump to launch. |
| Funfair and Sky wheel | Interact at a free gondola, bumper car or coaster seat. The coaster pauses at the station. Drive the bumpers into each other and use Jump to exit. There is a brake switch at the wheel. |
| Airport, Construction and Farm | Try the flight line, swinging wrecking ball and fields. The east contracts use the vehicles parked here. |
| North Gardens | Visit two larger homes, the orchard and hedge garden. Look for pearls and check **Trophies** for clues. |
| Gem Ridge | Ring the three stones in the crystal caves to light the summit beacon. Follow Summit Road over the bridge to College Green. |
| Twin Rivers | Cross the orchard and pine woods on foot or swim the river channels. Start and stop the windmill at the brake below the sails. |
| Downtown | Board the lifts in Skyline and Prism. Stand to the left on an intermediate floor to go down. Try the manholes and look for the salvage chest. |
| Container port | Walk the gangways to both ships. Use the crane console on the western quay to transfer freight. Keep the landing clear. |

In open water, steer to swim. Hold Fall (**G**, **M**, gamepad **D-pad down** or the touch button) to dive. Release to hold depth. Jump once to surface and again to leap onto land. Air lasts up to 18 seconds underwater, then the swimmer rises. Each view handles the waterline separately. Holes in broken ground still trigger rescue. Practice Pier and Battle Mode keep their own water rules.

Red fuel drums explode after a short delay. Nearby drums can set one another off and wood can catch fire. Turn the fire engine's camera to aim the spray. Residents run from nearby damage, fires and fast vehicles.

### Contracts

Open **Open World → Tab → Contracts**. D-pad up or a tap on the objective opens the same map. Switch between **Harbor jobs** and **East island jobs** for 14 contracts. Choose a job to pause the rotating activity. Follow the mint diamond, complete the job or choose **End contract** to return to the board. During free play a red dot marks a temporary call. Interact at the scene or pick the matching card to join. Ignoring a call costs nothing.

| Job | How to play | Base coins each |
|---|---|---:|
| Reel deal | Interact at Center Pier to cast. Wait for the bobber and reel at the prompt. Sell the catch at Market. Snapper, mackerel, sunfish and puffer have different values. | 35 + catch |
| Sofa shuffle | Two local players take opposite ends of the coral sofa and walk in step to the beach house. Interact to put your end down. | 65 |
| Fire brigade | Drive the fire engine from Rescue. Turn the camera to aim and use the hose to sweep the flames. | 60 |
| Pizza run | Take the scooter to Market, stop to collect an order and stop again by the customer. Beat the patience timer for a 15-coin tip. | 40 |
| Crane crew | Move a crate into the gold ring on the west wharf by hand or forklift. Step up to the green controls and run the crane. | 55 |
| Lost pup | Find the dog and walk it to Rescue. If it loses you, return to its last position. | 30 |
| Road rescue | Interact with the stranded driver. Get behind the broken car and push it toward the ring off the road. | 35 |
| Bin patrol | Back the bin truck up to a green bin. Brake and press Use to compact it. Return the load to Recycling. | 45 |
| Ambulance call | Interact at the stretcher, then load it at the parked ambulance. Drive to the clinic and unload. | 65 |
| Wrecking crew | Start the swinging ball at its console. Lower the bulldozer blade and push through the barriers. | 65 |
| Tow patrol | Reverse up to the smoking vehicle. Press Use to hook it. Tow it to the ring and release. | 50 |
| Harvest run | Lower the tractor cutter, work through ripe corn and park at the barn. | 40 |
| Air mail | Take off from the runway. Press Use over each ring to send down a parcel. | 65 |
| Sky shepherd | Hover over a lost sheep and use the helicopter harness to return it to the pen. | 70 |

### My Bay

Open **Pause → My Bay** during play, or **Settings → My Bay** from the title. Choose the correct player slot before buying. The homes, furniture, garage and job levels save with each slot on this browser.

- **Homes** sells Lemon Cove, Mint Lodge, Rose House and Honey Hill for 100–200 coins. Iris Villa costs 380 and Tide Manor costs 520. Each address can have a garden, an aquarium and a roof pad for direct roof access. Buy a palm, lamp, bed, arcade cabinet or stereo for each home. Two upper apartments at North Quay cost 85 and 115 coins. Everyone sees the furniture in the shared world. Use **Go home** to travel to the entrance. An open front door also gives access to My Bay.
- **Garage** unlocks 13 vehicle types for 40–250 coins across two pages. Pick a licensed vehicle to choose paint, finish, power, brakes, handling and armor. Call a free vehicle to nearby clear ground. Boats return to their home dock. You can still try all the public vehicles without buying them.
- **Jobs** tracks each of the 22 types separately. Levels 2–5 start after 3, 7, 12 and 20 completions. Each promotion adds five coins per completion. Shared jobs use the least experienced participant's difficulty. Payouts follow individual levels.
- **Shops** lets you buy businesses for income. Check the countdown, repair damaged trading premises and collect automatically each minute of active play.
- **Rewards** unlocks Comet boots at five unique stars, the Star wand at ten and the Starbound outfit at fifteen. Reach level 3 in any job to unlock Dragon. Mix these pieces in Wardrobe. The Achievements page adds a Victory cap for three battle wins, a Golden wrench for five repairs, a Festival kite for completing twelve job types and a Jelly hood for all six hidden pearls.

### Vehicles

Each countryside travel stop starts with a free two-seater parked within 13 m. Open **Tab → Travel → Countryside** to see the nearest parked vehicle and its distance from the stop. If someone drives it away, the listing updates the next time you open Travel.

| Vehicle | Countryside stops |
|---|---|
| Helicopter | Cloudcap |
| Pickup | Fir Hollow, Cider Hill, Ochre Bluff, Heather Fell |
| Wagon | Sunspit, Reedwater, Buttercup |

Open **Tab → Travel → Harbor** for nearby public vehicles and their distance from each stop. The bicycle starts at Zip tower and the wagon at Twin Rivers. The [city plan](CITY_PLAN.md) lists the eight harbor parking locations.

The 37 public vehicles include four karts, seven wagons, eight pickups, a bicycle, a scooter, a fire engine, a forklift, three speedboats, three helicopters, two planes, a four-seat airliner, a bin truck, an ambulance, a bulldozer, a tow truck and a tractor. The wagons, pickups, fire engine, boat and aircraft have room for a friend. Interact beside a stopped vehicle to board. A passenger takes over if the driver leaves. Stop on a green wrench for repairs, including by East Dock for the boat.

**Getting out.** Press **F**, **N** for the arrow player, **D-pad down** or the on-screen exit prompt. Drivers and passengers can leave immediately at any speed or altitude. You step onto clear ground, jump into the water or bail out in flight. You can use an equipped parachute after you jump. A remaining passenger takes over.

Use **T**, **K**, gamepad **X** or the touch action for the vehicle's tool.

- **Pickup or forklift** — Reverse the pickup to a crate or parcel, or approach with the forks in front. Stop, load and press again to unload onto clear ground.
- **Fire engine** — Rotate the camera to point the nozzle, then spray. Water also nudges loose cargo.
- **Aircraft** — Use Fly to start. Choose Land over an open approach and press again to go around.
- **Boat** — Cruise along the waterfront. Use Dock to return to East Dock or Bluewater Pier, depending on the boat. Beside a large ship, Interact transfers you to its deck. Press Dash to leave the boat without boarding. Swim close to a slow boat to climb back in.

### Flying

**Helicopter.** Hold **RT** alone to lift off and climb. The keyboard equivalents are **E** and **L**. On touch, hold **+**. Release to hover or hold **LT** to descend. **Fly** still starts an assisted climb.

Line up the airplane or airliner on clear ground before using **Fly**. The aircraft accelerates on its wheels, then lifts its nose as it gains airspeed. Let it climb out or take over with pitch input. Bank to turn. A steep bank costs lift. If **STALL** appears, add power and let the nose fall until speed recovers. Use **Land** with clear ground ahead for the descent, flare and rollout. During Air mail or Sky shepherd, use **Dash** to land or go around. The action button still drops parcels or operates the winch. Interact always bails out.

| Flight control | P1 | Arrow player | Gamepad | Touch |
|---|---|---|---|---|
| Climb / dive in a plane, forward / reverse in a helicopter | W / S | Up / down | Left stick forward / back | Stick forward / back |
| Bank a plane or turn a helicopter | A / D | Left / right | Left stick sideways | Stick sideways |
| Reduce / add throttle, lower / raise a helicopter | Q / E | J / L | LT / RT | − / + |
| Fly, abort takeoff, land or go around | T | K | X | Action button |
| Brake | Space | Enter | A | Brake |

### Cornering and drifting

Accelerate out of corners. At high speed the steering turns less sharply, and hard acceleration or braking leaves less grip for turning. Grass and snowy slopes have less grip than pavement. Give heavy vehicles room to turn. On the road, press backward to slow down and hold through the brief stop to reverse.

In Open World and kart races, **hold either grip while steering at speed** to slide the rear out. Use **Q / E**, **J / L** for the arrow player, **LT / RT** or the touch **Drift** button. Release it and steer into the slide to straighten out. The jump button still brakes. Race karts accelerate automatically. Press **T**, **K**, gamepad **X** or the action button on touch to use a charged boost. Motor sound follows speed and throttle. Adjust it with **Settings → Effects**.

### Karts and taxi rides

Find the red kart at Promenade, blue at Funfair, purple at Gem Ridge and gold at Downtown. Each has one seat. Put down anything you’re carrying and stand beside a parked kart. Use **F**, **N** for the arrow player, **D-pad down** or tap **Drive kart**.

- Move forward to accelerate, backward to reverse and sideways to steer. The right stick or mouse rotates your camera. Press the jump button to brake, or tap **Brake** on touch.
- Interact again to step out. The game checks the other doors first and puts you on the roof if all sides are blocked. A speeding kart can knock someone down or break through scenery. A wrecked or submerged kart returns after six seconds if its parking spot is clear.
- For a fare, drive the red kart straight ahead to the duck at the yellow checker ring. Brake inside the ring. Find the mint stop on the map and stop there to earn **at least 20 coins for the driver**. Exiting ends the fare. Six stops rotate and damaged stops move. One passenger is available at a time, even while the others are playing a shared job.

### Bay Threads clothing store

From the starting promenade, go diagonally forward and right. Look for the purple striped awning and the T-shirt on the map, just west of the Surf Club. Step onto the purple mat or go inside and press **F** on the main keyboard, **N** for the arrow-key player, **D-pad down** on your controller or tap **Shop**. Shopping pauses play for everyone. If the entrance or counter breaks, use **Pause → Rebuild area**.

- Use left and right to change racks. Try on items for free and drag the model to turn. With a controller, press **A** on an item to move to checkout, then **A** again to buy. On screen, select **Buy & wear**. Choose **Leave**, **B** or **Esc** to return to the street.
- **Buccaneer** costs 75 coins, **Moonwalker** costs 100, **Bumblebee** costs 65, **Adventurer** costs 85 and **Explorer** costs 110. Each includes five pieces. You can buy them separately for 10–25 coins each. The set price drops by the cost of any pieces you own. Mix your purchases with the seven free outfits in **Wardrobe** in any mode.
- Everyone playing when a shared job finishes gets the full payout, including bonuses. Each slot has a separate wallet. Solo play shows the balance beside the stars. Split-screen shows it on each player's badge.
- Coins, purchases and equipped clothes save automatically by **P1–P4** in the current browser on this site. Use the same slot next time. Reset, rebuilding, wardrobe reset and changing game modes keep your wallet and purchases. Clearing the site's data removes them. If storage is unavailable, the game displays **Unsaved** and changes last for this session.

### Trophies and backups

Open **Trophies** from the title medal or the pause menu. Select a slot to see medals, 15 star locations, six pearl clues and 22 kinds of work. Shared job completions and star finds count for everyone playing at that moment. Repairs, taxi rides, purchases, driving and match wins count for the player who earned them. Stars and live events reset on a fresh start. Structural damage persists until the crew repairs it or you rebuild. Your collection keeps each unique star.

**Settings → Player saves** lets you back up a slot as a JSON file for another browser or a downloaded build. Exports use the new name, such as `Wobble-Bois-P1.json`. Earlier `Tumble-Bay-P1.json` files still work. Export the current slot before moving. In the destination browser, select the receiving slot, import the file and review both summaries. **Replace** overwrites that one slot, including purchases. **Cancel** leaves it unchanged. The file contains player progress, name, appearance, property, vehicle unlocks and upgrades, businesses, paint, clothes and career ranks. Version 5 accepts backups from versions 1 through 4. Older backups retain lifetime totals and give one completion for each known job because those files only tracked which kinds you had finished. It excludes the current map, match, control bindings and browser settings.

### Rotating harbor jobs

Press **Tab**, use **D-pad up** or tap **Jobs** to open the harbor map and job board. Follow the pink markers. The board shuffles all five activities before repeating one. Each activity has four different routes. When you finish, everyone earns coins and the next job starts automatically. **Next job** skips the current activity without a payout. **Pause jobs** hides the featured activity and freezes its timer and progress. Deliveries, recycling, repairs and taxi rides remain available.

| Job | What to do | Reward per player |
|---|---|---:|
| Duck patrol | Approach three ducklings and lead them to the big duck in a captain’s hat. Split the flock between players or lead several at once. If you fall in the sea, your followers return to their starting spots. | 40 coins |
| Bucket brigade | Fill up at the blue hydrant. Stand near a fire and face it to spray automatically. Each player gets two sprays. Refill or ask a teammate to handle the third fire. | 45 coins |
| Sky hoops | Jump into all three pink hoops in any order. Double jump for the highest one. | 35 coins |
| Harbor dash | Run through five gates in order. The clock starts at the first gate. Teammates can run separate legs. Finish even if the bonus timer expires. | 30 coins plus 15 for beating the clock |
| Beach bowling | Find a beach ball at a white dot on the map. Kick, throw or roll it into two sets of pins in sequence. Release it before it reaches the target. | 35 coins |

### Parcel delivery

For the first optional delivery, walk straight toward the gold parcel. Hold both grips to pick it up, keep walking to the turquoise ring in front of Rescue and release both grips. A settled delivery pays each player 25 coins. The parcel is ready there for the next stop. After the first trip, destinations shuffle among the promenade, Rescue, Market, Surf Club, both docks, the Garage, the lighthouse and West Beach. Every second trip is an express delivery. At level 1, finish within 20 seconds of picking up the parcel for 10 extra coins. You still earn the base 25 coins if you arrive late. Players can drop and hand off the parcel. Water returns it to its pickup point. Pause and choose **Return parcel to pickup** to recover a misplaced parcel once everyone has let go.

The third-person camera starts one metre farther back. Use the mouse wheel to zoom and the first-person toggle to switch to eye level. The small map keeps north up. The white arrow shows your camera heading. Drag the scene or use the right stick to look around. The arrow-key player uses comma and period. Stars and job progress are shared for the session. Resetting with R, switching modes or reloading starts a fresh session and keeps saved wallets and clothing.

### Smash, recycle and rebuild

In **Open World** and **Practice Pier**, punch a target, throw something heavy or use a toy weapon. Kick with **C**, **P** on the arrow keyboard, **X** on an unarmed controller or **Kick** on touch. With no target in front you'll hit the ground ahead. Try two kicks on the same wooden panel at the pier or three on the promenade. Watch for cracks and be ready to jump.

- In Tumble Bay, kick a cottage door twice and walk in. A broken street panel opens a 2 × 2 metre hole. Walls, roofs, shop awnings, shelves and signs break in sections. Try knocking a hole in a wall while leaving the roof intact. Break the last supporting wall to bring the roof down. You can also smash roads, shop fixtures, trees, trampolines, bridges, boats, the ferry, the lighthouse and even cloud platforms.
- On the pier, break a climbing platform or knock out a hoop post. Once the rim comes down, throwing a ball through the gap no longer scores.
- Trim and small decorations break with their supporting piece. The sky, water and game markers stay in place. Broken balls, crates and the parcel come back after six seconds. If the original landing spot is gone, the game looks for surviving ground.

**Recycling** is a repeatable job in Open World. Walk into the bright green nuts left by wreckage. Everyone shares the three scrap slots. Once they're full, any player can step into the lime ring to earn **30 coins** for each player. Start at the Garage. Later batches rotate among the Garage, Market, Surf Club and West Dock. Open the harbor map to check the count and find the ring. While someone carries the parcel, the delivery takes priority on the objective display.

**Repair a section** by facing a crack or a gap with one green nut in the shared bin. The spanner and outline show the target. Mint means ready. Amber means you need scrap, a support underneath or a clear space. Press **F**, **N**, **D-pad down** or tap the repair prompt. Fixing costs one shared scrap and gives no coins. Restore the ground first if a fixture has lost its support.

Choose **Pause → Rebuild area · Keep score** to restore the scenery, restock the pads and bring everyone back to the start empty-handed. The team keeps its completed job steps, collected scrap, coins, stars, delivery stop and hoop score. Refill water packs and pick up any unreturned ducklings again after a rebuild. The parcel returns to its current pickup. **R** restarts the session, clears shared damage and keeps all player purchases.

### Movement and Practice Pier

Tap **left Shift** to switch between walking and running. Tap again to walk. The arrow player uses **right Shift**. Each player's choice lasts across rounds. Leaving a seat clears it.

Tap **1**, **backslash** on the arrow keyboard, **Y** on a gamepad or **Dash** on touch for a short burst on foot. Move to choose a direction, or stand still to dash where you face. Start on the ground with your hands free of passengers and cargo. You can still be hit and walls stop you. Dash recharges in 1.1 seconds and leaves your run toggle alone.

Sprint toward a cloud and jump from the edge. Aim for its white center. Try the clouds off Practice Pier or either side of the harbor before attempting a mid-fight escape.

Press Jump again in the air (Space, Enter, gamepad A or touch Jump) to tuck and somersault. Steer on the second press for a burst in that direction. Time it near the apex for extra height. Land to recharge.

Tap **Fall** while walking to roll or while running to slide. Both can duck a straight punch. Sprint and jump toward low cover to vault. Hold both grips and move against a wall to climb. Stop to cling, move sideways to shimmy, back up to slide down or press Jump to kick off. Jump under a ledge, stop steering and grip to hang. Face a passing vehicle and hold a grip to ride the outside. Release or jump to let go.

Stand still and hold Fall, then move to crawl while tumbling. If a low ceiling prevents you from getting up, move to crawl out. A ring marks a 0.4-second guard against melee attacks and grabs after you stand up. Gripping or attacking ends the guard early.

The full hoop rim, posts and feet block characters. Aim through the opening. Fast crate throws can knock players down and break their grips.

## Touch and controllers
On a phone, drag the stick to move. Tap **Run** above the stick to toggle sprint. Swipe the scene to rotate the camera, including during a lift. While carrying, hold **Spin L** or **Spin R** to wind up a throw. Tap either grip to toggle holding, enable both grips to raise cargo, then Throw. Tap Jump near a gripped ledge to pull up. Hold Fall for ragdoll. Landscape gives the widest view.

On a standard gamepad, press a button to activate. Move with the left stick, click it once to toggle sprint and look with the right. The right stick keeps controlling your camera during grabs and lifts. Hold D-pad left or right to spin a carried player or object. Use triggers to grab, both triggers together to lift, X to throw, A to jump, B to shove, D-pad down to fall, Start to pause and hold View to leave.

## Local split-screen

Play on one device with up to four people. Each player gets a camera and a color. All players share the world, props and objectives. For gamepads only, press Start on each standard controller. To mix keyboard and pads, move with WASD first and then press Start on each pad. Pressing Start on an assigned pad pauses or resumes the session. Hold View / Select for one second to leave. Disconnecting releases held objects. When the last player leaves the game returns to solo keyboard control.

Press 2 or click + P2 for an additional keyboard player. Press 2 again to leave. Use arrows to move, right Shift to toggle sprint, Enter to jump, J and L to grip, both together to lift, K to throw and M to fall. R restarts the current session. Touch controls serve one player. Browser gamepad support and the number of controllers available depend on the device. Run npm test in playground for locomotion and simulated multiplayer checks.

## Friendly sparring

Sprint into a **Shove** to tackle. Both players can tumble. While holding one grip, Shove performs a hip toss. On a downed rival, the left grip targets the nearest exposed hand or head and the right grip targets a foot. Add the other grip to lift. Tap Fall while lifting for a downward slam, or Shove for an upward launch. A thrown rival can knock another player down.

Face someone nearby. A punch staggers, a third linked punch launches, a kick knocks them down and a shove creates space. Every attack has a short windup and recovery. Two punches that connect on the same simulation tick both land. An earlier hit can interrupt a later attack. Solid obstacles block strikes and grips on players and cargo. There is no damage meter. In matches, falling into the water eliminates you for that round.

| Action | Main keyboard | Arrow player | Standard pad |
|---|---|---|---|
| Move / toggle run | WASD / left Shift | Arrows / right Shift | Left stick / L3 |
| Dash | 1 | Backslash | Y |
| Rotate camera | Mouse drag | Comma / period, semicolon / quote for pitch | Right stick |
| Switch first person / chase view | B | / | Click right stick |
| Aim in first person | Hold right click or Q | Hold J | Hold LT |
| Fire in first person | Left click or T | K | RT or X |
| Spin while carrying | Hold Z / X or Shift + A / D | Hold U / O | Hold D-pad left / right |
| Left / right punch | Z / X | U / O | LB / RB |
| Kick / shove | C / V | P / Y | X / B |
| Grip left / right | Q / E | J / L | LT / RT |
| Use weapon or vehicle tool | T | K | X |
| Lift / throw | Q + E / T | J + L / K | LT + RT / X |
| Jump / escape / brake | Space | Enter | A |
| Interact | F | N | D-pad down |
| Fall | G | M | D-pad down |

Hold either grip near a player. Keep holding while lifting or moving. Release to drop or tap throw. Two carriers can grab the same player and must both lift to raise them. A held player can tap Jump three times to break free. On touch use Jab, Cross, Kick and Push with the existing grip toggles. The bumpers now punch, so use View / Select to leave.

### Combos

Land two quick punches on the same player, then choose a finish. Tap each button separately. You can enter the next attack during the previous hit.

| Finish | Main keyboard | Arrow player | Standard pad | Effect |
|---|---|---|---|---|
| Uppercut | Z X Z | U O U | LB RB LB | Launch upward |
| High kick | Z X C | U O P | LB RB X | Knock down and away |
| Power push | Z X V | U O Y | LB RB B | Drive toward an edge |

Either punch can start the chain. A missed attack breaks it. A kick or shove after one punch also gets a power boost.

## First-person view

Use the crosshair button, **B**, **/** for the arrow player or click the **right stick**. Each local player chooses their view independently in Open World, Practice Pier, arena battles and local games. The camera follows your seat on a train or in a vehicle. Dedicated shooting battles start in first person and restore your previous choice when you leave.

With a gun equipped, point at the target, including above or below you. A gold flash confirms a hit. Shots start at the barrel, so a nearby wall can block the shot even when you can see over it. Click the scene to capture the mouse where the browser allows it. **Esc** releases the pointer. Dragging works without capture. On touch, tap **Aim**, swipe to line up and tap **Use**.

## Toy weapons

In all three modes, walk over a colored pad with empty hands to pick up a weapon. Face a target and press **T**, **K** on the arrow keyboard, **X** on a pad, or **Use** on touch. Tap once per shot or swing. Shots leave the tip of the held toy. A close wall can block the barrel, and a rival beside it can still take a point-blank hit. The player label shows the remaining uses. Grabbing still works while armed. Throwing takes priority while carrying someone or something, and gamepad X kicks when empty-handed and unarmed.

| Weapon | Uses | Try it |
|---|---:|---|
| Pop pistol | 1 | Aim down a clear lane for a fast, powerful shot. On Practice Pier look for the yellow pad to the left of the starting spot, just past the beach balls. |
| Bubble blower | 6 | Nudge a rival toward an edge with repeated hits. |
| Sky rocket | 1 | The slow rocket bursts on contact or at the end of its range. Nearby rivals can get caught in the blast. In free play it also damages nearby scenery exposed to the blast. |
| Boxing glove | 3 | Get within five meters and send a rival up in the air. |
| Mallet | 3 | Swing at nearby players or smash cover. Available in Mayhem, Open World and Practice Pier. |
| Skip disc | 4 | Bank shots off walls in Battle Mode. |
| Foam fan | 3 | Fire a short spread at nearby rivals in Battle Mode. |
| Plunger | 3 | Pull an opponent toward you in Battle Mode. |

Cover blocks shots. A pickup returns after nine seconds if the platform survives. You can pick up a new weapon after you spend the last charge. Each round starts unarmed. Colored diamonds mark available weapons on XL minimaps. From the Open World starting point, look left for the red rocket pad and right for the yellow pistol pad on the promenade.

## Sound

Click or tap the game or press a keyboard key to unlock audio if your browser blocks automatic playback. The speaker button mutes the mix. Open **Settings** from the title or pause menu to change music, effects and harbor levels independently. **Mute music** silences only the soundtrack. The yellow next-track button skips to the next instrumental. The playlist cycles through *Boardwalk Bounce*, *Whirlwind Swing* and *Skyline Surf*. Preferences persist when browser storage is available. The standalone HTML includes all audio.

## Battle Mode

### Local games

Select **Battle Mode → Local games** to pick a game, CPU skill and time. One to four players can share the screen. CPUs fill an opposing spot when playing alone and balance the team games. Fixed playing surfaces keep the goals, lanes and course usable. Use **T**, **K**, gamepad **X** or the labeled touch button for the main action.

| Game | Objective |
|---|---|
| Football | Dribble by running into the ball. Shoot near it to kick toward the opposite goal. First to three. |
| Basketball | Run into the ball. Hold **Shoot** and release by feel. Hold longer from farther out. Early throws fall short and late throws go long. Timing feedback appears after release. Shoot close for a wider window and two points, or beyond the arc for three. Hit to steal or chase a rebound. First to six. |
| Bowling | Play three frames in parallel lanes. Move sideways and time the arrow. Aim just off the head pin to send pins into their neighbors. Strikes add five points and spares add two. |
| Kart racing | Steer through the gates for three laps. Karts accelerate automatically. Jump brakes, Boost spends a charge and lightning bolts refill it. |
| Capture the flag | Touch the enemy flag, then return to your ring. Knock the other flag loose with a hit. First to three captures. |
| Hide & seek | Hiders get eight seconds to scatter. The seeker tags by touch before time expires. |
| Co-op survival | Beat three waves together. Push enemies into the sea or hit them three times. Surviving teammates bring everyone back for the next wave. |
| Demolition | Land the last hit to score. Crates are worth one point, blue safes two and gold vaults four. |
| Shopping carts | Steer down the hill. Hop over crates and cross the green strips for speed. |
| Demolition derby | Ram the sides of other cars and avoid orbiting bumpers. Keep the most armor. |
| King of the hill | Stand alone in the gold ring for 15 seconds total. The ring moves every nine seconds. |
| Floor is lava | Run to blue stones or jump clear during eruptions. Each player gets three lives. |
| Tug of war | Pull the other team off the pier twice. Choose Mixed challenges or practice one of the six games below. |
| Dodgeball | Pick up a ball, throw or time a catch with empty hands. First team to five wins. |
| Giant vs three | Choose the giant. Stomp or jump the shockwave. Hunters must beat the giant before time expires. |
| Zombie survival | Survive until dawn together. Use Flash to repel zombies and the green cross to heal or revive. |

#### Tug of war

**Mixed challenges** opens with two timed pulls, then shuffles the other five challenges. Each player gets prompts for their own controls. You can select one challenge for the whole match under **Battle Mode → Local games → Tug of war → Challenge**.

| Challenge | How to pull |
|---|---|
| Pull on green | Tap Pull once when the ring turns green. The beats speed up. |
| Button mash | Tap Pull as fast as possible. Release between taps. |
| Button sequence | Follow the gold key from left to right. A mistake restarts that group of four. |
| Spin one stick | Turn the left stick in full circles in either direction. |
| Spin both sticks | Circle both sticks. The slower stick determines your score. |
| Aim and press | Move the white dot to the gold target. When it turns green, press the indicated button. |

| Control | Main keyboard | Arrow player | Standard pad | Touch |
|---|---|---|---|---|
| Pull / Jump / Push | T / Space / V | K / Enter / Y | X / A / B | Tap the named button |
| Left stick, clockwise | W D S A | ↑ → ↓ ← | Left stick | Left circle |
| Right stick, clockwise | Z X C V | U O P Y | Right stick | Right circle |

On a keyboard, cycle through the four keys for each stick. Reverse the order to turn the other way. For Aim and press, hold two adjacent directions for a diagonal.

### Arena battles

Select **Battle Mode** on the title screen or during play to compete on one device. Connect the controllers first and press Start on each. With **CPU rivals** off, starting solo adds an arrow-key player for a second person. Pick first to 1, 3, 5, 7 or 10 points and 45, 90, 180 seconds or unlimited time. The sole survivor wins a point. Simultaneous elimination and timeout score zero. After elimination your camera follows a survivor. The gold **Spectating** label shows their player number until the next round. Changing the roster restarts the round and departing players lose their points. R resets the match. After a win Start also rematches. Select Battle Mode → Practice Pier to return to the pier.

For solo play, choose **CPU rivals → Add 1 CPU**, **Add 2 CPUs** or **Fill to four**. Only human players get a viewport and save progress. Local players can take over CPU slots. CPU rivals look for a landing before crossing a gap. If a target falls over water they switch opponents or head back onto a safe platform.

Choose **Standard** or **Mayhem** below the arena preview. The preset applies to all six arena games. Local games, Practice Pier and Open World keep their own rules.

| | Standard (default) | Mayhem |
|---|---|---|
| What breaks | Loose crates, buoys, marker posts and small trees | Also platforms, cover, towers and moving hazards |
| Classic weapon pads | Includes the skip disc | Includes the mallet |
| Throwing a rival | Shorter throws from a standstill. Spin to build power. | Extra power even without a spin |

Map hazards still run in both presets. Watch for sinking decks, cars and spinners. The 14 smaller arenas now have about 50% more playable ground. The four XL layouts keep their original size.

**Recover from a throw.** Hold either grip as you fall past an exposed edge, even if you're tumbling. Press Jump to climb back up. You can hang for about 1.6 seconds and catch once per fall. Release your grip to drop.

**Watch the clouds.** Landing starts one timer for everyone on that cloud. After two seconds, it shakes and fades. At three seconds, everyone still on it falls through. It returns eight seconds later once the space is clear. Jumping in place cannot reset the timer. Kicks, mallets and blasts cannot destroy clouds.

**Teams & twists** offers three ways to pair the four seats in 2v2. CPUs fill empty seats. Partners share round points and Crown Rush time. Pick Gentle, Regular or Fierce rivals, adjust gravity, change platform strength in Mayhem or add Electric tide, Crosswinds or both. Choose **New toys** or **Shuffle** for the three new weapons, or **None** for a match without pickups.

**Smash** is selected by default. Change **Game** to try any of the six rules on all 18 maps.

| Game | How to win |
|---|---|
| Smash | Knock everyone else into the sea. No timed hazards are added to the arena. |
| Quick Draw | Land the first pop pistol hit or be the last survivor. One shot per press. |
| Blaster Ladder | Land a hit with the bubble blower, skip disc, sky rocket and pop pistol in order or be the last survivor. Teammates share progress. |
| Meteor Shower | Dodge the red circles. Meteors launch nearby players. In Mayhem they can also blast holes in the floor. Be the last survivor. |
| Hot Potato | Get close to a rival to pass the bomb. The 14-second fuse keeps counting down after a pass. The holder is out when it explodes. Survive the last blast. |
| Crown Rush | Follow the gold arrow and collect the crown. Hit or grab its wearer to steal it. Wear it for a total of 12 seconds in one round or be the last survivor. |

Quick Draw and Blaster Ladder supply the weapons and refill ammunition. Other rules use the weapon pad setting.

**Break the arena in Mayhem.** Punch or kick cover, moving machinery and cargo. With no target in front, a kick hits the floor ahead. Watch for cracks. A hard throw can smash a panel, leaving a hole where a rival was standing. The arena rebuilds every round. The distant scenery around the battle arenas stays decorative.

Use the arrows beside **Arena** to see a preview, a tip and the **Crate drops** badge where applicable. Pick one arena, **Rotate all** to play all 18 once in shuffled order before reshuffling, or **Rotate new** for the last 12, beginning with Cargo Clash.

Each round shuffles the players across a different set of starting spots. You start facing the middle. Duels use opposite sides, trios use three distinct spots and four players start in a mirrored formation at the same height and distance from the center. Some XL rounds start on the outer roofs. Your minimap rotates with your camera, with a white outline around your player.

On the ten arenas with **Crate drops**, a bell and a flashing target warn you before a crate falls. A direct hit can knock you down. Dodge, then hold both grips to pick up the crate and throw it at a rival. Up to three crates stay in play. The game reuses unattended crates after they slow down.

Spinners speed up for the first 65 seconds of each round. Jump over them early while there’s still room to land. You can ride moving platforms, but getting caught under a descending platform eliminates you for the round.

### Original arenas

- **Beacon Spin** — Jump the striped sweeper as its rotation speeds up. Watch for falling crates.
- **Reef Crossing** — Fight across raised islands, lanes and open water.
- **Breakaway Bay** — Flashing tiles sink in sequence, leaving one safe central tile.
- **Lantern Heights · XL** — Cross narrow ridge bridges or ride lifts between temple rooftops.
- **Tidal Works · XL** — Dodge four rotating sweepers and use shuttles along the perimeter.
- **Cloud Citadel · XL** — Ride the central lift or climb the outer courts.

The three original XL arenas start with three throwable crates on the central deck.

### New arenas

- **Cargo Clash** — Duck behind shipping containers and grab crates in the lanes.
- **Twin Turbines** — Dodge two sweepers spinning in opposite directions.
- **Sundial Peak** — Climb the terraces or ride a lift to the summit.
- **Driftwood Docks** — Cross the water on moving pontoons.
- **Rush Hour** — The two 44-meter roads cross at the center. A moving car can launch you off the road. Jump over traffic or use the corner sidewalks.
- **High Tide** — Leave the striped causeways when they flash red.
- **Pinball Plaza** — Knock a rival into a bumper to send them flying.
- **Slipstream** — Follow the conveyor arrows around the open center.
- **Bounce Brigade** — Use the trampolines to reach the central tower.
- **Frostbite Floes** — Slide across ice and brake on snow.
- **Galleon Gap** — Cross between ships before the gangways sink.
- **Skyline Rush · XL** — Ride lifts to the helipad and fight across the rooftops.

## Overhead carry and spin release

One grip drags. Add the second to lift overhead, then release one to lower. On a controller, hold **LT + RT** to lift. **Right stick** orbits the camera at your normal sensitivity. You can look around while standing still without turning the carrier or winding up a throw. Move with the left stick to face the direction you want to throw.

Hold **D-pad left or right** to spin. You can still look around while spinning. Press **X** to throw, or release the last trigger during a fast spin to sling the opponent sideways. A slow release drops them. While lifting someone on your own, press **Shove** (V, Y, B or Push) to launch them upward.

For a **power throw**, hold a player, crate or ball and turn quickly in one direction. Throw when the power prompt appears. Reversing or stopping loses the boost. On keyboard hold Z or X to spin while carrying. Left Shift with A or D also spins in place. The arrow player holds U or O to spin. Mouse drag, comma and period, and touch swipes always turn the camera. On touch the Jab and Cross buttons become Spin L and Spin R while carrying. For a cooperative lift both partners must raise the opponent.

Player holds end automatically after four seconds. After a release the carrier waits 1.5 seconds before grabbing anyone, and the freed player has 1.5 seconds of protection from every carrier. Let go of both grips after a forced release to rearm them. Crates and ledges remain available.

The scoreboard shows each player's round wins and the match target. Practice Pier counts shared hoops.

Object strikes use the usual punches, kick and shove against loose balls and crates. Jumping brings out a big smile. Players slide off other players and cannot use them as jump platforms.

## Life in Tumble Bay and new local games

### Living city

Open the harbor map and choose **Bay radio**. Call in a robbery, crash, fire, collapse or storm, or switch off automatic incidents. Clear weather prevents storms. Keep clear of the red warning rings and give construction workers space to rebuild. Follow a resident through the day to see their home, workplace and shopping stops.

### Physical damage and gear

Open **Harbor map → Gear** to choose a tool for each player. Use empty hands and press **T**, **K** on the second keyboard layout, **X** on a pad or the touch action. Aim the camera toward a ledge to grapple or deploy the parachute in flight. Tap again to release. For the winch, face cargo or a parked vehicle within 15 m, then tap to latch, reel and cut. Hold either grip to catch a moving vehicle. Jump to leap away. Stop on a wrench pad for repairs. Watch for red roof warnings. Rebuild supports to prevent collapse.

### Heists and jail

On the map choose **Heists**. At the bank west of Market, interact with the alarm and stop the dial on green twice. The blue lookout radio adds 20 seconds. Grab the green bag for West Dock. On the truck, hold a grip, use the action to cut the lock, then take the gold to the hideout. The action key is **F**, **N**, **D-pad down** or the on-screen prompt. Each job pays 95 coins per free player. An assisted truck getaway adds 15. To steal a marked private coupe at North Gardens or Container port, use its Steal prompt, then park and exit on the red pad for 35 coins. Get out of sight or outrun the light for seven seconds per star. In jail, follow the pad sequence and unlock the gate, break through, wait out the sentence or ask a teammate to pull the outside lever.

### Homes, businesses and professions

Open **My Bay**. Furnish Reef Flat or Dusk Loft above the North Quay arcade. In Garage, buy a vehicle and add power, brakes, handling or armor. The four professions in Jobs each equip a tool after five qualifying jobs. Under Shops, buy a business for regular income. You earn while your player is in the open world and the counter, floor and at least half the roof are intact. The browser remembers shared structural damage between visits. Rebuild clears that damage and keeps purchases.

### Local games and cups

From **Battle Mode → Local games**, choose any of 26 games. The action button is T, K or controller X. Hop crates in Shopping carts. Ram broadside in Demolition derby. Use Jump to brake in either game. Hold the golden hill alone for 15 seconds or survive the lava on blue stones. In Tug of war follow each new challenge or select Pull on green for the original timing game. In Dodgeball use the same action to throw and catch. In Giant vs three, stomp as the giant or jump the shockwave as a hunter. In Zombie survival, flash to repel zombies and use first aid to recover or revive a teammate.

### Character, scenery and controller polish

Try a sunset walk from the garment racks in Bay Threads to the elevated apartments at North Quay. Look for each shop’s own displays and each apartment’s wall art. Change **Settings → Harbor light** to night and **Harbor weather** to rain to see the lights in a downpour. The shadow map follows the group. When players are more than 42 meters apart along either map axis, it follows player one.

### Northern coast

From the original islands drive north from Warehouse, North Gardens or Airport. The map has 14 harbor stops, eight countryside stops, four city districts, Harvest Hall and Bluewater Pier. To fly together, board the airliner on the airport apron before the pilot takes off. Up to three passengers can join. Use the vehicle action to take off and land. The next passenger takes over if the pilot leaves.

### Construction, cargo and power

Choose **Harbor map → Gear → Construction kit**. Press Interact with empty hands to cycle Ramp, Deck, Wall, Pillar and Undo. Press Throw to place a green preview or undo the last piece. Each player gets 24 parts. Build across water by extending a supported deck. Player structures clear on rebuild or leaving the map.

Carry chairs, stools, casks, coolers or baskets. Try the drawers in the villas and Garage. Loose cargo can float on the waves. To carry cargo by road, approach a stopped wagon or private coupe from behind. Interact to open, then again to load a nearby object. Reopen to unload. Hard impacts can tear the lid off.

In Bay radio, **Electrical fire** cuts the power. Soak the wooden shutters before fire crosses between cottages. Restore Mains east of Garage or use Backup at the port. The Shops switch by Market and Lifts switch downtown control individual circuits.

### Residents, buses and public services

In **Harbor map → People**, choose a player and mark any of 45 residents. Talk again for a family letter, then follow the envelope. Residents follow shifts, shop, take breaks and go home. Traffic responds to red lights, pedestrian crossings and power cuts. The city clock advances during Open World play, including while you’re out at sea. Pausing or closing the game stops the clock. Friendship and rivalry are remembered per slot in this browser, separately from portable backups.

Board either bus at a yellow B stop with Interact. Tap again during the ride to request or cancel the next stop. Use Jump to get off a bus or train between stops. Use Bay radio → Resident rescue to call for help. Interact near the injured resident and carry them to Rescue or a Care Clinic in Market Heights or College Green. Both grips lift people too. Assaults attract police.

Inside Market, buy groceries for 3 coins. Deliver them to Bay Diner in Surf Club for 12. A 4-coin lunch boosts movement for one minute. Hit the center light three times in a row on the arcade cabinet for 8 coins. Get 15 seconds of guard with a free checkup inside Rescue.

### Careers and train rescue

Choose **Harbor map → Careers** and pick a leader. The leader’s rank sets the route and deadline. Follow the mint marker and use Interact with empty hands. A red marker means wait for green. Builders and mechanics alternate east and west. Pilots file a flight plan at Airport, fly through each hoop, then land on the runway. Drivers scan parcels, stop inside the circles in a road vehicle and deliver on foot.

Everyone who contributes and finishes the shift earns 40, 50 or 60 coins. Promotions after one and three shifts add work and shorten deadlines. The timing window widens with rank. Ranks save per player, including in portable backups. The earlier rotating jobs and contracts remain available.

For **Train rescue**, travel to Container port, follow the marker to the crossing and sound the alarm. Prime the hydrant and stay near each fire until it goes out. Carry the guard to first aid, replace the rail, pump the jack and reopen the crossing. A crew can share tasks, or one player can do them all. Each contributor gets 90 coins and credit for their own roles.

### Ten more local games and tournaments

In **Battle Mode → Local games**, choose a single game, repeat one for 3 or 5 rounds, or shuffle 3, 5, 10 or all 26 games. Your selection goes first. Timers apply to timed games only. Speed changes play speed. Hazards changes the pace of obstacles and objectives in the ten new games.

Each win earns 3 points and a draw earns 1 by default. Choose Wins only for one point per win, or 6 for final win to double the last prize. Team winners each earn the full amount. Cup scores follow seats, including CPU replacements, and clear when you start a new cup or leave. Between games, press Start, R or the scorecard button. During play R retries the current round.

| Game | How to win |
|---|---|
| Train robbery | Bank five bags on either green pad. Hits force drops. |
| Monster truck racing | Steer through two laps, recharge Nitro on big landings and brake with Jump. |
| Pirate ship battles | Fire over the bow. Anchor with Jump and repair with green barrels. |
| Capture the chicken | Catch the hen and follow the arrow to the lit nest three times. |
| Explosive hot potato | Pass it by touch. The fuse keeps burning. Two lives each. |
| Prison escape | Touch three keycards in order, avoid the red patrols and reach the gate. |
| Sumo | Stay in the shrinking ring. Push or throw your rivals out three times. |
| Avalanche | Avoid the marked lanes or jump over small snowballs. |
| Tower topple | Fire wrecking balls. Take a pillar for one point and bring down the crown for three more. |
| Physics mayhem | Collect ten cells while the forces change. Falling costs a point. |

### Character control, driving and split-screen performance

Move into a wall with both grips. Stop to cling, move sideways to shimmy, back up to descend or Jump to kick off. Your character braces near edges, looks toward a gripping hand and shifts posture under a load. Use both grips on one piece of cargo or a single grip on an exposed hand or foot.

Steering now eases at high speed. Holding the opposite direction brakes before reversing. The camera looks ahead as you accelerate. Use the right stick or drag to look around. The camera holds that angle briefly before following your steering again.

Each split-screen view has its own player card with wallet, input and current action. The shared objective opens the map. Visit the coast at sunset or turn on rain in Settings to see moving clouds, water reflections and ripples. Shoreline foam changes when docks break or return.

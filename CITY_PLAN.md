# Tumble Bay city plan

Use this with [the roadmap](ROADMAP.md) and [the development handoff](HANDOFF.md). The playable street layout lives in [city-plan.js](playground/city-plan.js). Coordinates are metres, with east along positive X and south along positive Z. Keep the two in sync as the city grows.

| Area | Center | Purpose and connections |
|---|---|---|
| Waterfront | 0, 0 | Original shops, homes, jobs, rescue station and ferry. The east and west bridges lead to the airport and warehouse. |
| Pier Boxing | −35, 52 | Teal arch and blue canvas at the south end of West Dock. From the Promenade, head west to the crane and continue south. |
| Comet Boxing | −59, 42 | Coral arch and purple canvas on the Funfair pier. Head southeast from the Funfair stop and pass the Sky Wheel. |
| Downtown | 68, −60 | Skyline and Prism towers, lifts and storm drains. The hatch at (80, −87) opens beside the City Line spur. Keep its climb-out 0.85 m south of the cover so players step onto the street and can reach the ladder again. |
| Market Heights | 172, 0 | Mixed housing and shops with a supermarket, clinic and fountain square. Its eastern street connects to the retail park. |
| West End | −172, 0 | Apartments, shops, school and playground. The west road continues toward Buttercup. |
| College Green | 4, −180 | School, garden, clinic and flats between the northern causeway and the Cloudcap road. |
| South Beach | 40, 106 | Groceries, workshops, apartments and recreation beside the Reedwater route. |
| Orchard Plaza | 250, 18 | Harvest Hall, parking and a play area outside Market Heights. Approach from the west on the extension of the street at Z = 36. |
| Gem Ridge | −72, −87 | Crystal caves below two switchbacks. Summit Road continues north to College Green. |
| Bluewater Pier | 0, 354 | Southern launch for speedboats, ocean travel and ship encounters. |

## Built layout

The original 88 × 62 m waterfront and four road grids occupied 56,560 m². Orchard Plaza adds a 64 × 68 m site at the eastern edge, sharing a one-metre strip with the grid. The two boxing piers add 424 m² along the southern shore. Together these sites cover 61,268 m², about 11.23 times the original central area. The ring road continues east of the plaza.

- The four grids have 22 buildings, ten second floors, four public greens and a parked vehicle by each green. Keep through traffic on the street grid and pedestrians on the signed crossings. Market Heights and South Beach retain their smaller Fresh Basket stores.
- Harvest Hall occupies 54 × 38 m at (250, 6), 4.5 times the footprint of Fresh Basket. Its street doors face south. The main aisle runs north through Orchard, Bakery, Pantry and Chilled to the stockroom. Four conveyor lanes, café seating and visitor parking face the street. The Travel stop is at (250, 30) and a public wagon is at (242, 43).
- The site replaces four country cottages. Keep the 106 remaining addresses stable when changing vegetation or road grades. The other residences include 17 harbor and garden houses, two upper studios and 12 flats in six apartment buildings. Hosts need a continuous path between their work area and kitchen table. Leave purchased furniture positions, bedroom access and stair landings clear.
- City & Sea has six travel stops. The harbor and countryside add 14 and eight respectively. Support both individual travel and a four-player arrival at every stop.

## Harbor parking

Keep the red taxi kart by the first parcel. Seven vehicles have moved out of the original waterfront, leaving six on the central block and two working the docks. Preserve the pickup by its load, the fire engine by Rescue, the scooter by Market, the two aircraft by their launch areas and the forklift and speedboat at their docks. The eastern work fleet and the commuter routes remain separate.

| Travel stop | Parked vehicle | X, Z |
|---|---|---|
| Promenade | Red kart | −2.3, 17 |
| Funfair | Blue kart | −65.6, 12.4 |
| Gem Ridge | Purple kart | −65, −65 |
| Downtown | Gold kart | 61, −69.7 |
| Zip tower | Bicycle | −61.8, −17.5 |
| Twin Rivers | Wagon | −19, −76.5 |
| North Gardens | Private pink coupe | −33.4, −36.8 |
| Container port | Private purple coupe | 54.7, −96 |

These are starting positions. Travel lists the nearest available public vehicle within 16 m when opened. Keep space around each parking spot for boarding, pulling away and arriving as a group. Preserve the marked private coupes for the theft activity.

## Summit Road and City Line

The bridge in [ridge-bridge.js](playground/ridge-bridge.js) extends the road at (−91, −98) west to X = −98, turns north, then crosses east at Z = −120. Its final straight at X = −76 drops from 10.4 m to 7.2 m at the College Green street. Keep its six-metre deck and the sight line to the beacon clear. The caves remain accessible underneath.

[city-rail.js](playground/city-rail.js) uses the space between the harbor islands and the four street grids. Its approximately 873 m elevated loop runs along X = ±120 and Z = −143 and 75, with 25 m corner radii. The deck sits at 14.8 m. Keep columns clear of Summit Road and the main causeways. A rising spur from (78, −88.42) links the port siding to the eastern straight at (120, −25). The derailment scene stays on the siding.

| Clockwise stop | Street lift (X, Z) |
|---|---|
| College Green | −56, −157 |
| Market Heights | 127, −9 |
| South Beach | 20, 83 |
| West End | −127, −9 |

The four lifts are street interactions marked R on the map. The Travel menu still has 28 destinations. Keep space south of each lift for four disembarking riders.

## Playground clearances

| Area | Swing frame | Roundabout | Adjacent uses |
|---|---|---|---|
| West End | −155.4, 12.7 | −143.8, 20 | Trampolines, school route and east parking bay |
| South Beach | −22.7, 100 | −11.2, 108 | Skate ramps and west parking bay |
| Orchard Plaza | 262, 37 | 272, 39 | East lawn, supermarket pedestrian crossing and café |

Each playground has two swings and a four-seat roundabout. Keep the whole vertical circle clear for each swing, including the space above the crossbar. Reserve the same overhead clearance for the longer rope beside the warehouse zip line. Keep trees, benches and parked cars away from the swing paths and roundabout exits. Keep play areas outside through lanes. Preserve the road approach and parking markings when changing driving surfaces.

## Boxing piers

Pier Boxing extends from Z = 44 to 60. Comet Boxing extends from Z = 34 to 50. Leave the entire ferry route clear between the docks at X = −16.5 and 19.5, from Z = 36.4 to 41.3. Keep the nearest moored sailboat west of the West Dock extension. Keep the 9 m rings clear of cargo, traffic and mission spawns. Preserve both sets of stairs and the central path through each arch. The red and blue corners mark the same diagonal on the map and the canvas. The rings operate independently, allowing training or a local bout on each pier. Both use the existing Travel stops.

## Checks for each expansion

Test the drive and walk in, four-player travel, room and aisle clearance, destructive damage, repairs, saving and leaving the area. Update the player guide for new interactions. Record actual verification in [Progress](PROGRESS.md) and outstanding work in [Roadmap](ROADMAP.md).

## Surface boundaries

Keep the central spur outside the Rescue lobby and finish shop paths at the thresholds. Draw each road and sidewalk layer once at crossings. Keep the cornices of Bay Threads and Surf Club clear of each other across the alley. At the edges of North Quay and Downtown, neighboring ground tiles share an edge. In the valley the two western spans cover the river from X = −11 to −5. The visible planks extend onto the bank without a second solid floor there.

The four City Line platforms run alongside the rails. South Beach uses the direction of approach to align the platform even when the sampled track center is slightly off axis. Leave the colored lip along the viaduct clear of platform edges and rail markings.

Summit Road and the Ridge Bridge use independent two-metre panels. Place the upper edges on the driving grid, including at the flat bends and the transition to the College Green descent. A road or deck tile can fall away independently. Keep the exposed side of the adjoining tile visible until the road is repaired.

Both river crossings have 8 m decks. After blending the nearby house lots, meet the two riverbanks at deck height across the whole width and keep the terrain below the span. Continue the country road edge lines 3.23 m from the center. At College Green carry the approach paint under the first metre of the bridge to cover the district boundary.

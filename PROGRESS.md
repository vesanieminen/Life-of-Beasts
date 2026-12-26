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

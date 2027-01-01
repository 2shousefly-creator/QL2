import type { Battle } from './battle';
import type { Tactic } from './enemy';

// Every mission has a commander of its own. What they all know is in wits.ts
// and steward.ts; this is what sets one apart from the next: how daring they
// are, what they spend their supplies on, how they open a match, and which
// attacks they like. None of it is a script. What they do next depends on what
// their scouts see and on how the last attacks went, see ploys.ts, duty.ts and raiders.ts.

// How a commander thinks. `bold` is how many odds he asks for before he
// attacks, `thrift` the part of his income that goes into the base while his
// army is still small, `itch` the pause between small parties, `watch` the one
// between scouts, each compared to usual. `guard` is how much of his army he
// leaves with what he must not lose. `arms` are the ways to fight he prefers,
// best first, see LAND in steward.ts: 0 all arms, 1 men, 2 tanks, 3 artillery,
// 4 aircraft, 5 quick ones.
type Temper = { bold: number; thrift: number; itch: number; watch: number; guard: number; arms: readonly number[] };
const TEMPERS = {
  // Hunts whoever is out alone and is never where one looks for him.
  wolf: { bold:.95, thrift:.45, itch:.62, watch:.8, guard:.8, arms:[5,1,0] },
  // Saves up for a few heavy blows.
  hammer: { bold:1, thrift:.6, itch:1.35, watch:1.1, guard:.9, arms:[2,0] },
  // Shows himself here and strikes there.
  fox: { bold:.95, thrift:.52, itch:.8, watch:.75, guard:.9, arms:[0,5,3] },
  // Lets the others come, and hits back once they have bled.
  wall: { bold:1.2, thrift:.72, itch:1.25, watch:1, guard:1.5, arms:[3,2,0] },
  // Whoever holds the sky decides where the fight takes place.
  hawk: { bold:1, thrift:.6, itch:.8, watch:.85, guard:.9, arms:[4,0] },
  // Sees farther than others and fires from there.
  owl: { bold:1.1, thrift:.58, itch:1, watch:.6, guard:1.1, arms:[3,0,2] },
  // Flags, crates and workshops first. His army comes late and in numbers.
  trader: { bold:1.12, thrift:.85, itch:1.15, watch:.9, guard:1, arms:[0,2] },
  // Comes early and does not let up.
  viper: { bold:.82, thrift:.38, itch:.7, watch:1, guard:.7, arms:[1,5,0] },
  // Sits where everybody has to pass.
  spider: { bold:1.05, thrift:.5, itch:.95, watch:.8, guard:1.25, arms:[1,3,0] },
  // At home on the water.
  shark: { bold:1, thrift:.58, itch:.9, watch:.9, guard:1, arms:[0,4] },
} satisfies Record<string, Temper>;

// How he opens. To take flags is what everybody does; a rush comes before the
// other one has built much; to creep is to dig in around the middle flag; a
// boom builds first and fights later; eyes are scouts and cars for the crates;
// wings go for an airfield and dig means guns before anything else.
export type Opening = 'flags' | 'rush' | 'creep' | 'boom' | 'eyes' | 'wings' | 'dig';
// What a commander without a base does with the columns that come in over the
// edge of the map, see tide.ts and onslaught.ts. A fist waits for the next
// column before it goes in, a swarm comes in small parts from many sides, a
// decoy draws the guns away first, shells come from out of reach, wolves go
// for what cannot fight back, wings come by air, a block sits on the road, and
// relief goes to whoever is being attacked.
export type Habit = 'fist' | 'swarm' | 'decoy' | 'shell' | 'wolves' | 'wings' | 'block' | 'relief';
const HABITS: ReadonlySet<string> = new Set<Habit>(['fist','swarm','decoy','shell','wolves','wings','block','relief']);

export type Brain = Temper & { temper: keyof typeof TEMPERS; opening: Opening; ploys: readonly Tactic[]; habits: ReadonlySet<Habit> };

// One line for each mission: its number, the commander, and then, with a base,
// how he opens and the attacks he likes, best first, or without one what he
// does with his columns. Each suits the ground, what the mission is about and
// what the player has been given for it, and no two in a row are alike.
const KC = `
0 trader flags push pincer probe
1 wolf relief wolves
2 hammer creep push feint probe hunt
3 wolf eyes hook push hunt probe
4 viper swarm decoy
5 wall relief fist
6 spider relief block
7 fox dig lure push sabotage probe
8 spider block wolves
9 wall dig siege hook snipe probe
10 hawk wings pincer hook raid hunt
11 wolf wolves decoy
12 hammer flags pincer fork hunt probe
13 owl creep siege lure snipe hunt
14 spider block wolves
15 spider creep lure feint hunt sabotage
16 fox block decoy
17 viper rush fork push hunt probe
18 wolf eyes hook fork hunt raid
19 wall relief fist shell
20 shark relief wolves
21 hammer creep fork pincer raid probe
22 shark boom pincer push raid probe
23 shark dig siege push raid snipe
24 hammer fist relief
25 viper rush feint fork hunt probe
26 wolf block relief
27 fox rush fork hook hunt sabotage
28 hammer relief fist
29 fox decoy swarm shell
30 spider creep fork lure probe hunt
31 owl dig siege blackout snipe sabotage
32 fox flags hook feint sabotage hunt
33 trader eyes fork push raid hunt
34 hawk wings wolves swarm
35 hawk wings hook pincer raid hunt
36 hawk wings fork pincer raid probe
37 spider relief block
38 owl boom siege hook raid snipe
39 hawk wings relief fist
40 wolf wolves block
41 hammer boom push pincer hunt probe
42 spider dig lure siege snipe sabotage
43 wolf block decoy
44 owl shell decoy wolves
45 viper rush fork feint hunt probe
46 hawk wings relief block
47 wall relief fist
48 spider block fist
49 hammer fist shell
50 fox decoy block wolves
51 hawk wings wolves decoy
52 wolf eyes fork hook hunt raid
53 hawk boom blackout hook raid sabotage
54 viper rush fork pincer probe hunt
55 wall dig lure siege snipe hunt
56 owl dig blackout siege sabotage snipe
57 spider creep lure hook hunt sabotage
58 hawk wings feint fork raid hunt
59 hammer boom push fork snipe probe
60 fox swarm decoy wings
61 spider block fist
62 wall relief shell
63 trader flags fork hook probe hunt
64 fox creep feint blackout hunt sabotage
65 wall dig lure blackout snipe hunt
66 hammer creep fork siege hunt snipe
67 shark block wolves
68 viper swarm wolves
69 spider block decoy
70 shark wolves block
71 shark dig push siege raid snipe
72 shark dig siege pincer raid probe
73 hawk wings fist decoy
74 trader boom fork blackout raid probe
75 wolf eyes hook fork hunt raid
76 owl dig siege hook snipe sabotage
77 hammer creep push lure hunt snipe
78 fox dig blackout feint sabotage hunt
79 fox block wolves decoy
80 wolf relief block
81 hammer fist relief
82 hawk wings hook blackout raid hunt
83 wall relief fist shell
84 owl shell wolves
85 hawk boom fork feint raid sabotage
86 hammer boom pincer siege snipe hunt
87 shark boom fork push raid probe
88 fox decoy swarm shell
89 owl dig siege blackout snipe raid
90 wolf wolves block decoy
91 wall creep lure hook sabotage snipe
92 hawk wings blackout pincer raid sabotage
93 spider relief block
94 fox dig feint blackout sabotage snipe
95 wolf block wolves
96 shark boom pincer siege raid snipe
97 hammer fist relief shell
98 viper swarm decoy wings
99 fox boom fork blackout siege raid hunt sabotage
`, LD = `
0 trader flags push pincer probe
1 viper creep push fork hunt probe
2 wolf eyes push hook hunt probe
3 spider relief block
4 wolf decoy swarm
5 fox flags hook feint hunt sabotage
6 spider eyes lure push hunt probe
7 wolf block wolves
8 wall dig lure push sabotage probe
9 spider block wolves
10 hammer fist relief
11 viper swarm wolves
12 hammer boom push fork hunt probe
13 wall relief fist
14 wolf relief block
15 hawk wings pincer feint raid hunt
16 spider creep fork lure sabotage hunt
17 owl dig siege hook snipe probe
18 viper eyes fork hook hunt raid
19 hawk wings wolves
20 shark block wolves
21 shark flags pincer push raid probe
22 shark boom push siege raid probe
23 shark dig siege pincer raid snipe
24 hammer relief fist
25 fox decoy wolves
26 spider block relief
27 spider creep lure feint sabotage hunt
28 wolf eyes hook fork hunt raid
29 fox relief decoy
30 hammer boom push pincer hunt probe
31 wall dig lure siege snipe sabotage
32 spider block fist
33 owl creep siege hook snipe hunt
34 viper swarm shell
35 hammer creep fork push probe hunt
36 fox flags blackout feint sabotage raid
37 wolf eyes hook lure hunt raid
38 trader eyes fork pincer raid hunt
39 viper rush fork lure probe hunt
40 hammer fist relief
41 hawk wings hook fork raid probe
42 owl shell decoy
43 hawk boom pincer blackout raid sabotage
44 fox wings hook feint raid hunt
45 wall dig siege lure snipe hunt
46 wolf relief wolves
47 spider block decoy
48 wolf wolves block
49 hammer fist shell
50 owl dig hook siege snipe sabotage
51 trader eyes fork push raid hunt
52 shark dig pincer siege raid snipe
53 shark block wolves decoy
54 hawk wings fist
55 spider relief block
56 hawk wings block relief
57 wall relief fist
58 fox creep feint lure hunt sabotage
59 shark dig siege push raid snipe
60 wolf wolves decoy
61 hammer relief fist
62 spider block decoy
63 hammer boom push siege hunt snipe
64 trader boom fork blackout raid sabotage
65 hawk wings blackout hook raid sabotage
66 viper rush fork lure probe hunt
67 wolf eyes hook fork hunt raid
68 owl dig siege blackout snipe sabotage
69 hawk wings feint pincer raid hunt
70 hawk boom hook fork raid snipe
71 wolf block relief
72 fox swarm decoy shell
73 hawk wings fork blackout raid hunt
74 wall creep lure siege sabotage snipe
75 fox flags feint hook sabotage hunt
76 spider block relief
77 viper swarm wolves
78 spider block fist
79 wall relief fist shell
80 shark boom pincer siege raid snipe
81 shark relief fist
82 shark flags push fork raid probe
83 shark dig siege pincer raid snipe
84 hammer fist wings
85 owl shell wolves decoy
86 wall relief block
87 shark dig pincer push raid snipe
88 wolf block decoy
89 hammer dig lure push snipe hunt
90 owl creep blackout siege sabotage snipe
91 fox decoy relief
92 wolf wolves block fist
93 wall dig blackout siege sabotage snipe
94 hammer relief fist
95 fox eyes fork feint hunt sabotage
96 wall relief shell fist
97 hawk boom fork blackout raid hunt
98 viper swarm decoy shell
99 fox boom fork blackout siege raid hunt sabotage
`;
const read = (text: string) => text.trim().split('\n').map((line): Brain => {
  const [,temper,...rest] = line.split(' '), {[temper as keyof typeof TEMPERS]:t} = TEMPERS, loose = HABITS.has(rest[rest.length-1]);
  return { ...t, temper:temper as keyof typeof TEMPERS, opening:loose ? 'flags' : rest[0] as Opening, ploys:loose ? [] : rest.slice(1) as Tactic[], habits:new Set(loose ? rest as Habit[] : []) };
});
const books = { kc:read(KC), ld:read(LD) };

export const brainOf = ({plan,factions}: Battle): Brain => books[factions[0]][Math.min(99,plan.index)];

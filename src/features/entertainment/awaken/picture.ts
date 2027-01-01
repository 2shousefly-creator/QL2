// How rich the picture is. A weak phone spends most of its time on filling in
// dots and on the soft edges of shadows, so that is where the levels differ.
// All three can be changed in the middle of a match: no shader depends on them.
export const LEVELS = [
  { name:'Cao', dots:2, shadow:0, soft:true, dapple:true, dust:1 },
  { name:'Vừa', dots:1.5, shadow:1024, soft:false, dapple:true, dust:1 },
  { name:'Nhẹ', dots:1.35, shadow:1024, soft:false, dapple:false, dust:.5 },
] as const;
export type Pick = 'auto' | 0 | 1 | 2;
const LEAST = LEVELS.length-1;

const KEY = 'ql2.awaken.picture.v1';
// What the device turned out to need is forgotten after a while. It may only
// have been busy or hot that day.
const KEEP = 4*864e5;
function load(): { pick: Pick; level: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { pick?: Pick; found?: number; at?: number } | null;
    const pick = raw?.pick === 0 || raw?.pick === 1 || raw?.pick === 2 ? raw.pick : 'auto';
    const found = Number.isInteger(raw?.found) ? Math.max(0,Math.min(LEAST,raw!.found!)) : 0;
    return { pick, level:pick !== 'auto' ? pick : Math.abs(Date.now()-(raw?.at ?? 0)) < KEEP ? found : Math.max(0,found-1) };
  } catch { return { pick:'auto', level:0 }; }
}
const store = () => {
  try { localStorage.setItem(KEY,JSON.stringify({ pick:picture.pick, found:picture.level, at:Date.now() })); } catch { /* It is found out again next time. */ }
};
export const picture = load();

// Seconds left alone after a start or a change, seconds looked at, and what
// counts as slow: fewer than some 46 pictures a second.
const SETTLE = 2500, WATCH = 3000, SLOW = 21.5;
// A lower level that gains less than this does not help: then it is not the
// graphics card that is busy, or the phone holds the rate down to save power.
// The next try has to wait, and five times as long after every one in vain.
const GAIN = .93;
let pause = 60_000;
let since = 0, spent = 0, count = 0, slow = 0, quiet = 0;
let before: { level: number; pace: number } | null = null;

const again = (now: number) => { since = now+SETTLE; spent = count = 0; };
const change = (level: number, now: number) => { picture.level = level; slow = 0; again(now); store(); };

export function choose(pick: Pick) {
  picture.pick = pick;
  // Left to the game, it starts from the best and finds out.
  picture.level = pick === 'auto' ? 0 : pick;
  before = null; quiet = slow = 0; pause = 60_000;
  again(performance.now());
  store();
}

// Called for every picture with the time since the last one. `busy` is while
// the smoke of a superweapon fills the screen, which has a remedy of its own.
export function tune(now: number, gap: number, busy: boolean) {
  if (picture.pick !== 'auto' || now < quiet) return;
  if (busy || gap > 250 || !since) { again(now); return; }
  if (now < since) return;
  spent += gap; count++;
  if (spent < WATCH) return;
  const pace = spent/count;
  spent = count = 0;
  if (pace <= SLOW) { before = null; slow = 0; return; }
  // One slow moment is no reason yet, unless a change is being tried out.
  if (!before && ++slow < 2) return;
  before ??= { level:picture.level, pace };
  if (picture.level < LEAST) { change(picture.level+1,now); return; }
  if (pace > before.pace*GAIN && before.level !== picture.level) { change(before.level,now); quiet = now+pause; pause *= 5; }
  before = null;
}

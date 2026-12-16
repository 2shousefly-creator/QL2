import { ENEMIES, HEROES, SIGILS } from './catalog';
import type { Battle, BattleConfig, BattleEvent, BattleSnapshot, CombatUnit, Effect, Enemy, Hero, Sigil, Telegraph } from './model';

// Simulation time is measured in seconds. The renderer never drives cooldowns
// or hit tests, and snapshots do not expose mutable simulation objects.
const STEP = 1 / 30;
const SCALE_PER_LEVEL = 0.04;
const MAX_EVENTS = 48;
const SHIELD_CAP = 0.5;
const ENERGY_PER_HIT = 12;
const MAX_BATTLE_SECONDS = 300;
const teamScale = (level: number) => 1 + SCALE_PER_LEVEL * (Math.min(30, Math.max(1, level)) - 1);
const skillScale = (rank: number) => 1 + 0.15 * (rank - 1);
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

type Buff = 'Choáng' | 'Độc' | 'Cháy' | 'Dẫn điện' | 'Nứt giáp' | 'Phá giáp' | 'Đánh dấu' |
  'Bị lộ' | 'Bảo hộ' | 'Gánh hộ' | 'Kháng khống chế' | 'Tăng tốc' | 'Dồn nhịp' | 'Hồi phục' |
  'Giảm sát thương' | 'Bị kéo' | 'Ẩn thân' | 'Giảm hồi máu' | 'Khiêu chiến';
type Add = 'Hoa độc' | 'Dây neo' | 'Trụ lửa' | 'Viện binh';
type Move = 'smash' | 'feint' | 'cleave' | 'call' | 'bloom' | 'poison' | 'tether' |
  'surge' | 'furnace' | 'heat' | 'sweep' | 'phase';
interface Windup {
  move: Move; started: number; duration: number; title: string; icon: string;
  targets: Unit[]; interruptible: boolean; source: Unit;
}
interface Dot { source: Unit; amount: number; next: number; }
type EventKind = BattleEvent['kind'];

class Unit {
  hp: number;
  maxHp: number;
  attack: number;
  armor: number;
  interval: number;
  shield = 0;
  energy = 0;
  pose: CombatUnit['pose'] = 'idle';
  poseEnd = 0;
  effects: Partial<Record<Buff, number>> = {};
  nextHit = 0;
  nextAuto = 0;
  hits = 0;
  combo = 0;
  lastTarget = '';
  firstHits = new Set<string>();
  lowShieldUsed = false;
  counterReady = 0;
  rescueUsed = false;
  rescueBy?: Unit;
  burn?: Dot;
  poison?: Dot;
  // Bếp Lửa and Dư Âm Dược Thảo must not overwrite each other's timers.
  regen: (Dot & { until:number })[] = [];
  pulledBy?: Unit;
  extraPierce = false;
  ultimateRank = 1;
  sigil?: Sigil['trigger'];
  add?: Add;
  hero?: Hero;
  enemy?: Enemy;

  constructor(readonly uid: string, readonly id: string, readonly side: CombatUnit['side'],
              readonly slot: number, stats: Hero | Enemy, scale: number) {
    this.hp = this.maxHp = Math.round(stats.hp * scale);
    this.attack = stats.attack * scale;
    this.armor = stats.armor;
    this.interval = Math.max(0.3, stats.interval);
  }
  get alive() { return this.hp > 0; }
  get ratio() { return this.hp / this.maxHp; }
  get boss() { return this.enemy?.boss; }
  has(buff: Buff, now: number) { return (this.effects[buff] ?? 0) > now; }
  buff(buff: Buff, until: number) { this.effects[buff] = Math.max(this.effects[buff] ?? 0, until); }
  show(pose: CombatUnit['pose'], until: number) {
    if (this.pose === 'cast' && this.poseEnd > until && (pose === 'attack' || pose === 'hurt')) return;
    this.pose = pose;
    this.poseEnd = until;
  }
  gain(energy: number) {
    if (this.hero && this.alive && !this.rescueUsed) this.energy = clamp(this.energy + energy, 100);
  }
}

const living = (u: Unit) => u.alive;
function weakest(units: Unit[]) {
  return units.filter(living).sort((a,b) => a.ratio - b.ratio || a.slot - b.slot)[0];
}
function rear(units: Unit[]) {
  return units.filter(living).sort((a,b) => b.slot - a.slot)[0];
}

class CampaignBattle implements Battle {
  private clock = 0;
  private remainder = 0;
  private seed: number;
  private wave = -1;
  private nextId = 1;
  private spawnId = 0;
  private party: Unit[] = [];
  private foes: Unit[] = [];
  private events: BattleEvent[] = [];
  private stats = { damage:0, healing:0, interrupts:0, downs:0 };
  private phase: BattleSnapshot['phase'] = 'fighting';
  private tip = '';
  private lastCast = '';
  private windup?: Windup;
  private nextMove = 0;
  private bossRound = 0;
  private secondPhase = false;
  private delayedBloom = false;
  private reinforcements = false;
  private skipHazard: boolean;
  private readonly rematch: boolean;

  constructor(private readonly config: BattleConfig) {
    this.seed = config.seed >>> 0;
    this.rematch = config.stage.kind === 'rematch';
    this.skipHazard = config.sideCleared;
    this.party = config.team.map((id, slot) => {
      const hero = HEROES[id];
      const u = new Unit('p' + slot, id, 'hero', slot, hero, teamScale(config.teamLevel));
      u.hero = hero;
      u.ultimateRank = Math.max(1, Math.min(3, config.ranks[id] || 1));
      u.sigil = SIGILS[config.equipped[id]]?.trigger;
      u.energy = 40;
      u.nextHit = 0.3 + slot * 0.16;
      u.nextAuto = 1.65 + slot * 0.32;
      if (u.sigil === 'battleStart') this.shield(u, u.maxHp * 0.2);
      return u;
    });
    this.startWave();
  }

  private roll() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  private emit(kind: EventKind, unit: Unit, text?: string, amount?: number, effect?: Effect) {
    this.events.push({ id:this.nextId++, kind, target:unit.uid, amount, text, effect });
    if (this.events.length > MAX_EVENTS) this.events.shift();
  }
  private spawn(id: string, add?: Add): Unit {
    const monster = ENEMIES[id];
    const slot = [0,1,2,3,4].find(i => !this.foes.some(e => e.slot === i && e.alive)) ?? this.foes.length;
    this.foes = this.foes.filter(e => e.slot !== slot);
    const u = new Unit('e' + this.spawnId++, id, 'enemy', slot, monster, teamScale(this.config.stage.level));
    u.enemy = monster;
    u.add = add;
    u.nextHit = this.clock + 1.25 + this.roll() * 1.1;
    if (u.boss && this.rematch) u.maxHp = u.hp = Math.round(u.maxHp * 1.1);
    if (add && add !== 'Viện binh') {
      u.nextHit = Infinity;
      u.maxHp = u.hp = Math.round(u.maxHp * (add === 'Trụ lửa' ? 1.1 : add === 'Hoa độc' ? 0.72 : 0.65));
    }
    this.foes.push(u);
    return u;
  }
  private startWave() {
    this.wave++;
    this.foes = [];
    this.windup = undefined;
    this.bossRound = 0;
    this.secondPhase = false;
    this.reinforcements = false;
    this.delayedBloom = false;
    this.nextMove = this.clock + 7 + (this.config.sideCleared && this.config.stage.region === 'harbor' ? 5 : 0);
    for (const id of this.config.stage.waves[this.wave]) this.spawn(id);
    for (const u of this.party.filter(living)) {
      if (u.sigil === 'waveStart') u.gain(15);
      if (this.wave > 0) {
        this.heal(u, 0.08 * u.maxHp);
        u.firstHits.clear();
      }
    }
    this.emit('wave', this.foes[0], 'Đợt ' + (this.wave + 1));
  }
  private settle() {
    if (!this.party.some(living)) {
      this.phase = 'lost';
      this.tip ||= 'Đặt tướng đỡ đòn ở hai vị trí đầu và mang theo một tướng hồi phục.';
    } else if (!this.foes.some(living) || this.foes.some(e => e.boss && !e.alive)) {
      if (this.wave + 1 < this.config.stage.waves.length) this.startWave();
      else {
        this.phase = 'won';
        this.tip = 'Toàn thắng!';
        for (const u of this.foes) u.hp = 0;
      }
    }
    if (this.phase !== 'fighting') this.windup = undefined;
  }

  private shield(u: Unit, amount: number) {
    if (!u.alive || amount <= 0) return;
    const before = u.shield;
    u.shield = clamp(u.shield + Math.round(amount), Math.floor(SHIELD_CAP * u.maxHp));
    if (u.shield > before) this.emit('shield', u, undefined, u.shield - before, 'guard');
  }
  private heal(u: Unit, raw: number, caster?: Unit) {
    if (!u.alive || raw <= 0) return;
    const amount = Math.round(raw * (u.has('Giảm hồi máu', this.clock) ? 0.5 : 1));
    const restored = Math.min(u.maxHp - u.hp, amount);
    u.hp += restored;
    if (restored > 0) {
      if (u.hero) this.stats.healing += restored;
      this.emit('heal', u, undefined, restored, 'heal');
    }
    if (u.sigil === 'receiveHeal' || caster?.id === 'h14') {
      this.shield(u, (amount - restored) * 0.5);
    }
  }
  private resist(u: Unit) {
    if (!u.has('Kháng khống chế', this.clock)) return false;
    if (this.party.some(v => v.id === 'h03' && v.alive)) this.shield(u, u.maxHp * 0.09);
    this.emit('status', u, 'Đứng vững!', undefined, 'resist');
    return true;
  }
  private stun(u: Unit, seconds: number) {
    if (u.alive && !u.boss && !this.resist(u)) u.buff('Choáng', this.clock + seconds);
  }
  private hit(source: Unit, u: Unit, raw: number, effect?: Effect, react = true): void {
    if (!u?.alive || raw <= 0) return;
    const t = this.clock;
    const armor = u.armor * (u.has('Phá giáp',t) ? 0 : u.has('Nứt giáp',t) ? 0.5 : 1);
    let damage = raw * (100 / (100 + armor));
    if (u.has('Bị lộ',t)) damage *= 1.55;
    if (u.has('Giảm sát thương',t)) damage *= 0.65;
    if (u.has('Bảo hộ',t)) damage *= 0.75;
    if (u.has('Đánh dấu',t)) damage *= source.sigil === 'enemyMark' ? 1.25 : 1.1;
    if (u.boss === 'ash' && this.foes.some(v => v.add === 'Trụ lửa' && v.alive) && !u.has('Bị lộ',t)) damage *= 0.25;
    if (u.hero && react) {
      const knight = this.party.find(v => v.alive && v !== u && v.has('Gánh hộ',t));
      if (knight) {
        this.hit(source, knight, damage * 0.35, 'share', false);
        knight.nextAuto = Math.max(t, knight.nextAuto - 0.7);
        damage *= 0.65;
      }
    }
    const before = u.hp + u.shield;
    const impact = Math.max(1, Math.round(damage));
    const shielded = Math.min(u.shield, impact);
    u.shield -= shielded;
    u.hp = Math.max(0, u.hp - (impact - shielded));
    u.show('hurt',t + 0.17);
    const dealt = before - u.hp - u.shield;
    if (u.enemy) this.stats.damage += dealt;
    this.emit('damage', u, undefined, dealt, effect);
    if (u.shield === 0 && shielded > 0) {
      if (u.hero && this.party.some(a => a.id === 'h01' && a.alive)) {
        for (const v of this.party) v.buff('Giảm sát thương', t + 1.8);
      }
      if (u.alive && source.alive && source.enemy && u.sigil === 'shieldBreak' && u.counterReady <= t) {
        u.counterReady = t + 3;
        this.hit(u, source, u.attack * 0.9, 'protect', false);
      }
    }
    if (u.hp === 0 && u.rescueBy) {
      const rescuer = u.rescueBy;
      u.rescueBy = undefined;
      u.hp = Math.round(u.maxHp * 0.4 * skillScale(rescuer.ultimateRank));
      this.stats.healing += u.hp;
      this.emit('heal',u,'Cứu nguy!',u.hp,'rescue');
      for (const v of this.party.filter(living)) {
        this.shield(v, v.maxHp * 0.12);
        if (rescuer.sigil === 'rescue') v.buff('Tăng tốc',t + 5);
      }
    }
    if (u.alive) {
      if (u.sigil === 'lowHealth' && !u.lowShieldUsed && u.ratio < 0.3) {
        u.lowShieldUsed = true;
        this.shield(u, u.maxHp * 0.25);
      }
      if (u.has('Bị kéo',t) && u.pulledBy && source !== u.pulledBy && source.hero) {
        delete u.effects['Bị kéo'];
        this.stun(u, 1.5);
      }
      return;
    }
    if (u.hero) this.stats.downs++;
    if (source.sigil === 'kill') source.gain(12);
    if (u.enemy?.elite && source.id === 'h06') source.nextAuto = t;
    if (source.id === 'h09' && u.enemy && !u.boss) source.extraPierce = true;
    if (u.enemy && u.has('Cháy',t) && u.burn) {
      const neighbor = this.foes.filter(living).sort((a,b) => Math.abs(a.slot - u.slot) - Math.abs(b.slot - u.slot))[0];
      if (neighbor) this.burn(neighbor,u.burn.source,3,0.36);
    }
    if (u.add === 'Trụ lửa') this.expose(6);
  }

  private burn(u: Unit, source: Unit, duration: number, coefficient: number) {
    if (!u.alive) return;
    const old = u.has('Cháy', this.clock) ? u.burn : undefined;
    u.burn = { source, amount: Math.max(source.attack * coefficient, old?.amount ?? 0), next: old?.next ?? this.clock + 1 };
    u.buff('Cháy', this.clock + duration + 0.01);
  }
  private poison(u: Unit, source: Unit, duration: number, coefficient: number) {
    if (!u.alive) return;
    const old = u.has('Độc', this.clock) ? u.poison : undefined;
    u.poison = { source, amount: Math.max(source.attack * coefficient, old?.amount ?? 0), next: old?.next ?? this.clock + 1 };
    u.buff('Độc', this.clock + duration + 0.01);
    this.emit('status', u, 'Nhiễm độc');
  }
  private regen(u: Unit, source: Unit, duration: number, amount: number) {
    const until = this.clock + duration + 0.01;
    u.regen = u.regen.filter(p => p.source !== source && p.until > this.clock);
    u.regen.push({ source, amount, next:this.clock + 1, until });
    u.buff('Hồi phục',until);
  }
  private periodic(u: Unit) {
    for (const p of u.regen) {
      if (p.until > this.clock && this.clock >= p.next - 1e-6) {
        this.heal(u,p.amount,p.source);
        p.next++;
      }
    }
    if (u.burn && u.has('Cháy',this.clock) && this.clock >= u.burn.next - 1e-6) {
      this.hit(u.burn.source,u,u.burn.amount,'burn');
      u.burn.next++;
    }
    if (u.poison && u.has('Độc',this.clock) && this.clock >= u.poison.next - 1e-6) {
      this.hit(u.poison.source,u,u.poison.amount);
      u.poison.next++;
    }
  }

  // Explicit priorities keep targeting stable through reorders and summons.
  private targets() {
    const alive = this.foes.filter(living);
    const visible = alive.filter(v => !v.has('Ẩn thân',this.clock) || v.has('Đánh dấu',this.clock));
    const score = (v: Unit) => {
      if (v.has('Bị lộ',this.clock)) return 0;
      if (v.has('Bị kéo',this.clock)) return 1;
      if (v.add) return 2;
      if (v.has('Đánh dấu',this.clock)) return 3;
      return 4;
    };
    return (visible.length ? visible : alive).sort((a,b) => score(a) - score(b) || a.slot - b.slot);
  }
  private basic(u: Unit) {
    const targets = this.targets();
    const v = targets[0];
    if (!v) return;
    u.hits++;
    u.combo = u.lastTarget === v.uid ? u.combo + 1 : 1;
    u.lastTarget = v.uid;
    u.show('attack',this.clock + 0.28);
    u.gain(ENERGY_PER_HIT * (u.has('Dồn nhịp',this.clock) ? 1.75 : 1));
    if (u.id === 'h05' && !u.firstHits.has(v.uid)) {
      u.firstHits.add(v.uid);
      v.buff('Nứt giáp',this.clock + 6);
    }
    const pierce = u.extraPierce;
    u.extraPierce = false;
    this.hit(u, v, u.attack * (u.id === 'h11' && u.combo % 4 === 0 ? 2.1 : 1));
    if (pierce && targets[1]) this.hit(u,targets[1],u.attack,'volley');
    if (u.sigil === 'attack' && u.hits % 4 === 0) {
      const next = v.alive ? v : this.targets()[0];
      if (next) this.hit(u,next,u.attack * 0.7);
    }
  }
  private row(targets: Unit[]) {
    const front = targets.filter(v => v.slot < 2);
    const back = targets.filter(v => v.slot >= 2);
    return back.length > front.length ? back : front;
  }
  private cracked(v: Unit) {
    return v.has('Nứt giáp', this.clock) || v.has('Phá giáp', this.clock);
  }

  // Auto skills do not spend ultimate energy or trigger on-cast sigils.
  private secondary(u: Unit) {
    if (!u.hero) return;
    const targets = this.targets();
    const v = targets[0];
    if (!v) return;
    const t = this.clock;
    const ally = weakest(this.party);
    const skill = u.hero.auto;
    const atk = u.attack;
    let refreshed = false;
    switch (u.id) {
      case 'h01': {
        const back = weakest(this.party.filter(a => a.slot >= 2)) || ally;
        this.shield(back,atk * 2.4);
        back.buff('Bảo hộ', t + 3);
        break;
      }
      case 'h02': {
        const first = targets.slice().sort((a,b) => a.slot - b.slot)[0];
        this.hit(u,first,atk * 1.45,'guard');
        this.stun(first,1.15);
        u.buff('Khiêu chiến', t + 2.5);
        break;
      }
      case 'h03': this.shield(ally,atk * 2.8); break;
      case 'h04':
        if (u.ratio > 0.65) return;
        this.shield(u,atk * 4.1);
        break;
      case 'h05': {
        const cracked = targets.find(a => this.cracked(a));
        if (!cracked) return;
        this.hit(u,cracked,atk * 2.4,'slash');
        break;
      }
      case 'h06': {
        const neighbor = targets.slice(1).sort((a,b) => Math.abs(v.slot - a.slot) - Math.abs(v.slot - b.slot))[0];
        this.hit(u,v,atk * 1.65,'slash');
        if (neighbor) this.hit(u,neighbor,atk * 1.3,'slash');
        refreshed = targets.some(a => a.enemy?.elite && !a.alive);
        break;
      }
      case 'h07': {
        const marked = targets.find(a => a.has('Đánh dấu',t));
        if (!marked) return;
        this.hit(u,marked,atk * 2.25,'snipe');
        break;
      }
      case 'h08':
        for (const a of targets.slice().sort((a,b) => a.slot - b.slot).slice(0,2)) this.hit(u,a,atk * 1.55,'slash');
        break;
      case 'h09': {
        const behind = rear(targets.filter(a => a !== v));
        this.hit(u,v,atk * 1.55,'volley');
        if (behind) this.hit(u,behind,atk * 1.25,'volley');
        break;
      }
      case 'h10': {
        const conductor = rear(targets);
        conductor.buff('Dẫn điện',t + 8);
        this.hit(u,conductor,atk * 1.5,'chain');
        break;
      }
      case 'h11': this.hit(u,weakest(targets),atk * 1.75,'snipe'); break;
      case 'h12':
        for (const a of this.row(targets)) this.burn(a,u,4,0.44);
        break;
      case 'h13':
        if (ally.ratio > 0.94) return;
        this.heal(ally,atk * 3.6,u);
        break;
      case 'h14':
        this.heal(ally,atk * 2.65,u);
        ally.gain(6);
        break;
      case 'h15': {
        const striker = this.party.filter(living).sort((a,b) => b.attack - a.attack)[0];
        striker.buff('Tăng tốc',t + 5);
        break;
      }
      case 'h16': {
        const bond = this.party.find(a => a.alive && a.rescueBy === u);
        if (!bond) return;
        this.heal(bond,atk * 3.9,u);
        break;
      }
    }
    u.nextAuto = refreshed ? t : t + (skill.cooldown ?? 7);
    u.show('cast',t + 0.36);
    this.emit('cast',u,skill.name,undefined,skill.effect);
  }

  private interrupt(u: Unit) {
    const w = this.windup;
    if (!w?.interruptible || !w.source.alive) return;
    this.windup = undefined;
    w.source.poseEnd = this.clock;
    this.nextMove = this.clock + 6.5;
    w.source.nextHit = Math.max(w.source.nextHit,this.clock + 0.8);
    this.stats.interrupts++;
    this.emit('interrupt',w.source,'Đã ngắt!',undefined,'interrupt');
    u.gain(25);
    if (u.sigil === 'interrupt') {
      for (const a of this.party.filter(living)) {
        const target = this.targets()[0];
        if (target) this.hit(a,target,a.attack * 0.6,'interrupt',false);
      }
    }
  }
  private perform(u: Unit) {
    const t = this.clock;
    const targets = this.targets();
    const v = targets[0];
    if (!u.hero || !v || !u.alive || u.energy < 100 || u.has('Choáng',t) || u.rescueUsed) return false;
    const scale = skillScale(u.ultimateRank);
    const power = u.attack * scale;
    const allies = this.party.filter(living);
    const skill = u.hero.ultimate;
    u.energy = 0;
    u.show('cast',t + 0.6);
    this.emit('cast',u,skill.name,undefined,skill.effect);
    switch (u.id) {
      case 'h01':
        for (const a of allies) this.shield(a,power * 6.25);
        break;
      case 'h02': {
        const target = this.windup?.interruptible ? this.windup.source : v;
        this.interrupt(u);
        this.hit(u,target,power * 3.5,'interrupt');
        this.stun(target,1.75);
        break;
      }
      case 'h03':
        for (const a of allies) {
          a.buff('Kháng khống chế',t + 5 * scale);
          delete a.effects['Choáng'];
        }
        break;
      case 'h04':
        u.buff('Gánh hộ',t + 7 * scale);
        u.buff('Giảm sát thương',t + 7 * scale);
        break;
      case 'h05':
        v.buff('Phá giáp',t + 7);
        this.hit(u,v,power * 3.65,'break');
        break;
      case 'h06': this.hit(u,v,power * (this.cracked(v) ? 7.7 : 4.65),'slash'); break;
      case 'h07': {
        const back = rear(this.foes);
        delete back.effects['Ẩn thân'];
        back.buff('Đánh dấu',t + 9);
        this.hit(u,back,power * 3.6,'mark');
        break;
      }
      case 'h08': {
        const pulled = rear(targets.filter(a => !a.boss && !a.enemy?.elite && !a.add));
        if (pulled) {
          const first = targets.slice().sort((a,b) => a.slot - b.slot)[0];
          const oldSlot = pulled.slot;
          pulled.slot = first.slot;
          first.slot = oldSlot;
          pulled.buff('Bị kéo',t + 3);
          pulled.pulledBy = u;
        }
        this.hit(u,pulled || v,power * 3.8,'pull');
        break;
      }
      case 'h09':
        for (const a of targets) this.hit(u,a,power * (a.add ? 4.2 : a.boss ? 3.6 : 2.8),'volley');
        break;
      case 'h10': {
        const order = targets.slice(1).sort((a,b) => Number(b.has('Dẫn điện',t)) - Number(a.has('Dẫn điện',t)));
        for (const [i,a] of [v,...order].slice(0,4).entries()) {
          const base = targets.length === 1 ? 4.1 : 3.1 - i * 0.4;
          this.hit(u,a,power * base * (a.has('Dẫn điện',t) ? 1.25 : 1),'chain');
        }
        break;
      }
      case 'h11': {
        const exposed = targets.find(a => a.has('Bị lộ',t) || a.has('Đánh dấu',t) || a.has('Phá giáp',t));
        this.hit(u,exposed ?? v,power * (exposed ? 6.8 : 4.65),'snipe');
        break;
      }
      case 'h12':
        for (const a of this.row(targets)) {
          this.burn(a,u,6,0.57 * scale);
          this.hit(u,a,power * 1.5,'burn');
        }
        break;
      case 'h13':
        for (const a of allies) {
          const poison = a.has('Độc',t);
          const heavy = poison || a.has('Choáng',t) || a.has('Giảm hồi máu',t);
          delete a.effects['Độc'];
          delete a.effects['Choáng'];
          delete a.effects['Giảm hồi máu'];
          a.poison = undefined;
          this.heal(a,power * 3.25,u);
          if (poison && u.sigil === 'cleanse') this.heal(a,a.maxHp * 0.06,u);
          if (heavy) this.regen(a,u,4,power * 0.42);
        }
        break;
      case 'h14':
        for (const a of allies) this.regen(a,u,5,power * 0.83);
        break;
      case 'h15':
        for (const a of allies) a.buff('Dồn nhịp',t + 7 * scale);
        break;
      case 'h16':
        u.rescueUsed = true;
        weakest(allies).rescueBy = u;
        break;
    }
    if (u.sigil === 'skill') {
      const recipient = weakest(allies);
      this.heal(recipient,recipient.maxHp * 0.08,u);
    }
    if (u.ultimateRank === 3) {
      const recipient = allies.filter(a => a !== u && !a.rescueUsed).sort((a,b) => a.energy - b.energy)[0];
      recipient?.gain(15);
    }
    if (this.lastCast && this.lastCast !== u.uid) {
      const drummer = allies.find(a => a.id === 'h15');
      if (drummer) drummer.nextAuto = Math.max(t,drummer.nextAuto - 1.5);
    }
    this.lastCast = u.uid;
    return true;
  }

  private enemyStrike(u: Unit) {
    const t = this.clock;
    const party = this.party.filter(living);
    if (!party.length || !u.enemy) return;
    const { behavior } = u.enemy;
    const back = behavior === 'back';
    const candidates = party.filter(a => (a.slot >= 2) === back);
    const row = candidates.length ? candidates : party;
    const target = party.find(a => a.has('Khiêu chiến', t)) ?? row[Math.floor(this.roll() * row.length)];
    u.show('attack',t + 0.35);
    u.hits++;
    const atk = u.attack * (u.boss && this.secondPhase ? 1.18 : 1);
    // A healer needs other living enemies. A lone healer cannot stall a wave.
    if (behavior === 'heal' && u.hits % 2 === 1) {
      const ally = weakest(this.foes.filter(a => a !== u));
      if (ally && ally.ratio < 0.92) {
        this.heal(ally,atk * 1.75,u);
        return;
      }
    }
    if (behavior === 'all') {
      for (const a of party) {
        if (!u.alive) break;
        this.hit(u,a,atk * 0.46);
      }
      return;
    }
    this.hit(u,target,atk);
    if (!u.alive) return;
    if (behavior === 'poison' && u.hits % 2 === 1) this.poison(target,u,4,0.21);
    if (behavior === 'back' && u.hits % 3 === 0 && !u.has('Đánh dấu',t)) u.buff('Ẩn thân', t + 1.65);
  }

  private expose(seconds: number) {
    const boss = this.foes.find(v => v.alive && v.boss);
    if (!boss) return;
    boss.buff('Bị lộ', this.clock + seconds);
    boss.nextHit = Math.max(boss.nextHit,this.clock + seconds);
    this.emit('status',boss,'Lộ điểm yếu!');
  }

  private warn(source: Unit, move: Move, title: string, icon: string,
               duration: number, targets: Unit[], interruptible = false) {
    this.windup = { move, source, title, icon, started:this.clock, duration, targets, interruptible };
    source.show('cast',this.clock + duration);
    this.emit('status',source,title);
  }

  private planMove(boss: Unit) {
    const party = this.party.filter(living);
    const t = this.clock;
    if (!this.secondPhase && boss.ratio <= 0.5) {
      this.secondPhase = true;
      this.warn(boss,'phase','Trùm nổi giận','★',1.5,[boss]);
      return;
    }
    const i = this.bossRound++;
    switch (boss.boss) {
      case 'gate': {
        if (this.secondPhase && !this.reinforcements && !this.config.sideCleared) {
          this.reinforcements = true;
          this.bossRound--;
          this.warn(boss,'call','Gọi viện binh','✦',3.5,[boss],true);
        } else if (this.rematch && (i % 5 === 0 || i % 5 === 3)) {
          this.warn(boss,'feint','Nhử đòn · giữ chiêu','◆',2.1,party);
        } else if ((this.rematch ? i % 5 === 2 : i % 2 === 1)) {
          this.warn(boss,'cleave','Quét búa','✹',2.3,party.slice(0,2));
        } else {
          this.warn(boss,'smash','Bổ búa · ngắt hoặc đỡ','⚡',3.25,party,true);
        }
        break;
      }
      case 'forest': {
        if (i % 2 === 1) {
          if (this.skipHazard) {
            this.skipHazard = false;
            this.emit('status',boss,'Dòng suối đã sạch!');
            this.nextMove = t + 3;
          } else {
            this.warn(boss,'poison','Sương độc','☘',3,party,true);
          }
          break;
        }
        const flowers = [this.spawn('forest-3','Hoa độc')];
        if (this.rematch && i % 2 === 0) {
          this.delayedBloom = true;
          this.spawn('forest-3','Hoa độc');
        }
        this.warn(boss,'bloom','Phá hoa trước khi nở','✹',5.25,flowers);
        break;
      }
      case 'harbor': {
        if (i % 2 === 1) {
          this.warn(boss,'surge','Sóng vỗ mạn','✦',2.6,party,true);
        } else {
          const chain = this.spawn('harbor-3','Dây neo');
          const back = party.filter(a => a.slot >= 2);
          const pool = back.length ? back : party;
          const target = pool[(i / 2) % pool.length];
          this.emit('status',chain,'Đánh đứt xích!');
          this.warn(boss,'tether','Phá dây hoặc giữ đội','⚓',6,[target]);
        }
        break;
      }
      case 'ash': {
        if (i % 3 === (this.rematch ? 1 : 0)) {
          const pillar = this.spawn('ash-3','Trụ lửa');
          this.warn(boss,'furnace','Phá trụ hoặc chờ hở','◆',7,[pillar]);
        } else if (i % 3 === (this.rematch ? 0 : 1)) {
          if (this.skipHazard) {
            this.skipHazard = false;
            this.nextMove = t + 3;
            this.emit('status',boss,'Lò phụ đã tắt!');
          } else {
            const row = this.rematch && i % 6 === 0 ? party.slice(-2) : party.slice(0,2);
            this.warn(boss,'heat','Tăng nhiệt · giảm hồi máu','♨',3.1,row,true);
          }
        } else {
          this.warn(boss,'sweep','Mưa tro','✹',2.65,party);
        }
        break;
      }
    }
  }

  private resolveMove(w: Windup) {
    const boss = w.source;
    const targets = w.targets.filter(living);
    const t = this.clock;
    const atk = boss.attack * (this.secondPhase ? 1.12 : 1);
    const groupHit = (factor: number) => {
      for (const a of targets) {
        if (!boss.alive) return;
        this.hit(boss,a,atk * factor);
      }
    };
    this.windup = undefined;
    this.nextMove = t + (this.secondPhase ? 5.8 : 7);
    // Never resolve a queued basic on top of the telegraphed impact.
    boss.nextHit = Math.max(boss.nextHit, t + 0.65);
    boss.poseEnd = t;
    boss.show('attack',t + 0.4);
    switch (w.move) {
      case 'phase':
        this.nextMove = t + 0.6;
        break;
      case 'feint':
        this.nextMove = t + 0.45;
        break;
      case 'call':
        this.spawn('gate-1','Viện binh');
        this.tip = 'Phá đài hiệu lệnh ở ải nhánh để chặn viện binh.';
        break;
      case 'smash':
        this.tip = 'Hãy ngắt cú bổ bằng Cấm Qua, hoặc dùng Đứng Sau Ta rồi phản công khi búa mắc.';
        groupHit(3.25);
        this.expose(4.5);
        break;
      case 'cleave':
        groupHit(1.75);
        break;
      case 'bloom': {
        const flower = targets[0];
        if (flower) {
          this.tip = 'Hoa độc đã nở. Giữ Mưa Tên để phá hoa hoặc dùng Giải Độc ngay sau khi hoa nở.';
          flower.hp = 0;
          for (const a of this.party.filter(living)) this.poison(a,boss,6,0.51);
          this.heal(boss,atk * 2.1,boss);
        }
        const second = this.foes.find(v => v.alive && v.add === 'Hoa độc');
        if (this.delayedBloom && second) {
          // Both flowers already appeared. Preserve the stagger even when the
          // first is destroyed early; do not expose the boss ahead of the last.
          this.warn(boss,'bloom','Bông thứ hai sắp nở','☘',3.5 + Math.max(0,w.started + w.duration - t),[second]);
        } else if (!flower) {
          this.expose(3);
        }
        this.delayedBloom = false;
        break;
      }
      case 'poison':
        this.tip = 'Hãy ngắt Sương Độc hoặc giữ Giải Độc đến khi cả đội trúng độc.';
        groupHit(0.8);
        for (const a of targets) this.poison(a,boss,5,0.35);
        break;
      case 'tether': {
        const chain = this.foes.find(v => v.alive && v.add === 'Dây neo');
        if (chain) {
          chain.hp = 0;
          const pulled = targets[0];
          if (pulled && !this.resist(pulled)) {
            this.tip = 'Người ở hàng sau bị kéo. Hãy phá dây sớm hoặc bấm Giữ Chặt! trước lúc neo giật.';
            this.stun(pulled,2);
            this.hit(boss,pulled,atk * 4.6,'pull');
          } else this.expose(4);
        } else this.expose(4);
        break;
      }
      case 'surge':
        groupHit(1.6);
        for (const a of targets) this.stun(a,0.9);
        break;
      case 'furnace': {
        const pillar = targets[0];
        if (pillar) {
          pillar.hp = 0;
          this.tip = 'Trụ lửa còn sống khi hết giờ. Phá trụ sớm hoặc dồn chiêu ngay sau đợt lửa.';
          for (const a of this.party.filter(living)) this.hit(boss,a,atk * 1.55);
          this.expose(4);
        }
        break;
      }
      case 'heat':
        for (const a of targets) a.buff('Giảm hồi máu',t + 7);
        this.tip = 'Giải hiệu ứng giảm hồi máu do Tăng Nhiệt hoặc đổi sang đội dùng khiên.';
        groupHit(2.3);
        break;
      case 'sweep':
        groupHit(2.2);
        break;
    }
  }

  private bossStep(boss: Unit) {
    const t = this.clock;
    const w = this.windup;
    if (!w) {
      if (t >= this.nextMove && !boss.has('Bị lộ',t)) this.planMove(boss);
      return;
    }
    const elapsed = t - w.started;
    if (w.move === 'tether' && this.rematch && elapsed >= 2.65 && elapsed < 2.65 + STEP) {
      const next = this.party.filter(a => a.alive && !w.targets.includes(a)).at(-1);
      if (next) {
        w.targets = [next];
        w.title = 'Neo đổi mục tiêu!';
        this.emit('status', next, w.title);
      }
    }
    const addBroken = (w.move === 'bloom' || w.move === 'furnace') && !w.targets.some(living);
    const chainBroken = w.move === 'tether' && !this.foes.some(v => v.add === 'Dây neo' && v.alive);
    if (elapsed >= w.duration || addBroken || chainBroken) this.resolveMove(w);
  }

  private shouldCast(u: Unit) {
    if (u.energy < 100 || u.rescueUsed) return false;
    const w = this.windup;
    const weakestHP = weakest(this.party)?.ratio ?? 1;
    switch (u.id) {
      case 'h02':
        return !!w?.interruptible || !this.foes.some(v => v.boss);
      case 'h03':
        return !!w && (w.move === 'surge' || w.move === 'tether') && w.duration - (this.clock - w.started) < 1.6;
      case 'h13':
        return weakestHP < 0.7 || this.party.some(a => a.has('Độc',this.clock) || a.has('Giảm hồi máu',this.clock));
      case 'h14': return weakestHP < 0.82;
      case 'h16': return weakestHP < 0.4;
      default: return true;
    }
  }

  private step(autoUltimate: boolean) {
    this.clock += STEP;
    if (this.clock >= MAX_BATTLE_SECONDS - 1e-8) {
      this.clock = MAX_BATTLE_SECONDS;
      this.windup = undefined;
      this.phase = 'lost';
      this.tip = 'Hết 5 phút. Hãy thêm tướng gây sát thương hoặc dồn chiêu vào lúc trùm lộ điểm yếu.';
      return;
    }
    const t = this.clock;
    for (const a of [...this.party,...this.foes]) {
      if (a.alive) this.periodic(a);
    }
    if (!this.party.some(living) || !this.foes.some(living)) {
      this.settle();
      return;
    }
    const boss = this.foes.find(a => a.boss);
    if (boss?.alive) this.bossStep(boss);
    if (!this.party.some(living) || (boss && !boss.alive)) {
      this.settle();
      return;
    }
    for (const hero of this.party) {
      if (!hero.alive || hero.has('Choáng',t)) continue;
      if (autoUltimate && this.shouldCast(hero)) this.perform(hero);
      if (hero.nextAuto <= t) this.secondary(hero);
      if (hero.nextHit <= t) {
        this.basic(hero);
        hero.nextHit = t + hero.interval / (hero.has('Tăng tốc',t) ? 1.25 : 1);
      }
    }
    if (!boss || boss.alive) {
      for (const foe of this.foes) {
        if (!foe.alive || foe.has('Choáng',t) || foe.has('Bị lộ',t) || this.windup?.source === foe) continue;
        if (foe.nextHit <= t) {
          this.enemyStrike(foe);
          foe.nextHit = t + foe.interval;
        }
      }
    }
    this.settle();
  }

  tick(dtSeconds: number, autoUltimate = false) {
    if (!(dtSeconds > 0) || !Number.isFinite(dtSeconds) || this.phase !== 'fighting') return;
    this.remainder += dtSeconds;
    while (this.remainder + 1e-9 >= STEP && this.phase === 'fighting') {
      this.remainder -= STEP;
      this.step(autoUltimate);
    }
  }
  cast(slot: number) {
    const u = this.party[slot];
    if (this.phase !== 'fighting' || !u || !this.perform(u)) return false;
    this.settle();
    return true;
  }
  private describe(u: Unit): CombatUnit {
    const statuses: string[] = [];
    if (u.alive) {
      if (u.add) statuses.push(u.add);
      if (this.windup?.source === u) statuses.push('Vận sức');
      if (u.boss && this.secondPhase) statuses.push('Phẫn nộ');
      if (u.boss === 'ash' && this.foes.some(v => v.alive && v.add === 'Trụ lửa')) statuses.push('Khiên lửa');
      if (u.rescueBy) statuses.push('Nối hồn');
      if (u.rescueUsed) statuses.push('Đã cứu');
      for (const status of Object.keys(u.effects) as Buff[]) {
        if (u.has(status,this.clock)) statuses.push(status);
      }
    }
    return {
      uid:u.uid, id:u.id, side:u.side, slot:u.slot,
      hp:u.hp, maxHp:u.maxHp, energy:u.energy, shield:u.shield, alive:u.alive,
      pose: !u.alive ? 'down' : this.windup?.source === u ? 'cast' : u.poseEnd > this.clock ? u.pose : 'idle',
      statuses,
    };
  }
  snapshot(): BattleSnapshot {
    const w = this.windup;
    const telegraph: Telegraph|null = w ? {
      title:w.title, icon:w.icon, interruptible:w.interruptible,
      targetSlots:w.targets.filter(living).map(a => a.slot), side:w.targets[0]?.side ?? 'hero',
      progress:clamp((this.clock - w.started) / w.duration,1),
    } : null;
    return {
      units:[...this.party,...this.foes].map(a => this.describe(a)),
      wave:this.wave + 1, waveCount:this.config.stage.waves.length,
      elapsed:this.clock, phase:this.phase, telegraph, tip:this.tip,
      events:this.events.map(e => ({...e})), stats:{...this.stats},
    };
  }
}

export function createBattle(config: BattleConfig): Battle {
  return new CampaignBattle(config);
}


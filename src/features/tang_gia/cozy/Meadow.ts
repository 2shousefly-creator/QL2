import * as T from 'three';
import { Kit, group, petRig, heroRig, release } from './figures';
import {
  beside,
  distance,
  hammock,
  near,
  pass,
  pavilion,
  pond,
  porch,
  route,
  seat,
  spot,
  wander,
  type Point,
} from './trails';
import {
  bond,
  breeds,
  memories,
  outdoor,
  type CompanionPort,
  type Memory,
  type Pet,
  type Tool,
} from './companions';
import { soundManager } from '../../../game/audio';

const rand = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const v = (p: Point, y = 0) => new T.Vector3(p.x, y, p.z);
const lerpAngle = (a: number, b: number, k: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
type Rig = ReturnType<typeof petRig> | ReturnType<typeof heroRig>;
class Walker {
  path: Point[] = [];
  state = 'idle';
  rest = 0;
  speed = 0;
  lift = 0;
  nextPlan = 0;
  actionTime = 0;
  heading = 0;
  signature = '';
  constructor(
    public rig: Rig,
    p: Point,
    parent: T.Group,
  ) {
    this.rig.root.position.copy(v(p));
    parent.add(this.rig.root);
  }
  get at() {
    return this.rig.root.position;
  }
  go(target: Point, state = 'idle', rest = 3) {
    this.path = route(this.at, target);
    this.state = state;
    this.rest = rest;
    this.actionTime = 0;
  }
  look(p: Point) {
    if (distance(this.at, p) > 0.02) this.heading = Math.atan2(p.x - this.at.x, p.z - this.at.z);
  }
  step(dt: number, speed: number) {
    const p = this.path[0];
    this.speed = 0;
    if (!p) {
      this.rest -= dt;
      this.actionTime += dt;
      return;
    }
    this.look(p);
    const d = distance(p, this.at),
      u = d > 0 ? Math.min(1, (dt * speed) / d) : 1;
    this.at.x += (p.x - this.at.x) * u;
    this.at.z += (p.z - this.at.z) * u;
    this.speed = speed;
    if (u === 1) this.path.shift();
  }
  render(dt: number, t: number, pose: string, joy = false) {
    const root = this.rig.root;
    root.rotation.y = lerpAngle(root.rotation.y, this.heading, dt * 12);
    root.position.y += (this.lift - root.position.y) * Math.min(1, dt * 9);
    this.rig.pose(t, this.speed, pose, joy);
  }
}
type Activity = {
  tool: Tool;
  id: number;
  elapsed: number;
  phase: 'approach' | 'act' | 'fetch' | 'return';
  target: Point;
};
const petLabels: Record<string, string> = {
  nap: 'Đang ngủ',
  sniff: 'Đang đánh hơi',
  rest: 'Nằm nghỉ',
  watch: 'Đang ngắm cảnh',
  groom: 'Đang rửa mặt',
  roll: 'Lăn trên cỏ',
  feed: 'Đang nhấm nháp',
  drink: 'Đang uống nước',
  perch: 'Đang đậu',
  swim: 'Đang bơi',
  idle: 'Đang thư giãn',
  social: 'Chơi với bạn',
  rub: 'Chào nông dân',
  stroke: 'Được vuốt ve',
  greet: 'Chạy đến bên bạn',
  chase: 'Đuổi bướm',
  climb: 'Trên mái nhà',
  shelter: 'Trú mưa',
  follow: 'Đi theo chủ',
};
export class Meadow {
  readonly root = new T.Group();
  readonly kit = new Kit();
  owner: Walker;
  pets = new Map<number, Walker>();
  private command = 0;
  private session?: Activity;
  private clock = 0;
  private planAt = 0;
  private tickAt = 0;
  private manual = false;
  private seen = new Set<string>();
  private props = new Map<string, T.Group>();
  private heart: T.Group;
  private heartAt = -10;
  private wasRain = false;
  private lastMode = '';
  private greetingUntil = 0;
  private hello?: number;
  get playing() {
    return !!this.session;
  }
  constructor(port: CompanionPort) {
    const k = this.kit;
    this.owner = new Walker(heroRig(k, port.life.look, port.rank, false), spot(0, -1.35), this.root);
    const toy = (id: string) => {
      const g = group(this.root);
      g.visible = false;
      this.props.set(id, g);
      return g;
    };
    const ball = toy('ball');
    k.oval(ball, 0xe55132, 0, 0, 0, 0.129, 0.129, 0.129);
    k.shape(ball, 'ring', 0xffce4c, 0, 0, 0, 0.125, 0.125, 0.125);
    k.shape(toy('disc'), 'tube', 0xff963c, 0, 0, 0, 0.198, 0.048, 0.198);
    const yarn = toy('yarn');
    k.oval(yarn, 0xcb82f2, 0, 0, 0, 0.15, 0.15, 0.15);
    for (let i = 0; i < 5; i++) k.shape(yarn, 'ring', 0xe9b2fa, 0, 0, 0, 0.148, 0.148, 0.148).rotation.y = i * 0.5;
    const rope = toy('rope');
    k.shape(rope, 'tube', 0xb5783f, 0, 0, 0, 0.039, 0.72, 0.039).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) k.oval(rope, 0xefcc75, 0, 0, s * 0.31, 0.083, 0.066, 0.066);
    const wand = toy('wand');
    k.box(wand, 0x98612f, 0, 0, 0, 0.028, 0.028, 0.75);
    k.oval(wand, 0xec7597, 0, -0.062, 0.357, 0.048, 0.14, 0.081);
    const carrot = toy('carrot');
    k.shape(carrot, 'cone', 0xef781c, 0, 0, 0, 0.079, 0.259, 0.079).rotation.z = 1.66;
    k.oval(carrot, 0x66b43c, 0.147, 0.067, 0, 0.056, 0.112, 0.048);
    const tube = toy('tunnel');
    for (let i = 0; i < 6; i++)
      k.shape(tube, 'ring', i % 2 ? 0x80bea4 : 0xfcce65, 0, 0.225, i * 0.071 - 0.2, 0.26, 0.26, 0.36);
    k.oval(toy('leaf'), 0x7cc741, 0, 0, 0, 0.119, 0.011, 0.223);
    const dish = toy('feed');
    k.shape(dish, 'tube', 0xe46a44, 0, 0, 0, 0.16, 0.097, 0.16);
    k.oval(dish, 0xcf8e53, 0, 0.054, 0, 0.134, 0.059, 0.133);
    this.heart = group(this.root);
    for (const s of [-1, 1])
      k.oval(this.heart, 0xff526b, s * 0.041, 0, 0, 0.061, 0.104, 0.046).rotation.z = -s * 0.62;
  }
  dispose() {
    release(this.root);
    this.kit.dispose();
  }
  private remember(port: CompanionPort, id: number, key: Memory) {
    const hash = id + '-' + key;
    const p = port.life.pets.find((p) => p.id === id);
    if (!p || p.memories.includes(key) || this.seen.has(hash)) return;
    this.seen.add(hash);
    port.apply({ type: 'memory', id, key });
    port.status('♥ ' + p.name + ' · ' + memories[key]);
  }
  private refresh(port: CompanionPort, rain: boolean, season: string) {
    const { life, rank } = port,
      wet = rain && life.look.autoRain;
    const signature = JSON.stringify([life.look, rank, wet]);
    if (this.owner.signature !== signature) {
      const old = this.owner.rig.root;
      this.owner.rig = heroRig(this.kit, life.look, rank, wet);
      this.owner.rig.root.position.copy(old.position);
      this.owner.rig.root.rotation.copy(old.rotation);
      release(old);
      this.root.add(this.owner.rig.root);
      this.owner.signature = signature;
      this.owner.rig.root.userData.friend = -1;
    }
    const outside = outdoor(life);
    for (const [id, p] of this.pets) {
      if (!outside.some((p) => p.id === id)) {
        release(p.rig.root);
        this.pets.delete(id);
        if (this.session?.id === id) this.session = undefined;
      }
    }
    outside.forEach((p, i) => {
      const signature = [p.accessory, p.mode, season].join('/');
      const existing = this.pets.get(p.id);
      if (existing?.signature === signature) return;
      const pet = new Walker(
        petRig(this.kit, p.id, p.accessory, season),
        existing?.at ?? beside(porch, i),
        this.root,
      );
      if (existing) release(existing.rig.root);
      pet.rig.root.userData.friend = p.id;
      pet.signature = signature;
      this.pets.set(p.id, pet);
    });
  }
  hit(ray: T.Raycaster) {
    const hits = ray.intersectObjects(this.root.children, true);
    for (const hit of hits) {
      let o: T.Object3D | null = hit.object;
      while (o && o.userData.friend === undefined) o = o.parent;
      if (o) return { id: o.userData.friend as number, distance: hit.distance };
    }
    return null;
  }
  move(p: Point) {
    this.session = undefined;
    this.hello = undefined;
    if (distance(p, seat) < 0.97) this.owner.go(seat, 'read', 28);
    else if (distance(p, pavilion) < 1.4) this.owner.go(pavilion, 'tea', 24);
    else if (Math.abs(p.x - hammock.x) < 1.45 && Math.abs(p.z - hammock.z) < 0.78) {
      this.owner.go(spot(hammock.x, -9.45), 'nap', 35);
    } else if (distance(p, pond) < 1.08) {
      this.owner.go(spot(pond.x, -9.45), 'gaze', 18);
    } else this.owner.go(p, 'idle', 0);
  }
  private begin(port: CompanionPort) {
    const c = port.command;
    if (!c || c.nonce === this.command) return;
    this.command = c.nonce;
    this.hello = undefined;
    const h = this.owner;
    this.session = undefined;
    if (c.tool === 'call') {
      h.go(h.at, 'call', 1.75);
      let i = 0;
      for (const [id, a] of this.pets)
        if (c.id === -1 || c.id === id) {
          a.go(beside(c.point ?? h.at, i++), 'greet', 4);
          a.nextPlan = this.clock + 2;
          a.actionTime = -1;
        }
      return;
    }
    const pet = this.pets.get(c.id);
    if (!pet) return;
    const target = c.point ?? near(pet.at);
    if (c.tool === 'leaf') {
      h.go(beside(near(pond)), 'idle', 2);
      pet.go(near(pond), 'watch', 2);
    } else {
      pet.go(near(pet.at), 'watch', 4);
      if (c.tool === 'stroke') {
        this.heartAt = this.clock;
        pet.state = 'stroke';
      }
      h.go(beside(near(pet.at)), 'idle', 3);
    }
    this.session = { id: c.id, tool: c.tool, elapsed: 0, phase: 'approach', target };
  }
  private interact(port: CompanionPort, dt: number, t: number) {
    const h = this.owner,
      s = this.session!;
    const a = this.pets.get(s.id)!;
    const tool = s.tool,
      kind = breeds[s.id].kind;
    a.lift = 0;
    h.lift = 0;
    h.step(dt, 3.9);
    a.step(dt, kind === 'bird' ? 3.5 : kind === 'turtle' ? 1.28 : 3.6);
    if (s.phase === 'approach' && (h.path.length || a.path.length)) return;
    if (s.phase === 'approach') {
      s.phase = 'act';
      s.elapsed = 0;
      this.heartAt = this.clock;
      port.status('');
      this.remember(port, s.id, tool === 'stroke' || tool === 'feed' || tool === 'cuddle' ? tool : 'play');
      if (port.sound) soundManager.playPetGreeting(kind);
    }
    s.elapsed += dt;
    const u = s.elapsed;
    if ((tool !== 'perch' && tool !== 'cuddle') || u <= dt) h.look(a.at);
    if (!a.path.length) a.look(h.at);
    const object = this.props.get(tool),
      fetch = ['ball', 'disc', 'yarn', 'carrot'].includes(tool);
    h.state = fetch ? 'throw' : tool;
    a.state = tool === 'feed' ? 'feed' : tool === 'stroke' ? 'stroke' : 'watch';
    if (object) {
      object.visible = true;
      const yaw = h.heading;
      object.rotation.y = yaw;
      object.position.copy(h.at).addScaledVector(v(a.at).sub(v(h.at)), 0.58);
      object.position.y = tool === 'feed' ? 0.065 : 0.42;
      if (tool === 'wand') {
        object.position.x += Math.sin(t * 5) * 0.18;
        a.lift = Math.abs(Math.sin(t * 5)) * 0.22;
      }
      if (tool === 'rope') {
        h.heading += Math.sin(t * 6) * 0.12;
        a.heading += Math.cos(t * 6) * 0.17;
      }
      if (tool === 'leaf') {
        object.position.copy(v(pond, 0.106));
        object.position.z += Math.cos(t * 2) * 0.14;
        a.at.lerp(v(pond), dt * 2);
        a.lift = 0.06;
      }
      if (tool === 'tunnel') {
        object.position.copy(v(a.at));
        object.position.y = 0.02;
        object.position.copy(v(near(s.target), 0.02));
        const d = Math.sin(u * 3.7) * 0.52;
        a.at.x = object.position.x + Math.sin(yaw) * d;
        a.at.z = object.position.z + Math.cos(yaw) * d;
        a.lift = 0.05 * Math.abs(Math.cos(u * 3.7));
      }
      if (fetch) {
        if (u < 0.78) {
          const f = Math.min(1, u / 0.78);
          object.position.copy(v(h.at, 0.99)).lerp(v(s.target, 0.145), f);
          object.position.y += Math.sin(f * Math.PI) * 1.46;
          object.rotation.y = t * 8;
        } else {
          h.state = 'idle';
          if (s.phase === 'act') {
            s.phase = 'fetch';
            a.go(s.target, 'sniff', 1);
          }
          object.position.copy(v(s.target, 0.14));
          if (s.phase === 'fetch' && !a.path.length) {
            s.phase = 'return';
            a.go(beside(h.at), 'watch', 3);
          }
          if (s.phase === 'return') {
            object.position.copy(v(a.at, 0.39));
            object.position.x += Math.sin(a.heading) * 0.42;
            object.position.z += Math.cos(a.heading) * 0.42;
            if (!a.path.length) {
              this.heartAt = this.clock;
              this.session = undefined;
            }
          }
        }
      }
    }
    if (tool === 'cuddle' || tool === 'perch') {
      const pos = tool === 'perch' ? new T.Vector3(0.25, 1.1, 0.02) : new T.Vector3(0, 0.72, 0.345);
      pos.applyAxisAngle(new T.Vector3(0, 1, 0), h.rig.root.rotation.y).add(h.at);
      a.at.lerp(pos, Math.min(1, dt * 6));
      a.lift = pos.y;
      a.heading = h.rig.root.rotation.y;
      a.state = 'stroke';
      h.state = 'cuddle';
    }
    if ((!fetch && u > 4.25) || u > 26) {
      this.session = undefined;
      this.heartAt = this.clock;
      h.state = 'idle';
      h.rest = 2;
      a.go(beside(h.at), 'watch', 2);
    }
  }
  private person(port: CompanionPort, farmer: T.Group, rain: boolean, hour: number, dt: number, yaw: number) {
    const h = this.owner;
    this.manual = port.mode === 'walk';
    h.lift = 0;
    const { x, y } = port.stick;
    if (this.manual && Math.hypot(x, y) > 0.06) {
      h.path = [];
      if (h.state === 'nap' && !pass(h.at)) h.at.z = -9.45;
      h.state = 'idle';
      const speed = port.run ? 3.92 : 1.94;
      const dx = (x * Math.cos(yaw) + y * Math.sin(yaw)) * dt * speed,
        dz = (-x * Math.sin(yaw) + y * Math.cos(yaw)) * dt * speed;
      const ox = h.at.x,
        oz = h.at.z;
      if (pass(spot(ox + dx, oz))) h.at.x += dx;
      if (pass(spot(h.at.x, oz + dz))) h.at.z += dz;
      h.heading = Math.atan2(dx, dz);
      h.speed = distance(h.at, spot(ox, oz)) / dt;
      return;
    }
    if (this.manual && !h.path.length && h.rest <= 0) {
      if (h.state === 'nap') h.go(spot(hammock.x, -9.45), 'idle', 0);
      h.state = 'idle';
    }
    if (!this.manual && !h.path.length && h.rest <= 0 && this.clock >= this.planAt) {
      this.hello = undefined;
      this.planAt = this.clock + 2;
      const late = hour >= 21 || hour < 5,
        midday = hour >= 11 && hour < 14;
      if (rain) h.go(pavilion, 'tea', 14);
      else if (farmer.visible && Math.random() < 0.14) h.go(beside(farmer.position), 'wave', 4);
      else if ((late || midday) && h.state !== 'nap') h.go(spot(hammock.x, -9.45), 'nap', 17);
      else if (hour >= 17 && hour < 19 && h.state !== 'gaze') h.go(spot(0, -11.475), 'gaze', 12);
      else if (hour >= 5 && hour < 7 && h.state !== 'stretch') h.go(spot(0, -8.1), 'stretch', 9);
      else if (Math.random() < 0.45) h.go(seat, rand(['sit', 'tea', 'read']), 10);
      else if (this.pets.size && Math.random() < 0.4) {
        const id = rand([...this.pets.keys()]);
        const a = this.pets.get(id)!;
        this.hello = id;
        h.go(beside(a.at), 'wave', 4);
        if (!a.speed && !['nap', 'swim', 'perch', 'climb', 'greet', 'shelter'].includes(a.state)) {
          a.state = 'watch';
          a.rest = Math.max(4, h.path.length * 0.46 + 4);
        }
      } else h.go(rand([spot(-6, 6), spot(0.675, -6.75), spot(-8.1, 0), spot(-2, -9.45), spot(2, 9)]), 'gaze', 6);
    }
    h.step(dt, this.manual && port.run ? 3.9 : 1.66);
    if (!h.path.length) {
      if (h.state === 'nap') {
        h.heading = -Math.PI / 2;
        h.at.z += (hammock.z - h.at.z) * dt * 6;
      }
      if (h.state === 'tea' || h.state === 'read' || h.state === 'sit') h.heading = 0;
      if (h.state === 'gaze') h.heading = Math.PI;
      if (this.hello !== undefined) {
        const friend = this.pets.get(this.hello);
        if (friend) {
          h.look(friend.at);
          if (distance(h.at, friend.at) < 1.1 && !friend.speed) h.state = 'stroke';
        }
      } else if (h.state === 'wave' && farmer.visible) h.look(farmer.position);
    }
  }
  private friend(
    port: CompanionPort,
    p: Pet,
    i: number,
    farmer: T.Group,
    rain: boolean,
    hour: number,
    dt: number,
  ) {
    const a = this.pets.get(p.id)!,
      h = this.owner,
      { kind, pace } = breeds[p.id];
    const bird = kind === 'bird',
      cat = kind === 'cat',
      turtle = kind === 'turtle',
      dog = kind === 'dog';
    const close = distance(a.at, h.at),
      night = hour >= 21 || hour < 5,
      following = p.mode === 'follow';
    const time = this.clock,
      other = [...this.pets.values()].find((b) => b !== a);
    if (rain && !this.wasRain && !following && a.state !== 'greet') a.go(beside(porch, i), 'shelter', 10);
    if (time > a.nextPlan && a.state !== 'greet' && following && close > 2 + i * 0.31) {
      a.nextPlan = time + 0.68;
      a.go(beside(h.at, i), 'follow', 2);
    } else if (!a.path.length && a.rest <= 0 && time > a.nextPlan) {
      a.nextPlan = time + 1;
      const r = Math.random(),
        last = a.state;
      if (rain && !following) a.go(beside(porch, i), 'shelter', 10);
      else if (h.state === 'nap' && !h.path.length && close < 4) a.go(beside(h.at, i), 'nap', 7);
      else if (following)
        a.go(close > 2 ? beside(h.at, i) : wander(h.at, 1.4), rand(['sniff', 'watch', 'rest']), 3);
      else if (night && last !== 'nap') a.go(beside(porch, i), 'nap', 16);
      else if (((hour >= 11 && hour < 14) || p.id === 5) && r < 0.28) a.go(spot(-9.45, -9.45), 'rest', 8);
      else if (turtle && r < 0.54) a.go(near(pond), 'swim', 10);
      else if ((cat || bird) && r < 0.23 && last !== 'climb') a.go(porch, bird ? 'perch' : 'climb', 7);
      else if (r < 0.31 && other) a.go(beside(other.at), other.state === 'nap' ? 'nap' : 'social', 4);
      else if (r < 0.39 && farmer.visible) a.go(beside(farmer.position), 'rub', 3);
      else if (r < 0.47 && !turtle) a.go(spot(-2.025, -9.45), 'drink', 4);
      else if (r < 0.5 + bond(p) * 0.06 && bond(p) > 0) a.go(beside(h.at, i), 'watch', 5);
      else {
        const choices = dog
          ? ['roll', 'sniff', 'chase', 'rest']
          : cat
            ? ['groom', 'rest', 'chase', 'watch']
            : bird
              ? ['watch', 'groom']
              : turtle
                ? ['watch', 'rest']
                : ['sniff', 'feed', 'watch'];
        const state = rand(choices.filter((x) => x !== last));
        const dest =
          state === 'chase' ? rand([spot(-8, 3), spot(-4, -7), spot(-10, -1)]) : wander(a.at, 4.5 * pace);
        a.go(dest, state, 3 + Math.random() * 3);
      }
    }
    a.step(dt, (a.state === 'chase' || a.state === 'greet' || (following && close > 3) ? 3.65 : 1.24) * pace);
    a.lift = bird && a.speed ? 1.62 : 0;
    if (!a.path.length) {
      if (a.state === 'greet' && a.actionTime < 0) {
        this.remember(port, p.id, 'call');
        a.actionTime = 0;
        this.heartAt = this.clock;
        if (port.sound && i === 0) soundManager.playPetGreeting(kind);
      }
      if (a.state === 'greet' || a.state === 'watch' || a.state === 'follow') a.look(h.at);
      if (a.state === 'greet' && !turtle && bond(p) >= 2 && a.actionTime < 1.4) {
        a.lift = 0.14 * Math.abs(Math.sin(a.actionTime * 6.732));
        if (bond(p) >= 3) a.heading += Math.PI * 2 * Math.min(1, a.actionTime);
      }
      if (a.state === 'greet' && a.rest <= 0) a.state = 'watch';
      if (a.state === 'social' && other) a.look(other.at);
      if (a.state === 'rub' && farmer.visible) {
        a.look(farmer.position);
        if (distance(a.at, farmer.position) < 1.3) this.greetingUntil = time + 0.45;
      }
      if (a.state === 'swim') {
        a.at.x += (pond.x + 0.44 * Math.sin(time) - a.at.x) * dt * 3;
        a.at.z += (pond.z + 0.33 * Math.cos(time) - a.at.z) * dt * 3;
        a.lift = 0.038;
        a.heading = time + 1.57;
      }
      if (a.state === 'climb' || a.state === 'perch') {
        a.lift = 1.48 + Math.min(0.47, Math.sin(Math.min(1, a.actionTime * 2) * Math.PI) * 0.63);
        a.at.z += (-10.47 - a.at.z) * Math.min(1, dt * 6);
      }
      if (a.state === 'nap') {
        this.remember(port, p.id, 'nap');
        if (cat && h.state === 'nap' && close < 1.6) {
          a.at.lerp(h.at, dt * 4);
          a.lift = 0.816;
        }
      }
      if (rain && a.state === 'shelter') this.remember(port, p.id, 'rain');
    }
    if (following && h.speed > 0 && close < 3) this.remember(port, p.id, 'walk');
  }
  update(
    port: CompanionPort,
    farmer: T.Group,
    rain: boolean,
    season: string,
    hour: number,
    dt: number,
    yaw: number,
    reduced: boolean,
  ) {
    this.clock += dt;
    if (this.clock >= this.tickAt || (port.command?.nonce && port.command.nonce !== this.command)) {
      this.refresh(port, rain, season);
      this.tickAt = this.clock + 0.16;
    }
    if (this.lastMode !== port.mode) {
      if (port.mode === 'walk' && !this.session) {
        this.owner.go(this.owner.at, 'idle');
        this.hello = undefined;
      }
      this.lastMode = port.mode;
    }
    this.begin(port);
    this.props.forEach((g) => (g.visible = false));
    if (port.mode === 'walk' && Math.hypot(port.stick.x, port.stick.y) > 0.06) this.session = undefined;
    const t = reduced ? 0 : this.clock;
    if (this.session) this.interact(port, dt, t);
    else this.person(port, farmer, rain, hour, dt, yaw);
    const h = this.owner;
    h.render(dt, t, h.speed ? 'move' : h.state);
    let i = 0;
    for (const p of outdoor(port.life)) {
      const a = this.pets.get(p.id);
      if (!a) continue;
      const active = this.session?.id === p.id;
      if (!active) this.friend(port, p, i++, farmer, rain, hour, dt);
      const greeting = this.hello === p.id && !h.speed && distance(h.at, a.at) < 1.2;
      a.render(
        dt,
        t + p.id * 0.73,
        a.speed ? 'move' : a.state,
        active || greeting || a.state === 'greet' || (bond(p) === 4 && distance(a.at, h.at) < 1.4),
      );
      if (active || (a.state === 'greet' && a.actionTime < 0.6)) this.heart.position.copy(a.at);
    }
    const age = this.clock - this.heartAt;
    this.heart.visible = age < 1.6 && !reduced;
    if (this.heart.visible) {
      this.heart.position.y = 1 + age * 0.35;
      this.heart.rotation.y = yaw;
    }
    this.wasRain = rain;
  }
  get greeting() {
    return this.clock < this.greetingUntil;
  }
  label(id: number) {
    const a = this.pets.get(id);
    return !a ? 'Trong nhà' : a.speed ? 'Đang đi dạo' : (petLabels[a.state] ?? 'Đang chơi');
  }
  target(port: CompanionPort) {
    if (port.panel !== 'quick' && port.mode === 'walk') return this.owner.at;
    if (port.mode === 'pet' || port.panel === 'quick') {
      const a = this.pets.get(port.selected);
      if (a) {
        if (this.session?.id === port.selected && distance(this.owner.at, a.at) < 2.3)
          return a.at.clone().lerp(this.owner.at, 0.38);
        return a.at;
      }
    }
    return null;
  }
}

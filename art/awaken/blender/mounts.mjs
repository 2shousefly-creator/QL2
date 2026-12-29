// Reads the rings and muzzles off the finished models and writes them down for
// the simulation, which fires its rounds from them without loading a model.
//   node mounts.mjs <blender output folder> <src/.../awaken/mounts.ts>
import fs from 'node:fs';
import path from 'node:path';

const [source, target] = process.argv.slice(2).map(p => path.resolve(p));
// Their tubes point out to the sides, so whole salvos are aimed by the hull.
const hulls = new Set(['ac130']);
const n = v => String(+v.toFixed(3)).replace(/^(-?)0\./, '$1.');
const list = a => `[${a.map(n).join(',')}]`;
const same = a => a.every(v => Math.abs(v - a[0]) < .004);

function rigOf(file) {
  const data = fs.readFileSync(file), json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  const node = json.nodes.find(q => q.extras?.rig);
  return node && JSON.parse(node.extras.rig);
}

function mount(rig, arm) {
  const find = name => rig.find(b => b.name === name);
  const marks = [];
  for (let i = 0; ; i++) { const b = find(`m${arm}-${i}`); if (!b) break; marks.push(b); }
  if (!marks.length) return null;
  const seat = arm ? find('ring' + arm) : find('turret'), twin = arm && find(`ring${arm}R`);
  // One gun in each door: the crew on the side of the target fires.
  if (twin) return `{ side:[0,0], height:${n(marks[0].at[1])}, forward:${n(Math.abs(seat.at[0]) + marks[0].at[2] - seat.at[2])}, pivot:${n(seat.at[2])} }`;
  const on = seat && rig[seat.parent].name === 'turret' ? rig[seat.parent] : null;
  const [x, , z] = seat && !(hulls.has(rig.kind) && !arm) ? seat.at : [0, 0, 0], d = marks[0].d;
  // A gun that rests abeam swings round its ring like any other.
  const abeam = seat && d && Math.abs(d[0]) > .5 && !(hulls.has(rig.kind) && !arm);
  const spots = marks.map(m => abeam ? [m.at[2] - z, m.at[1], (m.at[0] - x) * Math.sign(d[0])] : [m.at[0] - x, m.at[1], m.at[2] - z]);
  const side = spots.map(s => s[0]), rise = spots.map(s => s[1] - spots[0][1]), reach = spots.map(s => s[2] - spots[0][2]);
  const across = x - (on ? on.at[0] : 0), pivot = z - (on ? on.at[2] : 0);
  return '{ ' + [`side:${list(side)}`, !same(rise) && `rise:${list(rise)}`, !same(reach) && `reach:${list(reach)}`,
    `height:${n(spots[0][1])}`, `forward:${n(spots[0][2])}`, Math.abs(pivot) > .004 && `pivot:${n(pivot)}`,
    Math.abs(across) > .004 && `across:${n(across)}`, on && 'on:true'].filter(Boolean).join(', ') + ' }';
}

const lines = [];
for (const file of fs.readdirSync(source).filter(f => /^(kc|ld)-.*\.glb$/.test(f)).sort()) {
  const rig = rigOf(path.join(source, file));
  if (!rig) continue;
  rig.kind = file.slice(3, -4);
  const all = [];
  for (let arm = 0; arm < 4; arm++) { const m = mount(rig, arm); if (m) all.push(m); else if (all.length || arm > 1) break; }
  if (all.length) lines.push(`  ${rig.kind}:[${all.join(', ')}],`);
}
const text = fs.readFileSync(target, 'utf8'), from = text.indexOf('  // Units.'), to = text.lastIndexOf('};');
fs.writeFileSync(target, text.slice(0, from) + '  // Units.\n' + lines.join('\n') + '\n' + text.slice(to));
console.log(lines.length, 'units');

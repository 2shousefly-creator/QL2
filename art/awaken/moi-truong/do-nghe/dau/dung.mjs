// node dung.mjs <ra.cjs> <thư mục bot phía 0> <thư mục bot phía 1>: dựng phòng đấu hai bot
import { build } from '/home/user/QL2/node_modules/esbuild/lib/main.js'; import fs from 'fs'; import path from 'path';
const [,, out, A, B] = process.argv, BASE = process.env.BASE ?? '/home/user/QL2/src/features/entertainment/awaken', HERE = path.dirname(new URL(import.meta.url).pathname);
const BRAIN = ['enemy','drill','warden','hands','intel','lookout','steward','bombard','economy','onslaught','tide','lay','wits','tactics','brains','duty','ploys','raiders','navy','sky','rotors'];
export function swap(t, f) {
  t = t.replace(/\bside === 1\b/g,'side === 0').replace(/\bside !== 1\b/g,'side !== 0')
    .replace(/!(\w+)\.side\b(?! ===)/g,'$1.side === 1').replace(/!side && cast/g,'side === 1 && cast').replace(/if \(u\.side \|\|/g,'if (u.side !== 1 ||')
    .replace(/\b(homes|hqs|moorings|energy|armies|factions|tech|scouts|score)(!?)\[([01])\]/g,(_,a,x,n) => `${a}${x}[${1-n}]`)
    .replace(/\[target,home\] = b\.field\.homes/g,'[home,target] = b.field.homes').replace(/\[foe,home\] = b\.field\.homes/g,'[home,foe] = b.field.homes').replace(/\[port,own\] = b\.field\.moorings/g,'[own,port] = b.field.moorings')
    .replace(/\b(seenBy|shownTo|explored)\(([\w.]+|\{[^}]*\}),([01])\)/g,(_,f,a,n) => `${f}(${a},${1-n})`).replace(/betrayed\[0\]/g,'betrayed[1]').replace(/b\.setup\.seed\b/g,'(b.setup.seed^77777)')
    .replace(/\b(reserved|cap|fighters|capacity|magazine)\(1\)/g,'$1(0)').replace(/\b(count|unitLimit|build)\(1,/g,'$1(0,')
    .replace(/facing\(([01])\)/g,(_,n) => `facing(${1-n})`).replace(/suggest\('power',p,1\)/g,"suggest('power',p,0)").replace(/\},1,zone\)/g,'},0,zone)')
    .replace(/owner === ([01])/g,(_,n) => `owner === ${1-n}`).replace(/owner !== 1/g,'owner !== 0').replace(/known&2/g,'known&1').replace(/contender === 1/g,'contender === 0')
    .replace(/\[\.\.\.list\[n%list\.length\]\]\.reverse\(\)/g,'[...list[n%list.length]]').replace(/intel\.threat\(l\[0\],32\)/g,'intel.threat(l[l.length-1],32)')
    .replace(/mouths\[([01])\]/g,(_,n) => `mouths[${1-n}]`).replace(/\[far,near\] = g\.mouths/g,'[near,far] = g.mouths');
  return t;
}
const brain = (id, dir, flip) => ({ name:'brain'+id, setup(b) {
  b.onLoad({ filter:/.*/, namespace:'brain'+id },a => { let t = fs.readFileSync(a.path,'utf8'); if (flip) t = swap(t,a.path); if (/enemy\.ts$/.test(a.path) && t.includes('private lurk')) {
    const off = (sig, k, v) => { if (!t.includes(sig)) throw new Error('không thấy '+sig); t = t.replace(sig,sig+` if ((process.env.TAT??'').includes('${k}')) return ${v};`); };
    off('private lurk(free: Actor[]) {','P','[]'); off('private bar(army: Actor[], home: Point, target: Point) {','C','undefined'); off('private halts(c: Column, from: Point) {','D','undefined'); off('private dread(road: number) {','T','0'); off('private breach(free: Actor[]) {','B','undefined'); off('private crown(plot: Plot) {','K','undefined');
    t = t.replace("const marks: [p: Point, worth: number][] = !wits.craft","const marks: [p: Point, worth: number][] = (process.env.TAT??'').includes('G') || !wits.craft"); }
  if (/warden\.ts$/.test(a.path)) t = t.replace('const top = wits.craft ?',"const top = !(process.env.TAT??'').includes('H') && wits.craft ?");
  if (/warden\.ts$/.test(a.path)) t = t.replace('const nook = wits.craft > 1',"const nook = !(process.env.TAT??'').includes('N') && wits.craft > 1"); if (process.env.XEM && flip) fs.writeFileSync(HERE+'/xem-'+path.basename(a.path),t); return { contents:t, loader:'ts', resolveDir:dir }; });
  b.onResolve({ filter:/^\.\//, namespace:'brain'+id },a => { const n = a.path.slice(2); return BRAIN.includes(n) && fs.existsSync(`${dir}/${n}.ts`) ? { path:`${dir}/${n}.ts`, namespace:'brain'+id } : { path:ext(`${BASE}/${n}`) }; });
  b.onResolve({ filter:new RegExp('^@brain'+id+'$') },() => ({ path:`${dir}/enemy.ts`, namespace:'brain'+id }));
} });
const ext = p => fs.existsSync(p+'.ts') ? p+'.ts' : p+'.tsx';
const must = (t, a, b) => { if (!t.includes(a)) throw new Error('không thấy: '+a); return t.replace(a,b); };
const patch = { name:'patch', setup(b) {
  b.onLoad({ filter:/awaken\/battle\.ts$/ },a => { let t = fs.readFileSync(a.path,'utf8');
    t = must(t,"import { Enemy } from './enemy';","import { Enemy } from '@brain1'; import { Enemy as Enemy0 } from '@brain0';").replace(/import \{([^}]*)\} from '\.\/(intel|economy|steward|lookout|onslaught|tide|warden|hands)'/g,(m) => m);
    t = must(t,'this.enemy = new Enemy(this);','this.enemy = new Enemy(this); (this as any).enemy0 = new Enemy0(((globalThis as any).__view ? (globalThis as any).__view(this) : this) as any);');
    t = must(t,'    this.enemy.beat();','    const __t0 = performance.now(); this.enemy.beat(); const __t1 = performance.now(); (this as any).enemy0.beat(); const __g: any = globalThis; __g.__brain = [(__g.__brain?.[0]??0)+performance.now()-__t1,(__g.__brain?.[1]??0)+__t1-__t0];');
    t = must(t,'if (a.side === 1 && inRange) score -= this.enemy.drill.bonus(b);','if (a.side < 2 && inRange) score -= (a.side ? this.enemy : (this as any).enemy0).drill.bonus(b);');
    t = must(t,'!focus && !a.side && !a.spec.air','!focus && false && !a.spec.air').replace('!!a.order.quarry && !a.side','!!a.order.quarry && false').replace('(!a.side || !airFirst)','!airFirst').replace('if (a.side && this.sabotage','if (this.sabotage');
    return { contents:t, loader:'ts' }; });
  b.onLoad({ filter:/awaken\/combat\.ts$/ },a => ({ contents:must(fs.readFileSync(a.path,'utf8'),'if (side && !unit.guardPost) b.enemy.hit(unit,source);','if (!unit.guardPost && side < 2) (side ? b.enemy : (b as any).enemy0)?.hit(unit,source);'), loader:'ts' }));
  b.onLoad({ filter:/awaken\/campaign\.ts$/ },a => ({ contents:must(fs.readFileSync(a.path,'utf8'),'return layout ? { ...plan, layout, biome:biome! } : plan;','return { ...(layout ? { ...plan, layout, biome:biome! } : plan), ...(globalThis as any).__plan };'), loader:'ts' }));
  // DAO=1: phía 0 ngồi phía đông thì đường suy ra từ cầu cũng phải đi ngược lại.
  b.onLoad({ filter:/awaken\/fields\.ts$/ },a => ({ contents:must(fs.readFileSync(a.path,'utf8'),'this.crossings.map(c => [this.fork(0,c),{x:c.x-6.5,z:c.z},{x:c.x+6.5,z:c.z},this.fork(1,c)]);',"(process.env.DAO === '1' ? [...this.crossings].reverse() : this.crossings).map(c => { const k = process.env.DAO === '1' ? -6.5 : 6.5; return [this.fork(0,c),{x:c.x-k,z:c.z},{x:c.x+k,z:c.z},this.fork(1,c)]; });"), loader:'ts' }));
  b.onResolve({ filter:/^@aw\// },a => ({ path:ext(BASE+'/'+a.path.slice(4)) }));
} };
// Những file ngoài bộ não mà dùng đồ của bộ não (intel, enemy...) thì lấy bộ não phía 1.
const route = { name:'route', setup(b) { b.onResolve({ filter:/^\.\// },a => { if (a.namespace !== 'file' || !a.importer.startsWith(BASE)) return; const n = a.path.slice(2); if (BRAIN.includes(n) && fs.existsSync(`${B}/${n}.ts`)) return { path:`${B}/${n}.ts`, namespace:'brain1' }; }); } };
await build({ entryPoints:[HERE+'/'+(process.env.VAO??'ra.ts')], bundle:true, platform:'node', format:'cjs', outfile:out, plugins:[brain(0,A,true),brain(1,B,false),patch,route], loader:{ '.webp':'empty', '.css':'empty' }, define:{ 'import.meta.env.BASE_URL':'"/"' }, logLevel:'warning' });

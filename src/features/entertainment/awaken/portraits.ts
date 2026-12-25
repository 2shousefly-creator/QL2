import * as T from 'three';
import { SPECS, type Faction, type Kind } from './arsenal';
import { model } from './models';
import { paintCanvas } from './mesh';
import { skinPortrait } from './skins';

// Render each service portrait once, including in the lobby where the match
// renderer does not exist. A small depth buffer keeps barrels and rotors sharp
// without reserving a second WebGL context on the phone.
const cache = new Map<string, {canvas: HTMLCanvasElement; style: {backgroundImage:string}}>();
const studio = new Map<string, HTMLImageElement>();
const size = 144;

const frame = (neutral: boolean, faction: Faction) => neutral ? ['#be9548','#463625','#ffce72'] :
  faction === 'kc' ? ['#c88263','#422733','#f78d80'] : ['#709bc0','#142c48','#76ceff'];

function portrait(kind: Kind, faction: Faction, neutral = false) {
  const key = (neutral ? 'guard' : faction) + kind, saved = cache.get(key);
  if (saved) return saved;
  const ctx = paintCanvas(size);
  const [light0,shade0,accent] = frame(neutral,faction);
  const grad = ctx.createLinearGradient(0,0,size,size);
  grad.addColorStop(0,light0);
  grad.addColorStop(.66,shade0);
  grad.addColorStop(1,'#101925');
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,size,size);
  ctx.fillStyle = '#ffffff10';
  for (let i = -size; i < size; i+=16) {
    ctx.beginPath();
    ctx.moveTo(i,0); ctx.lineTo(i+3,0); ctx.lineTo(i+size+3,size); ctx.lineTo(i+size,size);
    ctx.fill();
  }
  const {body,part,leg,tubes} = model(kind, faction, 1, neutral);
  const infantry = SPECS[kind].group === 0;
  const pieces = [body];
  if (tubes) pieces.push(tubes.geometry.clone().translate(-tubes.offset,0,0), tubes.geometry.translate(tubes.offset,0,0));
  if (leg) pieces.push(leg.clone().translate(-.57,1.33,0),leg.translate(.57,1.33,0));
  if (part && infantry) pieces.push(part.clone().translate(-.12,.55,0),part.translate(.12,.55,0));
  else if (part) pieces.push(part);
  const bounds = new T.Box3();
  for (const geo of pieces) {
    geo.rotateY(.91).rotateX(infantry ? .24 : .53);
    geo.computeBoundingBox();
    bounds.union(geo.boundingBox!);
  }
  const c = bounds.getCenter(new T.Vector3()), span = bounds.getSize(new T.Vector3());
  const scale = size * .92 / Math.max(span.x,span.y);
  const image = ctx.getImageData(0,0,size,size), depth = new Float32Array(size*size).fill(-Infinity);
  const light = new T.Vector3(-.44,.82,.45).normalize(), color = new T.Color();
  const p = new T.Vector3(), q = new T.Vector3(), r = new T.Vector3(), n = new T.Vector3();
  for (const geo of pieces) {
    geo.translate(-c.x,-c.y,-c.z).scale(scale,-scale,scale).translate(size*.5,size*.5,0);
    const pos = geo.getAttribute('position'), rgb = geo.getAttribute('color');
    for (let i=0; i<pos.count; i+=3) {
      p.fromBufferAttribute(pos,i); q.fromBufferAttribute(pos,i+1); r.fromBufferAttribute(pos,i+2);
      const area = (q.x-p.x)*(r.y-p.y) - (q.y-p.y)*(r.x-p.x);
      if (area >= -.01) continue;
      n.fromBufferAttribute(geo.getAttribute('normal'),i);
      n.y *= -1;
      color.fromBufferAttribute(rgb,i).multiplyScalar(.64 + Math.max(0,n.dot(light)) * 1.22).convertLinearToSRGB();
      const endX = Math.max(p.x,q.x,r.x), endY = Math.max(p.y,q.y,r.y);
      for (let y=Math.ceil(Math.min(p.y,q.y,r.y)); y<=endY; y++) {
        for (let x=Math.ceil(Math.min(p.x,q.x,r.x)); x<=endX; x++) {
          const u = ((x-p.x)*(r.y-p.y)-(y-p.y)*(r.x-p.x))/area;
          const v = ((y-p.y)*(q.x-p.x)-(x-p.x)*(q.y-p.y))/area;
          if (u<0 || v<0 || u+v>1) continue;
          const z = p.z + u*(q.z-p.z) + v*(r.z-p.z), index = x + size*y;
          if (z < depth[index]) continue;
          depth[index] = z;
          image.data[index*4] = color.r*255;
          image.data[index*4+1] = color.g*255;
          image.data[index*4+2] = color.b*255;
        }
      }
    }
    geo.dispose();
  }
  ctx.putImageData(image,0,0);
  ctx.fillStyle = accent;
  ctx.fillRect(0,size-5,size,5);
  const entry = { canvas:ctx.canvas, style:{backgroundImage:'url(' + ctx.canvas.toDataURL() + ')'} };
  cache.set(key,entry);
  return entry;
}

export function portraitStyle(kind: Kind, faction: Faction, neutral = false) {
  const side = SPECS[kind].faction ?? faction, card = skinPortrait(kind,side,neutral);
  if (!card) return portrait(kind,side,neutral).style;
  const [light,shade,accent] = frame(neutral,side);
  return { backgroundImage:`linear-gradient(0deg,${accent} 3.5%,transparent 3.5%),url(${card}),linear-gradient(135deg,${light},${shade} 66%,#101925)` };
}

export function drawPortrait(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, width: number) {
  const side = SPECS[kind].faction ?? 'kc', card = skinPortrait(kind,side,false);
  if (card) {
    let image = studio.get(card);
    if (!image) {
      image = new Image();
      image.src = card;
      studio.set(card,image);
    }
    if (image.complete && image.naturalWidth) {
      ctx.fillStyle = frame(false,side)[1];
      ctx.fillRect(x,y,width,width);
      ctx.drawImage(image,x,y,width,width);
      return;
    }
  }
  ctx.drawImage(portrait(kind,side).canvas,x,y,width,width);
}

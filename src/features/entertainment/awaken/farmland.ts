import * as T from 'three';
import { X, Z } from './arsenal';
import type { Soil } from './country';
import type { Field } from './fields';
import type { Nature } from './nature';
import { DEPTH, EXTENT } from './terrain';

// How the fields and dykes of the countryside are drawn. The rules of where
// they lie are in country.ts and fields.ts.

const over = (x: number, z: number) => [x/(EXTENT*2)+.5,.5-z/(DEPTH*2)] as const;

// Fields cover the ground in squares. Every corner knows where it lies along
// and across the plots, so they can follow a river or a valley without a
// single extra triangle.
export function farmland(field: Field, soil: Soil) {
  const S = 3, position: number[] = [], uv: number[] = [], lot: number[] = [], flow: number[] = [], index: number[] = [], known = new Map<number,number>();
  const owner = (x: number, z: number) => {
    const i = Math.floor(x+X), j = Math.floor(z+Z);
    return i < 0 || j < 0 || i >= 2*X || j >= 2*Z || soil.depth(x,z) <= -2 ? 255 : soil.tract[j*2*X+i];
  };
  const corner = (x: number, z: number, k: number) => {
    const key = ((z+Z+9)*1000+x+X+9)*256+k, old = known.get(key);
    if (old !== undefined) return old;
    const id = position.length/3, t = k < 255 ? soil.tracts[k >> 1] : null;
    position.push(x,.006,z);
    uv.push(...over(x,z));
    lot.push(t?.long ?? 1,t?.short ?? 1,t?.crop ?? 9,k);
    flow.push(...t ? soil.flow(k,x,z) : [0,0]);
    known.set(key,id);
    return id;
  };
  for (let z=-Z;z<Z;z+=S) for (let x=-X;x<X;x+=S) {
    const owners = new Set<number>();
    let dug = false;
    for (let a=.5;a<=S;a++) for (let b=.5;b<=S;b++) { owners.add(owner(x+a,z+b)); dug ||= soil.brook(x+a,z+b) < 3.4; }
    // A ditch that runs through nobody's field is drawn by itself, but not on
    // the bank of a river.
    if (!dug || field.wet && Math.min(field.bank(x,z),field.bank(x+S,z),field.bank(x,z+S),field.bank(x+S,z+S)) < .6) owners.delete(255);
    for (const k of owners) {
      const a = corner(x,z,k), b = corner(x+S,z,k), c = corner(x,z+S,k), d = corner(x+S,z+S,k);
      index.push(a,c,b,b,c,d);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('lot',new T.Float32BufferAttribute(lot,4));
  geo.setAttribute('flow',new T.Float32BufferAttribute(flow,2));
  geo.setIndex(index);
  return geo;
}

// How deep in a field each cell lies, how far from a ditch, and whose it is.
export function soilSheet({gap,ditch,tract}: Soil) {
  const data = new Uint8Array(gap.length*4);
  for (let i=0;i<gap.length;i++) {
    data[i*4] = Math.max(0,Math.min(255,128+gap[i]*16));
    data[i*4+1] = Math.min(255,ditch[i]*32);
    data[i*4+2] = tract[i];
    data[i*4+3] = 255;
  }
  const map = new T.DataTexture(data,2*X,2*Z,T.RGBAFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Dykes in pieces of some thirty-five metres, on the ground the rules know of.
export function* levee(field: Field): Generator<void, T.BufferGeometry[]> {
  const step = .8, list: T.BufferGeometry[] = [], high = (x: number, z: number) => field.height(x,z), up = new T.Vector3();
  for (const line of field.dykes) for (let from=0;from<line.length-1;from+=44) {
    const part = line.slice(from,from+45), xs = part.map(p => p.x);
    const x0 = Math.floor((Math.min(...xs)-10)/step), x1 = Math.ceil((Math.max(...xs)+10)/step), z0 = Math.round(part[0].z/step), z1 = Math.round(part[part.length-1].z/step);
    const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [], known = new Map<number,number>();
    const corner = (i: number, j: number) => {
      const key = (i+900)*2000+j+900, old = known.get(key);
      if (old !== undefined) return old;
      const x = i*step, z = j*step, id = position.length/3, h = high(x,z);
      position.push(x,h+.004+(h > 0 ? .05*Math.sin(x*1.9+z*.7)*Math.sin(z*1.3) : 0),z);
      up.set(high(x-.4,z)-high(x+.4,z),.8,high(x,z-.4)-high(x,z+.4)).normalize();
      normal.push(up.x,up.y,up.z);
      uv.push(...over(x,z));
      known.set(key,id);
      return id;
    };
    for (let j=z0;j<z1;j++) for (let i=x0;i<x1;i++) {
      if (![[0,0],[1,0],[0,1],[1,1]].some(([a,b]) => high((i+a)*step,(j+b)*step) > 0)) continue;
      const a = corner(i,j), b = corner(i+1,j), c = corner(i,j+1), d = corner(i+1,j+1);
      index.push(a,c,b,b,c,d);
    }
    if (!index.length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    list.push(geo);
    yield;
  }
  return list;
}

// Green rice, ripe rice and seedlings, photographed from above.
export const crops = ({crops: pictures}: Nature) => Object.fromEntries((pictures ?? []).map((picture,i) => {
  const map = new T.Texture(picture);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return ['rice'+i,{ value:map }];
}));

// Part of the ground shader in terrain.ts. `plot` holds the length and breadth
// of a plot, what grows there and whose it is, `along` the place in the field.
export const PADDY_HEAD = `
        varying vec4 plot;
        varying vec2 along;
        uniform sampler2D rice0,rice1,rice2,soilMap;
        float dice(vec2 q){ q=fract(q*vec2(.1031,.1030)); q+=dot(q,q.yx+33.33); return fract((q.x+q.y)*q.x); }`;
export const PADDY = `
        {
          vec2 spot=vec2(mapXZ.x/${(2*X).toFixed(1)}+.5,mapXZ.y/${(2*Z).toFixed(1)}+.5);
          vec4 soil=texture2D(soilMap,spot);
          float whose=texelFetch(soilMap,ivec2(spot*vec2(${(2*X).toFixed(1)},${(2*Z).toFixed(1)})),0).b*255.;
          if(abs(whose-plot.w)>.5&&(soil.r>.5||plot.w<254.5)) discard;
          float gap=(soil.r-.502)*15.94+(close.g-.5)*1.3+(tussock.r-.5)*.5, ditch=soil.g*7.97;
          float seed=mod(plot.w,16.)*3.7+1.;
          if(plot.w<254.5&&gap>-.5){
            // Rows that bend a little, each cut into plots of its own lengths.
            float rowf=along.y/plot.y+.3*sin(along.x*.05+seed)+.12*sin(along.x*.13+seed*2.);
            float r=floor(rowf), fr=rowf-r, hr=dice(vec2(r,seed)), L=plot.x*(.72+.6*hr);
            float uf=along.x/L+hr*9.7+(fr-.5)*(dice(vec2(seed,r))-.5)*.2;
            float k=floor(uf), fu=uf-k, luck=dice(vec2(r+k*7.,k+seed*11.)), pick=dice(vec2(k*3.+seed,r*5.+2.));
            float du=min(fu,1.-fu)*L, dv=min(fr,1.-fr)*plot.y, main=step(mod(r+step(.5,fr),4.),.5);
            float rim=min(min(du,dv-main*.3),gap)+(tussock.b-.5)*.22+(close.g-.5)*.18;
            vec2 q=along+luck*37.;
            // The wind runs over the rice in waves.
            vec2 breeze=p/23.-vec2(.9,.34)*skyClock*.16;
            float gust=(texture2D(noise,breeze).r-.5)+(texture2D(noise,breeze*2.7+.3).g-.5)*.5;
            vec3 inside, green=texture2D(rice0,q/8.).rgb, gold=texture2D(rice1,q/8.).rgb*vec3(.6,.6,.42), young=texture2D(rice2,q/8.).rgb;
            green=mix(vec3(dot(green,vec3(.3,.6,.1))),green,.86)*vec3(.58,.53,.36);
            float tone=.93+.16*luck;
            if(plot.z<.5) inside=mix(green,gold,pick<.1 ? .55 : .1*luck)*tone*(1.+.5*gust);
            else if(plot.z<1.5) inside=mix(gold,green,pick<.16 ? .6 : .14*luck)*tone*(1.+.46*gust);
            else if(plot.z<2.5){
              // Seedlings stand in water that mirrors the sky.
              float leaf=smoothstep(.0,.05,young.g-young.r), sky=texture2D(noise,p/38.+skyClock*.006).g, ripple=texture2D(noise,p/2.1+skyClock*.05).a-.5;
              vec3 pool=mix(vec3(.1,.1,.045),mix(vec3(.07,.105,.07),vec3(.19,.24,.2),smoothstep(.38,.74,sky)),.5+.3*ripple)*(.88+.24*luck);
              inside=mix(pool,vec3(.15,.27,.05)*(.7+.9*young.g),leaf*(pick<.3 ? .98 : .8));
              inside=mix(inside,green*tone,pick<.34 ? .7 : .34);
            } else if(plot.z<3.5||plot.z>5.5&&plot.z<6.5){
              // Maize, sweet potatoes and vegetables grow on ridges.
              float ridge=.5+.5*sin(along.y*(plot.z>5.?3.9:7.4)+(close.r-.5)*2.5);
              vec3 sod=texture2D(track,p/5.).rgb*vec3(.46,.4,.34);
              vec3 leafy=pick<.45 ? vec3(.1,.17,.035) : vec3(.15,.22,.06);
              leafy*=.75+.6*texture2D(noise,p/1.3).g;
              inside=pick>.86 ? sod*(.8+.35*ridge) : mix(sod*.8,leafy,smoothstep(.25,.6,ridge+(tussock.g-.5)*.9));
            } else if(plot.z<4.5){
              // Round hedges of tea run along the foot of the hill.
              float lane=along.y/1.5+1.7*sin(along.x*.045+seed)+.5*sin(along.x*.11+along.y*.05), bed=abs(fract(lane)-.5)*2., top=smoothstep(.28,.62,1.-bed+(tussock.g-.5)*.35);
              vec3 tea=vec3(.085,.155,.032)*(.72+.7*texture2D(noise,p/1.1).g)*(.8+.45*smoothstep(.0,.5,fract(lane)));
              inside=mix(mix(c,earth,.5)*.62,tea,top);
              rim=min(gap,abs(fract(along.x/34.+.3*sin(along.y*.06))-.5)*34.-.6);
            } else {
              float stub=.5+.5*sin(along.y*8.5+(close.r-.5)*2.);
              inside=mix(vec3(.3,.25,.12),c*.9,.28+.3*luck)*(.84+.24*stub)*tone;
            }
            // Narrow banks of grass between the plots, and every fourth one a
            // path that people walk on.
            vec3 balk=mix(c*vec3(.74,.84,.66),earth*.8,main*smoothstep(.9,.3,dv)*.6*step(.5,gap));
            float wall=smoothstep(.1,.32,rim);
            inside*=mix(.72,1.,smoothstep(.2,.7,rim));
            c=mix(mix(c,balk,smoothstep(-.4,.3,gap)),inside,wall);
          }
          // A ditch: dark water between two overgrown banks.
          float dw=ditch+(tussock.g-.5)*.55+(close.g-.5)*.7;
          c*=mix(vec3(1.),vec3(.6,.74,.5),smoothstep(2.5,1.3,dw)*.8);
          float glass=smoothstep(.45,.8,texture2D(noise,p/13.+skyClock*.008).g), lapping=texture2D(noise,p/1.9+skyClock*.06).a-.5;
          c=mix(c,mix(vec3(.036,.05,.028),vec3(.056,.082,.062),glass)*(1.+.35*lapping),smoothstep(1.2,.85,dw)*.94);
          c=mix(c,c*vec3(.55,.62,.5),smoothstep(.35,0.,abs(dw-1.12))*.5);
        }`;

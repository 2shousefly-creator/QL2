import * as T from 'three';
import { X, Z, SITE_RADIUS, covers, isShip, type Point } from './arsenal';
import { LOOKS, glsl, type Look, type Rgb } from './biomes';
import { MOUND_HEIGHT, SEA_H, SEA_W, type Biome, type Crossing, type Field, type Mound } from './fields';
import type { Ground } from './camouflage';
import { detailed } from './rig';
import type { Ruins } from './skins';
import { timber, truss } from './scenery';
import { PADDY, PADDY_HEAD, berms, crops, farmland, levee, soilSheet } from './farmland';
import { Litter } from './litter';
import { Wires } from './wires';
import { Kit, seed } from './mesh';
import { SMALL, SOLID, isStone, plant, survey, type Card, type Nature, type Patch } from './nature';
import { Foliage } from './foliage';
import { Rubble } from './rubble';
import { REGROWTH, type Blast, type Block, type Glade, type Landscape } from './landscape';
import { FRAIL, arrival } from './gale';
import { visible, type Actor, type Battle } from './battle';
import { FOG_W, FOG_H } from './recon';
import { FogFade } from './fog';
import { GLIMPSE, rims } from './glimpse';
import { WAKE_HEAD, type Stir } from './wake';
import { CLOUDS, DAYLIGHT, SHADED, drift } from './daylight';
import { BREEZE, boughs, overGuide } from './breeze';

// Keep the floor under the camera even at the map edges at minimum zoom.
export const EXTENT = X + 24, DEPTH = Z + 20;
const dark = 0x414342, slab = 0x8f8877, sun = 0xe4ac56;

// Shorelines and the walkable grid share the same curve. Bridge decks sit
// at ground level so every moving unit can use the same projection.
// Sample actual world positions on every surface. A translucent ground
// plane alone would leave the tops of trees and cliffs in plain view.
// Past the border the jungle keeps the fog of the nearest cell and sinks
// into darkness over a few units.
export const fogVertex = 'varying vec2 mapXZ;\n';
// Prints and craters lie on top of the fields, which are themselves pulled up
// a little from the ground.
export const OVER = { polygonOffset:true, polygonOffsetFactor:-2.5, polygonOffsetUnits:-3 };
export const fogFragment = `
  varying vec2 mapXZ;
  uniform sampler2D awareness;
  uniform float fogBlend;
  ${GLIMPSE}
  ${CLOUDS}
  uniform vec3 gloam;
  vec3 veil(vec3 rgb) {
    rgb *= mix(vec3(1.),gloam,overcast(mapXZ));
    vec2 inside = clamp(mapXZ,-vec2(${X-.5},${Z-.5}),vec2(${X-.5},${Z-.5}));
    float beyond = 1.-smoothstep(1.2,8.5,distance(mapXZ,inside));
    vec4 frames = texture2D(awareness,inside/vec2(${2*X}.0,${2*Z}.0)+.5);
    vec2 fog = mix(frames.rg,frames.ba,fogBlend);
    fog = max(fog,vec2(glimpsed(mapXZ)));
    vec3 gray = vec3(dot(rgb,vec3(.28,.58,.14)));
    vec3 remembered = mix(gray,rgb,.43)*vec3(.17,.22,.285);
    return beyond*fog.x*mix(remembered,rgb,fog.y);
  }
`;

function cover(material: T.Material, mask: T.DataTexture, fade: FogFade) {
  material.onBeforeCompile = shader => {
    shader.uniforms.awareness = { value:mask };
    shader.uniforms.fogBlend = fade.mix;
    Object.assign(shader.uniforms,rims,DAYLIGHT);
    shader.vertexShader = fogVertex + shader.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
      #ifdef USE_INSTANCING
        mapXZ=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xz;
      #else
        mapXZ=(modelMatrix*vec4(transformed,1.)).xz;
      #endif`);
    shader.fragmentShader = fogFragment + shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight=veil(outgoingLight);\n#include <opaque_fragment>');
  };
  return material;
}

function image(source: TexImageSource, repeat: boolean) {
  const map = new T.Texture(source as HTMLImageElement);
  map.colorSpace = T.SRGBColorSpace;
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

// Three independent layers of smooth noise that repeat without a seam. They
// break up the tiles, fray every boundary and move the river. The second one
// doubles as the lie of the land, and alpha holds its slope towards the sun.
function cloud() {
  const size = 256, data = new Uint8Array(size*size*4), rand = seed(51);
  for (let k=0;k<3;k++) {
    const sum = new Float32Array(size*size);
    for (let cells=4,power=1;cells<=64;cells*=2,power*=.56) {
      const grid = Float32Array.from({length:cells*cells},() => rand()-.5), step = cells/size;
      for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
        const u = x*step, v = y*step, i = Math.floor(u), j = Math.floor(v);
        const a = u-i, b = v-j, p = a*a*(3-2*a), q = b*b*(3-2*b);
        const n = (j+1)%cells*cells, m = j*cells, r = (i+1)%cells;
        sum[y*size+x] += power*((grid[m+i]*(1-p)+grid[m+r]*p)*(1-q)+(grid[n+i]*(1-p)+grid[n+r]*p)*q);
      }
    }
    for (let i=0;i<sum.length;i++) data[i*4+k] = Math.max(0,Math.min(255,127.5+sum[i]*190));
  }
  const height = (x: number, y: number) => data[((y+size)%size*size+(x+size)%size)*4+1];
  for (let y=0;y<size;y++) for (let x=0;x<size;x++)
    data[(y*size+x)*4+3] = Math.max(0,Math.min(255,127.5+(height(x+4,y+3)-height(x-4,y-3))*2.5));
  const map = new T.DataTexture(data,size,size,T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Tyre dust, damp and worn edges for the plain colours of the bridges.
function deckMaterial(base: T.Material, noise: T.Texture, mask: T.DataTexture, fade: FogFade) {
  const mat = cover(base.clone(),mask,fade), veil = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader,renderer) => {
    veil.call(mat,shader,renderer);
    shader.uniforms.noise = { value:noise };
    shader.vertexShader = 'varying vec2 wear;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwear=vec2(position.x+position.y*.43,position.z-position.y*.9);');
    shader.fragmentShader = 'uniform sampler2D noise;\nvarying vec2 wear;\n' + shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 stain=texture2D(noise,wear/6.3).rgb, grit=texture2D(noise,wear/1.4).rgb;
      diffuseColor.rgb*=.66+.5*stain.r+.42*(grit.g-.5)+.3*(texture2D(noise,wear*vec2(1.7,.23)).b-.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.115,.06),smoothstep(.5,.8,stain.g+(grit.r-.5)*.5)*.55);`);
  };
  return mat;
}

export type Shared = { awareness: T.IUniform; fogBlend: T.IUniform; noise: T.IUniform } & typeof rims & typeof DAYLIGHT;

// Grass, bare earth and leaf litter are photographed tiles. The survey says
// where each belongs, and noise frays the seams between them.
function floorMaterial(biome: Biome, nature: Nature, plan: HTMLCanvasElement, shared: Shared,
  {lush,lawn,dry,leaves,earth,thin,noon,shade,relief,lip,clump,rock}: Look['floor'], glow: Rgb) {
  const guide = image(plan,false);
  guide.colorSpace = T.NoColorSpace;
  // One of the largest canvases of all, and only needed until this moment.
  guide.onUpdate = () => { plan.width = 0; };
  const uniforms = {
      ...shared, guide:{value:guide}, field:{value:image(nature.field,true)},
      track:{value:image(nature.track,true)}, grove:{value:image(nature.grove,true)}, ...crops(nature),
  };
  // Everything up to the light. Also what men in camouflage take on, see
  // camouflage.ts.
  const turf = `vec2 p=vec2(mapXZ.x,-mapXZ.y);
        vec3 wide=texture2D(noise,p/61.).rgb, close=texture2D(noise,p/9.7+.3).rgb;
        // Bend the painted patches out of shape, but keep shadows in place.
        vec2 bend=(texture2D(noise,p/14.3).gb-.5)*vec2(${(4.6/(EXTENT*2)).toFixed(5)},${(4.6/(DEPTH*2)).toFixed(5)});
        // Half a step towards the sun, which stands low in the west.
        vec2 sunward=vec2(${(-.34/(EXTENT*2)).toFixed(6)},${(-.25/(DEPTH*2)).toFixed(6)});
        vec3 plan=vec3(texture2D(guide,sheet+bend).rg,0.);
        // Only broad waves shape an edge. Fine ones would pepper it with holes.
        float fray=(close.r-.5)*.6+(texture2D(noise,p/3.9).g-.5)*.2;
        // The same turf at two sizes and angles hides the repeat.
        vec3 lawn=texture2D(field,p/8.).rgb;
        vec3 other=texture2D(field,mat2(.8,.6,-.6,.8)*p/10.9+.41).rgb;
        lawn=mix(lawn,other,smoothstep(.36,.64,close.g+(wide.b-.5)*.4));
        // Gentle swells and hollows. Lush turf collects low down and pales
        // towards the top, and the sides facing the sun catch its light.
        vec4 swell=texture2D(noise,p/52.+.17), knoll=texture2D(noise,p/21.+.5);
        vec3 tussock=texture2D(noise,p/4.7+.6).rgb;
        float lit=clamp((swell.a-.5)*2.5+(knoll.a-.5)*2.6,-1.,1.);
        float rise=swell.g*.72+knoll.g*.28+(close.b-.5)*.16+(tussock.g-.5)*.07+fray*.08;
        lawn*=mix(mix(${glsl(lush)},${glsl(lawn[0])},smoothstep(.27,.49,rise)),${glsl(lawn[1])},smoothstep(.45,.72,rise));
        // Drier turf on open ground.
        lawn=mix(lawn,lawn*${glsl(dry)},smoothstep(.52,.76,wide.g+fray*.25)*.8);
        lawn*=1.+${clump.toFixed(3)}*(tussock.r-.5);
        vec3 leaves=texture2D(grove,p/7.3).rgb*${glsl(leaves)};
        vec3 earth=texture2D(track,p/8.).rgb;
        earth*=mix(${glsl(earth[0])},${glsl(earth[1])},smoothstep(.3,.7,close.g*.55+wide.b*.45));
        float wood=smoothstep(.3,.7,plan.g+fray*.5);
        float bare=smoothstep(.3,.74,plan.r+fray*.55);
        // Turf stands a little above the earth it borders. It throws a shadow
        // on the near side and shows a bright edge on the far one.
        float lee=smoothstep(.3,.74,texture2D(guide,sheet+bend+sunward).r+fray*.55);
        float brink=(max(0.,lee-bare)*.5-max(0.,bare-lee))*(1.-wood);
        vec3 c=mix(lawn,leaves,wood);
        // Grass thins out before the earth is quite bare.
        c=mix(c,c*${glsl(thin)},smoothstep(.12,.5,plan.r+fray*.5)*.55);
        c=mix(c,earth,bare*(1.-.35*wood));
        c*=1.+${relief.toFixed(3)}*lit*(1.-.6*wood)+${lip.toFixed(3)}*brink;`, bask = `
        // The shade of a tree has an edge, with spots of sun that find a way
        // through the leaves. What lies under a hill or a wood stays deep. All of
        // it moves with the wind in the leaves. Most of the ground has none.
        vec2 from=unswayed(mapXZ);
        float fine=.5*log2(max(dot(dFdx(p),dFdx(p)),dot(dFdy(p),dFdy(p)))+1e-9)+8.;
        float gloom=texture2D(guide,${overGuide('from.x','from.y')}).b;
        if(gloom>.16) {
          vec2 fleck=vec2(from.x,-from.y);
          float leafy=(textureLod(noise,fleck/2.3,fine-1.2).r-.5)*.34+(textureLod(noise,fleck/.83+.2,fine+.27).g-.5)*.2;
          gloom=mix(gloom,smoothstep(.34,.62,gloom+leafy*smoothstep(.1,.45,gloom)*(1.-smoothstep(.62,.95,gloom)))*.8,smoothstep(.16,.34,gloom));
        }
        c*=${glsl(glow.map((v,i) => v*noon[i]) as unknown as Rgb)}*mix(vec3(1.),${glsl(shade)},min(.96,gloom*${SHADED}));`;
  // Hills wear the same ground, broken open to the rock where it is steep. In the
  // countryside they are earth all through. A dyke is a low green one, and
  // fields lie on the ground as a sheet of their own.
  const rural = biome === 'que';
  const paint = (hill: boolean, kind?: 'DYKE' | 'PADDY') => new T.ShaderMaterial({
    defines: { ...hill && { HILL:'' }, ...kind && { [kind]:'' } },
    ...kind === 'PADDY' && { polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 },
    uniforms,
    vertexShader: fogVertex + `
      varying vec2 sheet;
      #ifdef HILL
        varying vec3 slant;
        varying float high;
      #endif
      #ifdef PADDY
        attribute vec4 lot;
        attribute vec2 flow;
        varying vec4 plot;
        varying vec2 along;
      #endif
      void main(){
        #ifdef PADDY
          plot=lot; along=flow;
        #endif
        #ifdef HILL
          slant=normal;
          high=position.y;
        #endif
        sheet=uv;
        mapXZ=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: fogFragment + BREEZE + `
      varying vec2 sheet;
      #ifdef PADDY
        ${PADDY_HEAD}
      #endif
      #ifdef HILL
        varying vec3 slant;
        varying float high;
        uniform sampler2D noise;
        // Ledges, upright cracks and broken faces of a rock wall.
        float crag(vec2 q){
          float crack=abs(texture2D(noise,q/vec2(4.6,17.)).g-.5)*2.;
          return texture2D(noise,q/vec2(23.,5.2)).r*1.5+smoothstep(0.,.2,crack)*.5+texture2D(noise,q/3.4).b*.7;
        }
        uniform sampler2D guide,field,track,grove;
      #else
        uniform sampler2D guide,field,track,grove,noise;
      #endif
      void main(){
        ${turf}
        #ifdef HILL
          vec3 n=normalize(slant);
          float sheer=smoothstep(.14,.34,1.-n.y+(close.g-.5)*.16+(tussock.r-.5)*.1)${rural ? '*.18' : ''};
          vec3 rock=mix(texture2D(track,vec2(mapXZ.x,high*1.7)/4.3).rgb,texture2D(track,vec2(mapXZ.y,high*1.7)/4.3+.37).rgb,smoothstep(.35,.65,abs(n.x)));
          rock=mix(rock,vec3(dot(rock,vec3(.3333))),.5)*${glsl(rock)};
          float turn=smoothstep(.4,.6,abs(n.x)), up=high*1.25;
          vec2 off=vec2(-.13,.16);
          float face=mix(crag(vec2(mapXZ.x,up)),crag(vec2(mapXZ.y+7.,up)),turn);
          float next=mix(crag(vec2(mapXZ.x,up)+off),crag(vec2(mapXZ.y+7.,up)+off),turn);
          rock*=(.3+.62*face)*(1.+clamp((face-next)*2.6,-.62,.9));
          rock*=.62+.38*smoothstep(0.,1.3,high);
          // Turf hangs over the brink in places and clings to ledges.
          float cling=smoothstep(.55,.75,wide.r*.5+close.b*.5+smoothstep(2.1,3.,high)*.22);
          c=mix(c,mix(rock,c*.8,cling*.75),sheer);
          // The crest catches the sun before it breaks off.
          c*=1.+.3*sheer*smoothstep(${(MOUND_HEIGHT*.72).toFixed(2)},${MOUND_HEIGHT.toFixed(2)},high);
          float facing=clamp(dot(n,vec3(-.585,.687,.432))/.687,0.,1.45);
          #ifdef DYKE
            // Grass on either side, and the sun on one of them.
            c*=mix(1.,(1.+.24*(texture2D(noise,mapXZ/vec2(1.7,3.1)).g-.5))*(.06+.94*facing),smoothstep(.02,.5,high));
          #else
            c*=.3+.7*facing;
          #endif
        #endif
        #ifdef PADDY
          ${PADDY}
        #endif
        ${bask}
        gl_FragColor=vec4(veil(c),1.);
        #include <colorspace_fragment>
      }`,
  });
  const below = `vec2 sheet=vec2(mapXZ.x/${(EXTENT*2).toFixed(1)}+.5,.5-mapXZ.y/${(DEPTH*2).toFixed(1)});\n${turf}\n${bask}`;
  return { flat:paint(false), hill:paint(true), dyke:() => paint(true,'DYKE'), paddy:() => paint(false,'PADDY'), ground:{ uniforms, paint:below } };
}

// The raised ground of one hill. Its sides are rougher to look at than the
// smooth shape that the troops walk on.
function* knoll(field: Field, m: Mound): Generator<void, T.BufferGeometry> {
  const height = field.relief({ x:m.x, z:m.z, radius:m.reach*1.5 });
  const step = .42, n = Math.ceil(m.reach*2/step), shape = (x: number, z: number) => {
    const h = height(x,z);
    if (h <= 0 || h >= MOUND_HEIGHT) return h;
    const steep = Math.min(1,Math.max(0,Math.hypot(height(x+.2,z)-height(x-.2,z),height(x,z+.2)-height(x,z-.2))*2.5-.6));
    const bump = Math.sin(x*2.3+z*1.1)*Math.sin(z*2.9-x*.7)+.6*Math.sin(x*4.7-z*3.1);
    return Math.max(0,h+steep*bump*.24);
  };
  const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [], up = new T.Vector3();
  const number = new Map<number,number>();
  const corner = (i: number, j: number) => {
    const key = i*(n+1)+j, old = number.get(key);
    if (old != null) return old;
    const x = m.x-m.reach+i*step, z = m.z-m.reach+j*step, id = position.length/3;
    position.push(x,shape(x,z)+.004,z);
    up.set(shape(x-.2,z)-shape(x+.2,z),.4,shape(x,z-.2)-shape(x,z+.2)).normalize();
    normal.push(up.x,up.y,up.z);
    uv.push(x/(EXTENT*2)+.5,.5-z/(DEPTH*2));
    number.set(key,id);
    return id;
  };
  const row = (i: number) => Array.from({ length:n+1 },(_,j) => height(m.x-m.reach+i*step,m.z-m.reach+j*step) > 0);
  for (let i=0,here=row(0);i<n;i++) {
    const next = row(i+1);
    for (let j=0;j<n;j++) {
      if (!here[j] && !next[j] && !here[j+1] && !next[j+1]) continue;
      const a = corner(i,j), b = corner(i+1,j), c = corner(i,j+1), d = corner(i+1,j+1);
      index.push(a,c,b,b,c,d);
    }
    here = next;
    if (i%4 === 3) yield;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  return geo;
}

function complete<V>(work: Generator<void, V>): V {
  for (;;) { const {done,value} = work.next(); if (done) return value; }
}

// Ruins take on the colour of the land: snow, sand or moss on whatever faces
// the sky, thicker the longer nobody has touched it.
const CAPS: Record<Biome, readonly [color: Rgb, amount: number]> = {
  jungle:[[.16,.21,.07],.62], que:[[.2,.22,.08],0], desert:[[.62,.44,.27],.6], snow:[[.82,.88,.95],.95], plains:[[.27,.27,.12],.42],
};
function weathered(map: T.Texture, biome: Biome, mask: T.DataTexture, fade: FogFade, light = 1) {
  const mat = cover(new T.MeshStandardMaterial({ map, color:new T.Color(light,light*.95,light*.9), metalness:.03, side:T.DoubleSide, shadowSide:T.BackSide }),mask,fade), veil = mat.onBeforeCompile, [cap,full] = CAPS[biome];
  // Nothing has had the time to settle on what has just been broken.
  const amount = light < .7 ? full*.2 : full;
  mat.onBeforeCompile = (shader,renderer) => {
    veil.call(mat,shader,renderer);
    shader.vertexShader = 'varying float skyward;\n' + shader.vertexShader.replace('#include <beginnormal_vertex>',
      '#include <beginnormal_vertex>\nskyward=objectNormal.y;');
    shader.fragmentShader = 'varying float skyward;\n' + shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float patches=sin(mapXZ.x*2.7+mapXZ.y*1.9)*sin(mapXZ.y*3.3-mapXZ.x*1.3)*.5+.5*sin(mapXZ.x*7.1)*sin(mapXZ.y*6.3);
        diffuseColor.rgb=mix(diffuseColor.rgb,${glsl(cap)}*(.75+.5*dot(diffuseColor.rgb,vec3(.3333))),smoothstep(.5,.95,skyward+patches*.22)*${amount.toFixed(2)});`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.5,diffuseColor.a);');
  };
  mat.customProgramCacheKey = () => 'awaken-ruin-'+biome+amount;
  return mat;
}

function water(shared: Shared, field: Field, look: Look['water'], stir: Stir) {
  const pos: number[] = [], uv: number[] = [], indices: number[] = [];
  for (const p of field.ponds) {
    const first = pos.length/3, rim = 40;
    pos.push(p.x,.031,p.z); uv.push(0,Math.min(p.wide,p.deep));
    for (let i=0;i<=rim;i++) for (const k of [.72,1.14]) {
      const a = i/rim*6.2832, x = p.x+Math.cos(a)*p.wide*k, z = p.z+Math.sin(a)*p.deep*k;
      pos.push(x,.031,z); uv.push(0,-field.bank(x,z));
    }
    for (let i=0;i<rim;i++) { const a = first+1+i*2; indices.push(first,a+2,a,a,a+2,a+1,a+1,a+2,a+3); }
  }
  const head = pos.length/3;
  if (field.crossings.length) for (let i = 0; i <= DEPTH * 4; i++) {
    const z = i / 2 - DEPTH, x = field.course(z), r = field.shore(z);
    pos.push(x-r, .031, z, x+r, .031, z);
    // Distance to either bank in world units.
    uv.push(-r, r, r, r);
    const j = head + i * 2;
    if (i) indices.push(j - 2, j, j - 1, j, j + 1, j - 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const mat = new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms: { ...shared, ...stir, clock:{ value:0 } },
    vertexShader: fogVertex + `
      varying vec2 river;
      void main(){
        river=uv;
        mapXZ=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: fogFragment + `
      varying vec2 river;
      uniform float clock;
      uniform sampler2D noise;
      ${WAKE_HEAD}
      float swell(vec2 p){
        return texture2D(noise,p/vec2(5.3,8.1)-vec2(.004,clock*.052)).r
          +texture2D(noise,p/vec2(6.7,7.9)+vec2(clock*.011,-clock*.047)).g*.7
          +texture2D(noise,p/vec2(2.9,3.3)-vec2(clock*.02,clock*.06)).b*.2;
      }
      void main(){
        vec2 p=mapXZ;
        float h=swell(p);
        vec2 slope=vec2(h-swell(p+vec2(.16,0.)),h-swell(p+vec2(0.,.16))), lean;
        vec3 wake=wakeAt(p,lean);
        slope+=lean*.85;
        h+=wake.y*.5;
        float bank=river.y-abs(river.x)+(texture2D(noise,p/3.7).g-.5)*.9;
        float deep=smoothstep(.1,3.2,bank);
        // Clear or silty shallows over a dark bed.
        vec3 c=mix(${glsl(look.shallow)},${glsl(look.bed)},deep);
        // The far canopy and a strip of sky mirror on gentle slopes.
        float sky=clamp(.3+slope.y*1.9+(texture2D(noise,p/23.).b-.5)*.9,0.,1.);
        c+=mix(${glsl(look.far)},${glsl(look.sky)},sky*sky)*(.3+.7*deep);
        float glint=slope.y*.62-slope.x*.5;
        c+=${glsl(look.glint)}*smoothstep(.115,.2,glint)*.34;
        // Clouds of silt drift with the current.
        c+=${glsl(look.silt)}*smoothstep(.42,.8,texture2D(noise,p/vec2(8.,14.)-vec2(0.,clock*.015)).g);
        float lap=bank-.14-.08*sin(clock*.9+p.y*.8+h*4.);
        float foam=smoothstep(.13,0.,abs(lap))*smoothstep(.4,.75,texture2D(noise,p/1.1+vec2(0.,clock*.05)).r);
        c=mix(c,${glsl(look.foam)},foam*${look.lap.toFixed(2)});
        vec2 churn=wakeFoam(p,wake,lean);
        c=mix(c,(${glsl(look.foam)}*.5+vec3(.4,.46,.48))*churn.y,churn.x*.92);
        gl_FragColor=vec4(veil(c),smoothstep(-.12,.55,bank)*min(1.,.66+.32*deep+churn.x*.3));
        #include <colorspace_fragment>
      }`,
  });
  const river = new T.Mesh(geo,mat);
  river.renderOrder = -3;
  return river;
}

// The sea fills every hollow of the shore map. Waves roll in, break in the
// shallows and leave the sand dark, and further out the wind draws caps.
export const SEA_LEVEL = .04;
function ocean(shared: Shared, field: Field, water: Look['water'], look: Look['sea'], stir: Stir) {
  const shore = new Uint16Array(field.sea!.length);
  field.sea!.forEach((d,i) => { shore[i] = T.DataUtils.toHalfFloat(d); });
  const map = new T.DataTexture(shore,SEA_W,SEA_H,T.RedFormat,T.HalfFloatType);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const mat = new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms: { ...shared, ...stir, shore:{ value:map }, clock:{ value:0 } },
    vertexShader: fogVertex + `
      void main(){
        mapXZ=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: fogFragment + `
      uniform float clock;
      uniform sampler2D noise, shore;
      ${WAKE_HEAD}
      // Each layer runs on its own heading, so no tile lines up with another.
      const mat2 port=mat2(.86,.51,-.51,.86), starboard=mat2(.77,-.64,.64,.77);
      float swell(vec2 p){
        return texture2D(noise,port*p/vec2(33.,17.)-vec2(clock*.006,clock*.016)).r
          +texture2D(noise,starboard*p/vec2(19.,9.7)+vec2(clock*.011,-clock*.021)).g*.72
          +texture2D(noise,p/vec2(8.3,4.1)-vec2(clock*.018,clock*.034)).b*.34;
      }
      // Three trains of small waves, bent by the noise and never in step.
      float ripple(vec2 p,vec2 warp){
        return sin(dot(p,vec2(.3,.95))*2.1+warp.x*8.5-clock*1.3)*.46+sin(dot(p,vec2(-.34,.94))*3.1+warp.y*10.-clock*1.75)*.32
          +sin(dot(p,vec2(.78,.62))*1.35+warp.y*6.+clock*.85)*.22;
      }
      void main(){
        vec2 p=mapXZ;
        float far=-texture2D(shore,p/vec2(${SEA_W}.,${SEA_H}.)+.5).r;
        if(far<-2.2) discard;
        float fray=texture2D(noise,p/5.7).g-.5;
        // The last wave runs up the sand and drains away.
        float wash=.34*sin(clock*.8+fray*5.+p.x*.05);
        float d=far+fray*1.1+wash*.8;
        float wet=smoothstep(-1.5,-.2,far+fray*1.1);
        if(d<0.){
          if(wet<.01) discard;
          gl_FragColor=vec4(veil(${glsl(look.sand)}*.2),wet*.42);
          #include <colorspace_fragment>
          return;
        }
        float h=swell(p);
        vec2 slope=vec2(h-swell(p+vec2(.22,0.)),h-swell(p+vec2(0.,.22))), lean;
        vec3 wake=wakeAt(p,lean);
        slope+=lean*.85;
        h+=wake.y*.5;
        float deep=smoothstep(.2,13.,d+(texture2D(noise,p/29.).r-.5)*7.);
        vec3 c=mix(${glsl(look.shallow)},${glsl(look.deep)},pow(deep,.6));
        c=mix(${glsl(look.sand)}*.62,c,smoothstep(0.,2.4,d));
        c*=.86+.42*h*.5+slope.y*1.5;
        float sky=clamp(.26+slope.y*2.4+(texture2D(noise,p/37.).b-.5)*.8,0.,1.);
        c+=${glsl(water.sky)}*sky*sky*(.3+.6*deep);
        c+=${glsl(water.glint)}*smoothstep(.13,.23,slope.y*.7-slope.x*.5)*.3;
        // A light breeze ruffles the water in slowly drifting patches.
        vec2 warp=texture2D(noise,p/23.+clock*.0016).rg;
        float breeze=.35+.65*smoothstep(.34,.62,texture2D(noise,port*p/47.-clock*.0035).b), open=smoothstep(.9,5.,d);
        float wave=ripple(p,warp), front=wave-ripple(p+vec2(.1,.24),warp);
        c*=1.+(front*.34+wave*.07)*breeze*open;
        c+=${glsl(water.sky)}*pow(max(0.,wave),3.)*(.35+.65*smoothstep(-.05,.3,front))*.85*breeze*open;
        // Breakers line up with the beach and fall apart over open water.
        float roll=sin(d*1.35+clock*1.05+fray*5.2+texture2D(noise,p/11.).r*4.);
        float crest=smoothstep(.72,1.,roll)*smoothstep(5.4,.9,d)*smoothstep(.36,.62,texture2D(noise,p/1.7+vec2(0.,clock*.04)).r);
        float edge=smoothstep(.55,.06,d)*(.55+.45*texture2D(noise,p/1.2).g);
        // White horses: flecks on the crests of the swell, where the wind is.
        vec2 q=starboard*p;
        float gust=smoothstep(.44,.66,texture2D(noise,port*p/71.+clock*.004).g);
        float fleck=texture2D(noise,q/vec2(5.9,1.7)+vec2(clock*.02,clock*.03)).b*.6+texture2D(noise,port*p/vec2(3.1,1.3)-clock*.02).r*.4;
        float cap=smoothstep(.6,.74,fleck)*smoothstep(1.12,1.36,h)*gust*deep*.3;
        float foam=clamp(edge+crest*.85+cap,0.,1.);
        c=mix(c,${glsl(water.foam)}*1.35+.1,foam*.86);
        vec2 churn=wakeFoam(p,wake,lean);
        c=mix(c,(${glsl(water.foam)}*.25+vec3(.74,.83,.88))*churn.y,churn.x*.94);
        gl_FragColor=vec4(veil(c),smoothstep(0.,.35,d)*mix(.6,.9,smoothstep(.3,6.,d))+foam*.1);
        #include <colorspace_fragment>
      }`,
  });
  const sea = new T.Mesh(new T.PlaneGeometry(EXTENT*2,DEPTH*2).rotateX(-Math.PI/2).translate(0,SEA_LEVEL-.01,0),mat);
  sea.renderOrder = -3;
  return sea;
}

// Coarse map of who stands where. Crowns fade over troops on the march so
// that a thick jungle never swallows the player's own army.
const CELL = 2, COLS = X*2/CELL, ROWS = Z*2/CELL;
class Clearing {
  private level = new Float32Array(COLS*ROWS);
  private goal = new Float32Array(COLS*ROWS);
  private pixels = new Uint8Array(COLS*ROWS);
  private then = 0;
  readonly map = new T.DataTexture(this.pixels,COLS,ROWS,T.RedFormat);
  constructor() {
    this.map.minFilter = this.map.magFilter = T.LinearFilter;
    this.map.unpackAlignment = 1;
    this.map.needsUpdate = true;
  }

  update(battle: Battle, time: number) {
    const {goal,level,pixels} = this;
    goal.fill(0);
    for (const a of battle.actors) {
      // A crown opening over a hidden enemy would give the ambush away.
      if (a.spec.air || !visible(a)) continue;
      const fixed = !!a.spec.size, reach = fixed ? a.spec.radius*a.spec.trim+.9 : 2.3, power = fixed ? 1 : .76;
      // The view looks north, so a crown hides what stands behind its root.
      const cx = (a.x+X)/CELL-.5, cy = (a.z+(fixed ? .4 : 1.1)+Z)/CELL-.5, r = reach/CELL;
      for (let y=Math.max(0,Math.ceil(cy-r-.4));y<=Math.min(ROWS-1,cy+r+.4);y++)
        for (let x=Math.max(0,Math.ceil(cx-r-.4));x<=Math.min(COLS-1,cx+r+.4);x++) {
          const near = Math.min(1,Math.max(0,(r+.4-Math.hypot(x-cx,y-cy))*1.7));
          goal[y*COLS+x] = Math.max(goal[y*COLS+x],near*power);
        }
    }
    const step = Math.min(1,Math.max(0,time-this.then)*5);
    this.then = time;
    let changed = false;
    for (let i=0;i<level.length;i++) {
      if (level[i] === goal[i]) continue;
      level[i] += (goal[i]-level[i])*step;
      if (Math.abs(level[i]-goal[i]) < .004) level[i] = goal[i];
      pixels[i] = level[i]*255;
      changed = true;
    }
    if (changed) this.map.needsUpdate = true;
  }
}

function bridge(m: Kit, {x:at,z,wide}: Crossing) {
  // Drawn around x = 0 and moved to its place on the river.
  m.offset = at;
  if (!wide) { timber(m,z); return; }
  truss(m,z,SITE_RADIUS);
  // Broad, level bridgehead with open approaches on both banks.
  const r = SITE_RADIUS;
  m.box(dark,0,.046,z,12,.16,r*2+.64);
  for (let j=-4;j<=4;j++) {
    m.box(j%2 ? 0x756d60 : 0x837a69,0,.119,z+j*2,11.88,.058,1.97);
    for (const s of [-1,1]) {
      m.box(sun,s*5.45,.155,z+j*2,.15,.02,1.17);
      m.box(slab,j*1.26,.29,z+s*(r+.07),1.2,.36,.38);
      m.box(j%2 ? dark : sun,j*1.26,.49,z+s*(r+.07),1.2,.06,.39);
    }
  }
}

// What a site is guarded from. It is as much a part of the land as the ruins are.
const SACKS = [0xa89770,0x9b8a64,0xb3a37c,0x8f8060];
// A plain yellow pennant.
const pennant = (m: Kit, x: number, y: number, z: number) => {
  m.tube(0x4d3b28,x,y+1.85,z,.065,3.7,7);
  for (let k=0;k<8;k++) m.box(k%2 ? 0xf2bb4c : 0xffc656,x+.13+k*.17,y+3.42-k*.01,z+Math.sin(k*.75)*.06,.19,.56-k*.055,.04,Math.sin(k*.75+.9)*.2);
};
function flagPost() {
  const m = new Kit();
  // A ring of sandbags with a gap to walk in by, higher at the back.
  for (let ring=0;ring<2;ring++) for (let k=0;k<20;k++) {
    const a = (k+ring*.5)*Math.PI/10, r = 1.72-ring*.06;
    if (a < 2.75 || a > 3.6) m.shell(SACKS[(k*3+ring)%4],Math.sin(a)*r,.17+ring*.24,Math.cos(a)*r,.64,.34,.36,a,0,8);
  }
  for (let k=0;k<7;k++) { const a = .5+k*Math.PI/10; m.shell(SACKS[k%4],Math.sin(a)*1.62,.64,Math.cos(a)*1.62,.62,.3,.34,a,0,8); }
  // A tarpaulin over half of it, ammunition, a radio, fuel and an aerial.
  for (const [x,z] of [[-1,-.95],[.95,-.95],[-1,.1],[.95,.1]]) m.tube(0x5b452e,x,.72,z,.045,1.44,6);
  m.box(0x56613c,0,1.44,-.72,2.2,.05,.72,0,-.32).box(0x667246,0,1.5,-.12,2.2,.05,.72,0,.18);
  m.box(0x6a5232,-.72,.26,-.5,.62,.44,.42,.1).box(0x7c6440,-.68,.6,-.52,.5,.24,.36,-.15);
  m.box(0x4c5638,.62,.28,-.55,.56,.5,.5,.2).box(0x2e352a,.62,.58,-.55,.34,.12,.3,.2);
  m.tube(0x3f4a32,.95,.34,.72,.2,.62,10).tube(0x6b3a22,.55,.3,.95,.19,.56,10);
  m.tube(0x8b8d88,-1.15,1.5,-.2,.028,3,5).box(0x8b8d88,-1.15,2.7,-.2,.5,.03,.03);
  pennant(m,1.28,0,.2);
  return m.geometry();
}
// Along both railings of a bridge, out of the way of the traffic.
function bridgePost() {
  const m = new Kit(), z = SITE_RADIUS-.52, y = .15;
  for (const s of [-1,1]) for (let row=0;row<3;row++) for (let k=0;k<9-row*2;k++)
    m.shell(SACKS[(k*3+row+s+1)%4],(k-4+row)*.62+(row%2)*.05,y+.17+row*.25,s*z,.66,.34,.4,Math.PI/2,0,8);
  for (const [x,s] of [[-3.3,1],[3.3,-1]]) m.box(0x6a5232,x,y+.22,s*z,.62,.44,.42,.1).box(0x7c6440,x+.05,y+.56,s*z,.5,.24,.36,-.15);
  m.tube(0x3f4a32,-3.25,y+.31,-z,.2,.62,10).tube(0x8b8d88,-3.9,y+1.5,z,.028,3,5).box(0x8b8d88,-3.9,y+2.7,z,.5,.03,.03);
  pennant(m,3.2,y,z);
  return m.geometry();
}
// What a superweapon leaves of either.
function lostPost() {
  const m = new Kit();
  for (let k=0;k<15;k++) { const a = k*2.4, r = .5+Math.sqrt(k)*.48; m.shell([0x4f4838,0x3f3a2e,0x5d5542][k%3],Math.sin(a)*r,.12,Math.cos(a)*r,.6,.26,.36,a*1.7,0,8); }
  for (let k=0;k<4;k++) m.rod(0x2c231a,k*.5-.9,.12,-.8+k*.35,k*.7-1.3,.16+k*.05,.5+k*.1,.05,5);
  pennant(m,.3,0,.2);
  return m.geometry();
}

// Undergrowth stays away until the wound of a superweapon has healed.
const HEALED = 150;
// Grass goes flat under any shell. Everything else in the undergrowth takes
// as much as a small tree or a small rock.
const soft = (card: Card) => /^(grass|flower|fern|reed)/.test(card.sprite);

export class Canyon {
  readonly fog = new FogFade();
  private mask = new T.DataTexture(this.fog.pixels,FOG_W,FOG_H,T.RGBAFormat);
  private noise = cloud();
  private clearing = new Clearing();
  private readonly flags: T.Mesh[];
  private readonly plants: Foliage;
  private readonly plots = new WeakSet<Actor>();
  // Plants and obstacles that have just come down, and those that have been
  // hit but still stand, for whoever draws the debris.
  readonly felled: Card[] = [];
  readonly toppled: Block[] = [];
  readonly struck: Block[] = [];
  // Fences, haystacks and the like that somebody has just seen break.
  get smashed() { return [this.litter.smashed,this.wires?.smashed ?? []]; }
  // Shadows that go once a plant is down, or return as it grows back.
  // With `ids` only those of them that have really come back.
  private readonly shades: { cards: Card[]; at: number; back?: boolean; crater?: Blast; ids?: number[] }[] = [];
  private readonly plan: ReturnType<typeof survey>;
  private painting: Generator<Patch, void> | null = null;
  // Work that would hold up the picture if all of it were done at once.
  private readonly chores: Generator<void, void>[] = [];
  // Where the ground is bare earth, in red.
  readonly guide: T.Texture;
  private readonly river: ReturnType<typeof water> | null;
  // What everything else needs that has to vanish in the fog.
  readonly shared: Shared;
  // The photographed earth of this country.
  readonly track: T.Texture;
  // The paint of the floor, for whoever wants to look like it.
  readonly ground: Ground;
  // Height of the surface that ships float on.
  readonly sea = SEA_LEVEL;
  // The surfaces of hills one can climb, for whatever is cast on them.
  readonly hills: readonly T.BufferGeometry[];
  private berms: { part: readonly Point[]; geo: T.BufferGeometry }[] = [];
  private readonly rubble: Rubble[] = [];
  readonly litter: Litter;
  private readonly wires: Wires | null = null;
  // The cards of every tree and rock, and how everything looks right now.
  private readonly owned = new Map<object, number[]>();
  private readonly shown: { standing: boolean; wear: number }[];
  private readonly wear = new Map<number, number>();
  private readonly land: Landscape;
  private craters = 0;
  // The shock waves it knows of, and the plants of every part of a wood that
  // one of them has laid flat.
  private readonly blown = new Set<number>();
  private readonly flat = new Map<Glade, number[]>();
  private seen = '';

  constructor(private scene: T.Scene, material: T.Material, nature: Nature, land: Battle['land'], ruins: Ruins, stir: Stir) {
    this.land = land;
    this.mask.minFilter = this.mask.magFilter = T.LinearFilter;
    const shared: Shared = this.shared = { awareness:{value:this.mask}, fogBlend:this.fog.mix, noise:{value:this.noise}, ...rims, ...DAYLIGHT };
    DAYLIGHT.skyNoise.value = drift(this.noise);
    const {field} = land, look = LOOKS[field.biome], cards = plant(land);
    DAYLIGHT.swayMap.value = boughs(nature,cards,EXTENT,DEPTH);
    const plan = this.plan = survey(nature,land,cards,EXTENT,DEPTH), floor = floorMaterial(field.biome,nature,plan.sheet,shared,look.floor,look.light.glow);
    DAYLIGHT.guideMap.value = this.guide = floor.flat.uniforms.guide.value;
    DAYLIGHT.gloam.value.set(...look.floor.shade);
    this.track = floor.flat.uniforms.track.value;
    this.ground = { ...floor.ground, sun:look.light.power*.687/Math.PI, biome:field.biome };
    const ground = new T.Mesh(new T.PlaneGeometry(EXTENT * 2, DEPTH * 2).rotateX(-Math.PI / 2),floor.flat);
    this.hills = field.mounds.map(m => complete(knoll(field,m)));
    // Their shadow has a material of its own. In the one that three.js shares out,
    // a painted ruin and a plain hill take turns, and which of the two kinds gets
    // prepared when would depend on who is drawn after whom.
    const cast = new T.MeshDepthMaterial();
    for (const geo of this.hills) {
      const hill = new T.Mesh(geo,floor.hill);
      hill.castShadow = true;
      hill.customDepthMaterial = cast;
      scene.add(hill);
    }
    if (field.soil) {
      const paddy = floor.paddy();
      paddy.uniforms.soilMap = { value:soilSheet(field.soil) };
      scene.add(new T.Mesh(farmland(field,field.soil),paddy));
    }
    if (field.dykes.length) {
      const paint = floor.dyke();
      this.berms = berms(field).map(part => {
        const bank = new T.Mesh(complete(levee(field,part)),paint);
        bank.castShadow = true;
        bank.customDepthMaterial = cast;
        scene.add(bank);
        return { part, geo:bank.geometry };
      });
    }
    for (const [kind,{geometry,map}] of ruins) {
      const paint = weathered(map,field.biome,this.mask,this.fog), dusty = weathered(map,field.biome,this.mask,this.fog,.6);
      // No two houses are quite the same size and colour.
      const coats = [paint,...[.84,1.14].map(light => weathered(map,field.biome,this.mask,this.fog,light))];
      for (const r of land.ruins) if (r.kind === kind) {
        const luck = Math.abs(Math.round(r.x*7+r.z*13)), mesh = new T.Mesh(geometry,coats[luck%coats.length]);
        if (kind !== 'hulk') mesh.scale.set((luck%2 ? -1 : 1)*(.92+luck%5*.04),.9+luck%7*.035,.94+luck%3*.05);
        if (field.biome === 'que' && kind === 'house') mesh.scale.multiplyScalar(.86+luck%6*.032);
        mesh.position.set(r.x,kind === 'hulk' ? SEA_LEVEL : .02,r.z);
        mesh.rotation.y = r.turn;
        mesh.castShadow = mesh.receiveShadow = true;
        detailed(mesh,geometry.userData.lists);
        scene.add(mesh);
        this.rubble.push(new Rubble(r,mesh,dusty));
      }
    }
    const kit = new Kit(32), finish = deckMaterial(material,this.noise,this.mask,this.fog);
    const posts = new Map<boolean, T.BufferGeometry>();
    this.flags = land.outposts.map(({x,z,bridge = false}) => {
      if (!posts.has(bridge)) posts.set(bridge,bridge ? bridgePost() : flagPost());
      const flag = new T.Mesh(posts.get(bridge)!,finish);
      flag.position.set(x,bridge ? 0 : field.height(x,z),z);
      flag.castShadow = flag.receiveShadow = true;
      scene.add(flag);
      return flag;
    });
    for (const crossing of field.crossings) bridge(kit,crossing);
    for (const tile of kit.tiles()) {
      const deck = new T.Mesh(tile,finish);
      deck.castShadow = deck.receiveShadow = true;
      scene.add(deck);
    }
    this.litter = new Litter(scene,finish,land);
    if (field.biome === 'plains' || field.biome === 'que') this.wires = new Wires(scene,finish,land);
    this.river = field.sea ? ocean(shared,field,look.water,look.sea,stir) : field.wet ? water(shared,field,look.water,stir) : null;
    this.plants = new Foliage(cards,nature,shared,this.clearing.map,(x,z) => field.height(x,z),look.light.glow);
    cards.forEach((card,i) => {
      if (!card.of) return;
      const list = this.owned.get(card.of);
      if (list) list.push(i); else this.owned.set(card.of,[i]);
    });
    this.shown = land.blocks.map(() => ({ standing:true, wear:0 }));
    scene.add(ground,this.plants.mesh);
    if (this.river) scene.add(this.river);
  }

  // `far` and `close` are the upper and lower edge of the picture.
  // Looks that things only take on later, see `rehearse` in scene.ts.
  spares() { return [...new Map(this.rubble.map(r => [r.dusty,r.mesh.geometry]))].map(([paint,geometry]) => new T.Mesh(geometry,paint)); }

  update(battle: Battle, time: number, far: number, close: number) {
    this.plants.show(far,close);
    if (this.river) this.river.material.uniforms.clock.value = time;
    const {uniforms} = this.plants.mesh.material;
    this.plants.breathe(time);
    uniforms.now.value = time;
    this.follow(battle,time);
    for (const heap of this.rubble) heap.update(time);
    this.litter.update(battle,time);
    this.wires?.update(battle,time);
    this.settle(battle,time);
    this.tread(battle,time);
    this.clearing.update(battle,time);
    if (!this.fog.update(battle.recon,time)) return;
    this.mask.needsUpdate = true;
  }

  // Only the few squares that changed go to the graphics card, never the whole
  // sheet, and no more of them in one frame than a phone can take.
  mend(renderer: T.WebGLRenderer, time: number) {
    const {plan,guide,shades,chores} = this, done: Patch[] = [], end = performance.now()+2;
    if (chores.length) {
      while (chores.length && performance.now() < end) if (chores[0].next().done) chores.shift();
      return;
    }
    let whole = false;
    while (performance.now() < end) {
      if (!this.painting) {
        const i = shades.findIndex(s => s.at <= time);
        if (i < 0) break;
        const {cards:all,back,crater,ids} = shades.splice(i,1)[0], cards = ids ? all.filter((_,k) => this.plants.stands(ids[k],time)) : all;
        if (!cards.length) continue;
        this.painting = plan.paint(crater ? plan.trim(cards,crater) : back ? plan.lay(cards) : plan.lift(cards));
      }
      const next = this.painting.next();
      if (next.done) { this.painting = null; continue; }
      done.push(next.value);
      if (next.value.last) { this.painting = null; whole = true; }
    }
    done.forEach(({left,bottom,width,height,data},i) => {
      const patch = new T.DataTexture(new Uint8Array(data.buffer),width,height);
      // The smaller copies of the sheet follow once a part is finished.
      guide.generateMipmaps = whole && i === done.length-1;
      renderer.copyTextureToTexture(patch,guide,null,new T.Vector2(left,bottom));
      patch.dispose();
    });
    guide.generateMipmaps = true;
  }

  // Undergrowth makes room for a building the moment the player learns of it.
  // Those that stood here from the start have had their ground cleared long ago.
  private settle(battle: Battle, time: number) {
    for (const a of battle.actors) {
      if (!a.spec.size || this.plots.has(a) || !visible(a)) continue;
      this.plots.add(a);
      const fresh = a.build > 0 && a.buildTime-a.build < 2;
      for (const {ruin,mesh} of this.rubble)
        if (!ruin.patches.length && Math.max(Math.abs(ruin.x-a.x),Math.abs(ruin.z-a.z)) < a.radius+1.5) mesh.visible = false;
      const cards = this.plants.raze(a.x,a.z,a.radius,fresh ? time : -9);
      if (!cards.length) continue;
      if (fresh) this.felled.push(...cards);
      this.shades.push({ cards, at:fresh ? time+.3 : time });
    }
  }

  // Wheels and tracks press the grass flat and break whatever bushes and crops
  // are in their way. It all stands up again after a while.
  private round = 0;
  private tread(battle: Battle, time: number) {
    const {plants} = this, part = this.round = (this.round+1)%5;
    for (const a of battle.actors) {
      if (a.id%5 !== part || !a.moving || a.spec.air || !(a.spec.group > 0) || isShip(a.kind) || a.hp <= 0 || !visible(a)) continue;
      const down: number[] = [], sin = Math.sin(a.yaw);
      for (const i of plants.near(a.x,a.z,a.box.bound+.3)) {
        const card = plants.cards[i], {of,kind} = card;
        if (kind >= SOLID || card.edge || card.wild || of && !('rank' in of) || isStone(card.sprite) || !covers(a,card,.15) || !plants.stands(i,time)) continue;
        if (kind === SMALL) {
          if (plants.press(i,time,time+REGROWTH+i%12) && !soft(card)) this.felled.push(card);
          continue;
        }
        plants.fell(i,time,sin < 0 ? -1 : 1,time+REGROWTH+i%12);
        down.push(i);
        this.felled.push(card);
      }
      this.unshade(down,time);
    }
  }
  // Undergrowth that is down for a while throws no shadow in that time.
  private unshade(ids: number[], time: number) {
    if (!ids.length) return;
    const cards = ids.map(i => this.plants.cards[i]);
    this.shades.push({ cards, at:time+.6 },{ cards, ids, at:time+REGROWTH+16, back:true });
  }

  // Brings the picture in line with what has been destroyed or has grown back
  // since the last frame. A match that is opened again starts out as it was.
  private follow(battle: Battle, time: number) {
    const {land,shown} = this, key = land.version+'.'+land.hits, first = !this.seen;
    if (key === this.seen) return;
    this.seen = key;
    let later = false;
    for (;this.craters < land.blasts.length;this.craters++) this.crater(land.blasts[this.craters],first);
    for (const g of land.gales) if (!this.blown.has(g.at)) {
      this.blown.add(g.at);
      this.plants.blow(g,g.radius,g.at);
      if (first) complete(this.storm(g)); else this.chores.unshift(this.storm(g));
    }
    for (const [glade,list] of this.flat) if (!land.glades.includes(glade)) {
      this.flat.delete(glade);
      this.regrow(list,time);
    }
    for (const b of land.blocks) {
      const was = shown[b.id];
      if (b.crushed && !b.standing && was.standing && !first && !battle.lit(b)) { later = true; continue; }
      if (first && b.lost && b.standing) for (const i of this.owned.get(b.tree!) ?? []) this.vanish([i],-9,0);
      if (b.standing !== was.standing) {
        if (b.standing) this.revive(b,first ? b.at : time);
        else this.drop(b,first ? null : time);
      } else if (b.wear > was.wear && b.standing) {
        const heap = b.ruin && this.rubble.find(r => r.ruin === b.ruin);
        // The upper floors go before the rest does.
        if (heap && b.wear >= .5) heap.crumble(.2+b.wear*.3,b.push,first ? null : time);
        if (!first) this.struck.push(b);
      }
      was.standing = b.standing;
      was.wear = b.wear;
    }
    // Looked at again in the next frame.
    if (later) this.seen = 'later';
  }

  private vanish(list: number[], time: number, lean: number, back?: number) {
    const {plants} = this, cards = list.map(i => plants.cards[i]);
    for (const i of list) plants.fell(i,time,lean,back);
    if (cards.length) this.shades.push({ cards, at:Math.max(0,time)+(Math.abs(lean) === 1 ? 1.1 : .3) });
  }

  private drop(b: Block, time: number | null) {
    const when = time ?? -9, nuked = this.land.blasts.some(c => c.at === b.at && Math.hypot(c.x-b.x,c.z-b.z) < c.radius);
    if (b.ruin) {
      const heap = this.rubble.find(r => r.ruin === b.ruin)!;
      // Nothing is left of it in the middle of a nuclear blast.
      if (nuked) heap.mesh.visible = false;
      else heap.crumble(1,b.push,time);
    }
    if (b.tree) {
      const lean = (b.push?.x || Math.random()-.5) < 0 ? -1 : 1;
      b.push = { x:lean, z:0 };
      this.vanish(this.owned.get(b.tree) ?? [],when,nuked ? 0 : lean);
    }
    if (b.rock) {
      // Some of the stones and bushes round its foot are left.
      const {cards} = this.plants;
      this.vanish((this.owned.get(b.rock) ?? []).filter(i => this.plants.stands(i,when) &&
        (cards[i].kind === SOLID || nuked || Math.hypot(cards[i].x-b.x,cards[i].z-b.z) < b.radius || i%3 > 0)),when,2);
      // Broken stones are left lying about once the dust has gone.
      if (!nuked) for (const i of this.owned.get(b.rock) ?? []) if (cards[i].rest) this.plants.grow(i,when-5.5);
    }
    if (time != null && !nuked) this.toppled.push(b);
  }

  // A shock wave goes over the land. Every plant it brings down knows from the
  // start when that will be, so nothing is left to do on its way. To find them
  // takes a while and is spread over the moments before the front gets there.
  private *storm(g: Blast): Generator<void, void> {
    const {plants,land} = this, {x,z,radius,at} = g, shadows: number[][] = [[],[],[]];
    const doomed = land.glades.filter(p => p.at > at && p.at < at+5), lists = doomed.map(() => [] as number[]);
    const woods = new Map<number, [part: number, far: number]>(), falls: Parameters<Foliage['fell']>[] = [];
    let work = 0;
    for (const [k,{patch:p}] of doomed.entries()) {
      for (const i of plants.near(p.x,p.z,p.radius+1.6)) {
        const card = plants.cards[i], far = Math.hypot(card.x-p.x,card.z-p.z)-p.radius;
        if (card.wild && far < (woods.get(i)?.[1] ?? 9)) woods.set(i,[k,far]);
      }
      if (k%6 === 5) yield;
    }
    // Whatever also belongs to a part that holds out stays with it.
    const down = new Set(land.glades.map(q => q.patch));
    for (const {patches} of land.groves) for (const p of patches) {
      if (down.has(p) || Math.hypot(p.x-x,p.z-z) > radius*FRAIL+p.radius) continue;
      for (const i of plants.near(p.x,p.z,p.radius)) {
        const card = plants.cards[i], own = woods.get(i);
        if (own && Math.hypot(card.x-p.x,card.z-p.z)-p.radius < own[1]) woods.delete(i);
      }
      if (++work%6 === 0) yield;
    }
    for (const i of plants.near(x,z,radius*FRAIL)) {
      if (++work%400 === 0) yield;
      const card = plants.cards[i], {of,kind} = card, d = Math.hypot(card.x-x,card.z-z), stone = isStone(card.sprite);
      if (d <= radius || of || card.edge || card.rest || !plants.stands(i,at)) continue;
      const when = at+arrival(radius,d), lean = card.x < x ? -1 : 1;
      if (card.wild) {
        const own = woods.get(i);
        if (!own) continue;
        falls.push([i,when,kind === SMALL ? 0 : lean]);
        lists[own[0]].push(i);
      } else {
        // Grass is torn out along with the turf, further out only in places.
        if (soft(card) && (i*7)%10 > 14-6*d/radius) continue;
        falls.push([i,when,stone ? 2 : kind === SMALL ? 0 : lean,stone ? undefined : at+HEALED+i%30]);
        if (kind === SMALL && !stone) continue;
      }
      shadows[Math.min(2,Math.floor((d/radius-1)*2))].push(i);
    }
    yield;
    for (const fall of falls) plants.fell(...fall);
    doomed.forEach((glade,k) => this.flat.set(glade,lists[k]));
    shadows.forEach((list,k) => { if (list.length) this.shades.push({ cards:list.map(i => plants.cards[i]), at:at+arrival(radius,radius*(1.5+k*.5))+.9 }); });
  }
  private regrow(all: number[], time: number) {
    const list = all.filter(i => !this.land.levelled(this.plants.cards[i].x,this.plants.cards[i].z));
    for (const i of list) this.plants.grow(i,time);
    if (list.length) this.shades.push({ cards:list.map(i => this.plants.cards[i]), at:time+4, back:true });
  }

  private revive(b: Block, time: number) {
    const list = this.owned.get(b.tree!) ?? [];
    for (const i of list) this.plants.grow(i,time);
    if (list.length) this.shades.push({ cards:list.map(i => this.plants.cards[i]), at:Math.max(0,time)+4, back:true });
  }

  // Nothing but mountains is left inside the blast of a superweapon. A hill
  // or a house that reaches past the rim loses the part inside.
  private crater({x,z,radius,at}: Blast, old: boolean) {
    const {plants,land} = this, {field} = land, swept: number[] = [], cut: number[] = [];
    for (const i of plants.near(x,z,radius+8)) {
      const card = plants.cards[i], {of,kind} = card, d = Math.hypot(card.x-x,card.z-z), stone = isStone(card.sprite);
      if (!plants.stands(i,at)) { if (d < radius && (card.wild || card.edge)) plants.bury(i); continue; }
      if (of && 'rank' in of && kind === SOLID) {
        const reach = of.radius*1.1;
        if (of.rank === 'range') { if (d < radius) plants.char(i); }
        else if (of.rank === 'hill' && d+reach*.8 < radius) swept.push(i);
        else if (of.rank === 'hill' && d-reach < radius) cut.push(i);
        continue;
      }
      // Single trees and loose rocks are blocks of their own.
      if (of && !('rank' in of)) continue;
      const slope = field.mounds.some(m => Math.hypot(m.x-card.x,m.z-card.z) < m.radius+3);
      if (d < radius || slope && d < radius+3) {
        if (card.edge && kind === SOLID) plants.char(i);
        else swept.push(i);
      } else if (d < radius+2.8 && (kind !== SMALL || card.wild) && (i*7)%10 > 3) plants.char(i);
    }
    for (const i of swept) {
      const card = plants.cards[i], grass = !card.wild && !card.edge && card.kind < SOLID && !isStone(card.sprite) && !(card.of && 'rank' in card.of);
      plants.fell(i,old ? -9 : at+Math.hypot(card.x-x,card.z-z)/radius*.2,0,grass ? at+HEALED+i%30 : undefined);
    }
    if (swept.length) this.shades.push({ cards:swept.map(i => plants.cards[i]), at:old ? 0 : at+.4 });
    plants.slice(cut,x,z,radius,at);
    if (cut.length) this.shades.push({ cards:cut.map(i => plants.cards[i]), at:old ? 0 : at+.4, crater:{x,z,radius,at} });
    // The rest is hidden by the flash until it is done, a little in every
    // frame. A match that is opened again has it all at once.
    const later = (work: Generator<void, void>) => { if (old) complete(work); else this.chores.push(work); };
    for (const heap of this.rubble) if (heap.mesh.visible && Math.hypot(heap.ruin.x-x,heap.ruin.z-z) < radius+6) {
      if (heap.ruin.patches.length || Math.hypot(heap.ruin.x-x,heap.ruin.z-z) > radius) later(heap.carve({x,z},radius));
      else heap.mesh.visible = false;
    }
    land.outposts.forEach((p,i) => {
      if (Math.hypot(p.x-x,p.z-z) > radius) return;
      this.flags[i].geometry = lostPost();
      this.flags[i].position.y = p.bridge ? .15 : field.height(p.x,p.z);
    });
    field.mounds.forEach((m,i) => { if (Math.hypot(m.x-x,m.z-z) <= radius+m.reach+4) later(this.reshape(this.hills[i],knoll(field,m))); });
    for (const {part,geo} of this.berms) if (part.some(p => Math.hypot(p.x-x,p.z-z) <= radius+16)) later(this.reshape(geo,levee(field,part)));
  }
  private *reshape(geo: T.BufferGeometry, work: Generator<void, T.BufferGeometry>) {
    const fresh = yield* work;
    geo.dispose();
    geo.copy(fresh);
  }

  // A shell or a missile goes off in the undergrowth.
  pound(x: number, z: number, size: number, force: number, time: number) {
    this.litter.pound(x,z,size,force,time);
    this.wires?.pound(x,z,size,force);
    const {plants} = this, reach = .5+size*.3, down: number[] = [];
    for (const i of plants.near(x,z,reach+.4)) {
      const card = plants.cards[i], {of,kind} = card;
      if (kind >= SOLID || card.edge || card.wild || of && !('rank' in of) || !plants.stands(i,time)) continue;
      if (!soft(card) || Math.hypot(card.x-x,card.z-z) > reach*.8) {
        const wear = (this.wear.get(i) ?? 0)+force;
        if (wear < .999) { this.wear.set(i,wear); continue; }
        this.wear.delete(i);
      }
      const stone = isStone(card.sprite);
      plants.fell(i,time,stone ? 2 : kind === SMALL ? 0 : card.x < x ? -1 : 1,stone ? undefined : time+REGROWTH+i%12);
      if (stone || !soft(card)) down.push(i);
      this.felled.push(card);
    }
    this.unshade(down,time);
  }

  dispose() {
    this.mask.dispose();
    // Image textures hang off the shader uniforms of the scenery.
    this.scene.traverse(node => {
      if (node instanceof T.Mesh && node.material instanceof T.ShaderMaterial)
        for (const slot of Object.values(node.material.uniforms)) if (slot.value instanceof T.Texture) slot.value.dispose();
    });
  }
}

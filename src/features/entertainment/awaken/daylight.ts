import * as T from 'three';
import { BREEZE, GUSTS, overGuide } from './breeze';

// What the ground, the plants, the units and everything else share about the
// light of the day: the shade that is painted under trees, the clouds that
// drift by and the shadows the sun throws this very moment. One map at a time.
const sheet = () => ({ value:null as T.Texture | null });
// No shock wave at all: middle, radius of the blast, start.
export const still = () => Array.from({length:GUSTS},() => new T.Vector4(0,0,1,1e9));
export const DAYLIGHT = {
  // The survey of the ground. Blue is the shade of plants and hills.
  guideMap:sheet(),
  skyNoise:sheet(), skyClock:{ value:0 },
  // What the wind does to plants and to the shade under them, see breeze.ts.
  swayMap:sheet(), gusts:{ value:still() }, blastClock:{ value:0 }, stirred:{ value:0 },
  // What is left of the light in the shade.
  gloam:{ value:new T.Vector3(.2,.25,.35) },
  sunMap:sheet(), sunWay:{ value:new T.Matrix4() },
  // How much of the shadow map a metre across the rays of the sun takes up, and
  // the same about the aircraft over the hills as `Tiles` knows of every square.
  sunSpan:{ value:new T.Vector2() }, skyward:{ value:new T.Vector3() },
  // Whether units darken under trees and clouds. Weak devices go without.
  dapple:{ value:1 },
};

// Painted shade as a share of the full one, from where it begins to count.
export const SHADED = 1.3;

// Large clouds pass before the sun. They are high up, so their edges are soft.
export const CLOUDS = `
  uniform sampler2D skyNoise;
  #ifndef SKYCLOCK
  #define SKYCLOCK
  uniform float skyClock;
  #endif
  float overcast(vec2 p){ return texture2D(skyNoise,(p-vec2(2.4,-1.5)*skyClock)/240.).r*.5; }`;

// All clouds on one small sheet without a seam, so that no more than a single
// look at it is needed for any dot of the picture.
export function drift(noise: T.DataTexture) {
  const {data,width:w,height:h} = noise.image as { data: Uint8Array; width: number; height: number };
  const size = 192, out = new Uint8Array(size*size), step = data.length/(w*h);
  const wrap = (n: number, m: number) => (n%m+m)%m;
  const at = (u: number, v: number, channel: number) => {
    const x = wrap(u,1)*w-.5, y = wrap(v,1)*h-.5, i = Math.floor(x), j = Math.floor(y), a = x-i, b = y-j;
    const dot = (p: number, q: number) => data[(wrap(q,h)*w+wrap(p,w))*step+channel]/255;
    return (dot(i,j)*(1-a)+dot(i+1,j)*a)*(1-b)+(dot(i,j+1)*(1-a)+dot(i+1,j+1)*a)*b;
  };
  for (let j=0;j<size;j++) for (let i=0;i<size;i++) {
    const u = (i+.5)/size, v = (j+.5)/size, c = Math.min(1,Math.max(0,(at(u,v,0)*.81+at(u*3+.37,v*3+.37,1)*.19-.585)/.08));
    out[j*size+i] = 255*c*c*(3-2*c);
  }
  const map = new T.DataTexture(out,size,size,T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// The edge of a shadow. Four looks at fixed places, weighed by where between
// them the dot lies, give an even edge. The five random ones of three.js cost
// more and leave it speckled. A `radius` of nothing asks for a single look,
// which the graphics card blends by itself: that is the choice for weak
// devices, and it can change in the middle of a match without a new shader.
{
  const chunks = T.ShaderChunk as Record<string, string>, source = chunks.shadowmap_pars_fragment;
  const from = source.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), to = source.indexOf(') * 0.2;',from);
  if (from > 0 && to > 0) chunks.shadowmap_pars_fragment = source.slice(0,from)+`
    if ( shadowRadius > 0. ) {
      vec2 texelSize=1./shadowMapSize, uv=shadowCoord.xy*shadowMapSize, base=floor(uv+.5), f=uv+.5-base;
      base=(base-.5)*texelSize;
      vec2 near=3.-2.*f, far=1.+2.*f, a=((2.-f)/near-1.)*texelSize, b=(f/far+1.)*texelSize;
      shadow=( near.x*near.y*texture(shadowMap,vec3(base+a,shadowCoord.z))+far.x*near.y*texture(shadowMap,vec3(base+vec2(b.x,a.y),shadowCoord.z))
        +near.x*far.y*texture(shadowMap,vec3(base+vec2(a.x,b.y),shadowCoord.z))+far.x*far.y*texture(shadowMap,vec3(base+b,shadowCoord.z)) )*.0625;
    } else shadow=texture(shadowMap,shadowCoord.xyz);`+source.slice(to+') * 0.2;'.length);
}

type Shader = { uniforms: Record<string, T.IUniform>; vertexShader: string; fragmentShader: string };

// A vehicle that drives under a tree or into the shade of a cloud loses the
// sun and keeps only the light of the sky. Whether a tree shades it is read
// where the line from there to the sun meets the painted ground. `paved` is for
// buildings: whatever falls on their yards and runways is as dark as the same
// shadow on the ground next to them.
export function shaded(paint: T.MeshStandardMaterial, paved = false) {
  const before = paint.onBeforeCompile, key = paint.customProgramCacheKey();
  paint.onBeforeCompile = (shader,renderer) => {
    before.call(paint,shader,renderer);
    Object.assign(shader.uniforms,DAYLIGHT);
    shader.vertexShader = `varying vec3 stand;\nvarying float clouded;\n${CLOUDS}\n`+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      stand=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      clouded=overcast(stand.xz);`);
    shader.fragmentShader = 'varying vec3 stand;\nvarying float clouded;\nuniform sampler2D guideMap;\nuniform float dapple;\nfloat sunlit=1.;\n'+BREEZE+'\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
      ${paved ? `float yard=smoothstep(.85,.95,inverseTransformDirection(normal,viewMatrix).y)*(1.-smoothstep(.7,1.1,stand.y))*(1.-sunlit);
      reflectedLight.indirectDiffuse*=1.-.52*yard; reflectedLight.indirectSpecular*=1.-.52*yard;` : ''}`)
      .replace('#include <lights_fragment_begin>',
      T.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;/,line => `float full=directLight.color.g+1e-5;
        ${line}
        sunlit=directLight.color.g/full;
        if(dapple>0.) {
          vec2 below=unswayed(stand.xz+vec2(.85,-.63)*max(0.,stand.y-.15)*.45);
          directLight.color*=(1.-smoothstep(.34,.62,texture2D(guideMap,${overGuide('below.x','below.y')}).b)*.88)*(1.-clouded);
        }`));
  };
  paint.customProgramCacheKey = () => key+(paved ? '-paved' : '-shaded');
}

// The sun is not a point but a disc, so a shadow frays more the further away
// from the ground it is thrown, and a few hundred metres up nothing is left of
// it. That of a tank is sharp, that of a helicopter has a soft edge in which the
// blades are lost, and a fighter loses its own while it climbs, see `DAY` in
// scene.ts. This is the radius of the edge for every metre of height.
const FRAY = .045;
// The sun stands this high: the sine of its angle. A ray passes that much more
// air than the height, and all of the map is so many metres deep.
const SINE = .6862, DEPTH = 174.8;

// The shadow of a unit on the ground. Shade is shade: where the ground already
// lies under a tree, only what is missing to the full depth is added, in the
// same blue as the painted one. `tiles` know what flies over each of them: what
// counts as flying begins at the first height, its edge frays by the second, and
// the third is what is left of its shadow. Everything lower stays as it is, even
// right beside it.
export function deepen(paint: T.ShadowMaterial, tiles = false) {
  paint.blending = T.CustomBlending;
  paint.blendSrc = T.ZeroFactor;
  paint.blendDst = T.SrcColorFactor;
  paint.customProgramCacheKey = () => tiles ? 'deepen-tiles' : 'deepen';
  paint.onBeforeCompile = (shader: Shader) => {
    Object.assign(shader.uniforms,DAYLIGHT);
    shader.vertexShader = `varying vec2 spot;\nvarying vec3 aloft;\n${tiles ? 'attribute float loft;\nattribute vec4 frays, rests;' : 'uniform vec3 skyward;'}\n`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      spot=(modelMatrix*${tiles ? 'instanceMatrix*' : ''}vec4(position,1.)).xz;
      ${tiles ? `vec4 corner=vec4(1.-step(0.,position.xz),step(0.,position.xz)).xzxz*vec4(1.-step(0.,position.zz),step(0.,position.zz));
      aloft=vec3(loft,dot(frays,corner),dot(rests,corner));` : 'aloft=skyward;'}`);
    shader.fragmentShader = 'varying vec2 spot;\nvarying vec3 aloft;\nuniform vec3 gloam;\nuniform sampler2D guideMap;\nuniform vec2 sunSpan;\nuniform float dapple;\n'+BREEZE+'\n'+shader.fragmentShader
      .replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );',`
        float dim=1.-getShadowMask();
        if(aloft.x>0. && (dapple>0. || aloft.z<1.)) {
          DirectionalLightShadow sun=directionalLightShadows[0];
          vec4 ray=vDirectionalShadowCoord[0]-vec4(0.,0.,aloft.x*${(1/SINE/DEPTH).toFixed(6)},0.);
          float high=1.-getShadow(directionalShadowMap[0],sun.shadowMapSize,sun.shadowIntensity,sun.shadowBias,sun.shadowRadius,ray), soft=high;
          if(dapple>0.) {
            float lit=0.;
            for(int i=0;i<20;i++) {
              float r=sqrt((float(i)+.5)*.05), a=float(i)*2.39996;
              lit+=texture(directionalShadowMap[0],vec3(ray.xy+vec2(cos(a),sin(a))*r*aloft.y*${(FRAY/SINE).toFixed(4)}*sunSpan,ray.z+sun.shadowBias));
            }
            soft=1.-lit*.05;
          }
          dim=max(max(0.,dim-high),soft*aloft.z);
        }
        if(dim<.004) discard;
        vec2 from=unswayed(spot);
        float was=min(.96,texture2D(guideMap,${overGuide('from.x','from.y')}).b*${SHADED});
        gl_FragColor=vec4(pow(mix(vec3(1.),gloam,max(was,dim*.96))/mix(vec3(1.),gloam,was),vec3(1./2.2)),1.);`)
      .replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','');
  };
  return paint;
}

// Nothing of a map is kept once it is left.
export function nightfall() {
  DAYLIGHT.skyNoise.value?.dispose();
  DAYLIGHT.swayMap.value?.dispose();
  DAYLIGHT.guideMap.value = DAYLIGHT.swayMap.value = DAYLIGHT.skyNoise.value = DAYLIGHT.sunMap.value = null;
}

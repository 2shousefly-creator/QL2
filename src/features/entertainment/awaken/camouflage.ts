import type * as T from 'three';
import type { Biome } from './fields';
import { BREEZE } from './breeze';

// Saboteurs who lie still melt into whatever they lie on. The ground right
// under every spot of the body is worked out just as the floor itself does it,
// so grass, sand, snow, leaf litter and a dirt road all show up on the man, and
// so does the edge between two of them. What is left of his own colours comes
// through in patches, and light and shadow still give him a shape, so his
// commander can find him. How far it has got travels with the pose, see
// `melt` in motion.ts.
export type Ground = {
  uniforms: Record<'guide' | 'field' | 'track' | 'grove' | 'noise', T.IUniform>;
  // Expects `mapXZ` and `sheet`, leaves the colour in `c`.
  paint: string;
  // How bright flat ground in the sun is before it takes on a colour.
  sun: number; biome: Biome;
};

export function melting<M extends T.Material>(material: M, { uniforms, paint, sun, biome }: Ground) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  const { guide, field, track, grove, noise } = uniforms;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, { guide, field, track, grove, noise });
    shader.vertexShader = 'varying vec4 melt;\n' + shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n melt=vec4((modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz,state.z);');
    shader.fragmentShader = 'varying vec4 melt;\nuniform sampler2D guide,field,track,grove,noise;\n' + BREEZE + '\n' + shader.fragmentShader.replace('#include <colorspace_fragment>', `
      if(melt.w>.004){
        vec2 mapXZ=melt.xz;
        ${paint}
        const vec3 grey=vec3(.2126,.7152,.0722);
        float bright=dot(reflectedLight.directDiffuse,grey)/max(.004,dot(diffuseColor.rgb,grey))/${sun.toFixed(3)};
        // Blades, crumbs and folds of the net he has pulled over himself.
        vec3 net=texture2D(noise,(melt.xz+melt.y*vec2(.37,-.51))/1.9).rgb;
        // On pale ground a shade less than on dark: snow and sand throw light
        // back from all sides.
        float pale=smoothstep(.2,.6,dot(c,grey)), tone=dot(diffuseColor.rgb,grey);
        c*=mix(.46+.56*clamp(bright,0.,1.3),.74+.27*clamp(bright,0.,1.2),pale)*(.84+.34*smoothstep(.3,.7,net.r))*(.9+.22*smoothstep(.02,.4,tone));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,c,melt.w*mix(mix(.86,.97,pale),1.,smoothstep(.36,.6,net.g)));
      }
      #include <colorspace_fragment>`);
  };
  material.customProgramCacheKey = () => key + '-melting' + biome;
  return material;
}

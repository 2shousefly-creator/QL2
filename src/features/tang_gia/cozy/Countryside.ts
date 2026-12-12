import * as T from 'three';
import { Kit, group, release } from './figures';
import { porch, pond, hammock, seat } from './trails';
import type { FarmUpgradesState, SeasonType } from '../farmTypes';

const timber = 0x915638,
  tile = 0xb84e35,
  cream = 0xffe5af,
  jade = 0x277461;
const rand = (n: number) => 0.5 + 0.5 * Math.sin(n * 673.13 + 17.2);
export class Countryside {
  root = new T.Group();
  k = new Kit();
  house = group(this.root, porch.x, 0, -10.57);
  private water = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, night: { value: 0 }, wet: { value: 0 }, fx: { value: 1 }, sun: { value: 0 } },
    vertexShader: `
      varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      varying vec2 st;
      uniform float time,night,wet,fx,sun;
      void main(){
        vec2 p=st*vec2(96.,5.2);
        float edge=min(st.y,1.-st.y);
        float ripple=sin(p.x*3.+p.y*13.+sin(p.x*6.+time)*.55+time*2.)+
            .58*sin(p.y*27.+sin(p.x*3.-time)+time*1.7)+.27*sin(p.y*58.-p.x-time);
        float shore=smoothstep(0.,.34,edge+.03*ripple);
        vec3 c=mix(vec3(.58,.79,.62),vec3(.14,.59,.63),shore);
        c+=sin(p.y*2.+sin(p.x*.8+time*.3)+time*.68)*.032;
        float glitter=smoothstep(1.12,1.85,ripple)*fx;
        float mirror=exp(-abs(st.x-.5-.126*sun)*25.);
        c=mix(c,vec3(.86,.99,.98),glitter*.56+pow(1.-shore,3.)*.15);
        c=mix(c,vec3(.06,.19,.30)+glitter*.14,night);
        c+=mix(vec3(1.,.83,.46),vec3(.54,.83,.99),night)*mirror*(.09+glitter)*(.64-wet*.32);
        vec2 q=p*1.14;
        float phase=fract(time*1.8+fract(sin(dot(floor(q),vec2(51.37,83.9)))*794.32));
        c+=wet*fx*(1.-phase)*(1.-smoothstep(.005,.034,abs(length(fract(q)-.5)-.45*phase)))*.48;
        gl_FragColor=vec4(c,1.);
      }
    `,
  });
  private surface = new T.Mesh(new T.PlaneGeometry(96, 5.18), this.water);
  private fish: T.Group[] = [];
  private petals: T.Group[] = [];
  private branches: T.Group[] = [];
  private halos: T.Sprite[] = [];
  private glows: T.SpriteMaterial[] = [];
  private lightTexture = new T.CanvasTexture(document.createElement('canvas'));
  private signTexture = new T.CanvasTexture(document.createElement('canvas'));
  private sign = new T.MeshBasicMaterial({ map: this.signTexture });
  private label = new T.Mesh(new T.PlaneGeometry(1.17, 0.28), this.sign);
  private boat = group(this.root);
  private details = group(this.root);
  private rainYard = group(this.root);
  private seasonal = group(this.root);
  private levels: { key: keyof FarmUpgradesState; n: number; mesh: T.Object3D }[] = [];
  private season?: SeasonType;
  private wet = 0;
  private blades: T.InstancedMesh[] = [];
  private cloth: T.Mesh[] = [];
  private clothesline = group(this.root);
  private cheap = group(this.root);
  constructor(environment: T.Group) {
    const k = this.k,
      o = k.oval,
      b = k.box,
      house = this.house,
      detail = this.details;
    const canvas = this.lightTexture.image as HTMLCanvasElement;
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext('2d')!,
      glow = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    glow.addColorStop(0, '#ffffed');
    glow.addColorStop(0.16, '#ffd57e97');
    glow.addColorStop(1, '#ffce7900');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 96, 96);
    const halo = (x: number, y: number, z: number, size: number) => {
      const m = new T.SpriteMaterial({
        map: this.lightTexture,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      });
      const a = new T.Sprite(m);
      a.scale.set(size, size, 1);
      a.position.set(x, y, z);
      this.root.add(a);
      this.glows.push(m);
      this.halos.push(a);
    };
    environment.updateMatrixWorld(true);
    environment.traverse((m) => {
      if (m instanceof T.InstancedMesh && m.userData.foliage) this.blades.push(m);
      if (m instanceof T.PointLight && this.halos.length < 18) {
        const wp = m.getWorldPosition(new T.Vector3());
        halo(wp.x, wp.y, wp.z, 2.2);
      }
    });
    // The porch opens onto the northern farm lane, clear of production anchors.
    b(house, 0xdfa36d, 0, 0.55, 0, 1.99, 1.1, 1.52);
    b(house, 0x553225, 0, 0.386, 0.769, 0.647, 0.77, 0.032);
    o(house, 0x553225, 0, 0.77, 0.776, 0.324, 0.215, 0.033);
    for (const s of [-1, 1]) {
      b(house, tile, s * 0.546, 1.31, 0, 1.34, 0.124, 1.97).rotation.z = -s * 0.539;
      for (let i = 0; i < 14; i++)
        b(house, 0xe07847, s * 0.546, 1.38, i * 0.145 - 0.945, 1.34, 0.046, 0.045).rotation.z = -s * 0.539;
      b(house, cream, s * 0.879, 0.53, 0.778, 0.098, 1.06, 0.09);
      b(house, jade, s * 0.61, 0.652, 0.772, 0.31, 0.344, 0.044);
      for (const i of [-1, 1]) b(house, 0xffdc83, s * 0.61 + i * 0.064, 0.658, 0.805, 0.101, 0.245, 0.023);
      k.shape(house, 'tube', s === 1 ? 0xe97050 : jade, s * 0.705, 0.09, 1.126, 0.21, 0.16, 0.21);
      o(house, s === 1 ? 0x9a532b : 0x7fd7ea, s * 0.705, 0.175, 1.126, 0.185, 0.026, 0.185);
      halo(porch.x + s * 0.61, 0.68, -9.72, 1.31);
    }
    for (let j = 0; j < 9; j++) b(house, 0xad6539, 0, 1.08 + j * 0.063, 0, 1.99 - j * 0.215, 0.068, 1.518);
    b(house, timber, 0, 1.252, 0.85, 1.26, 0.322, 0.095);
    const sign = this.signTexture.image as HTMLCanvasElement;
    sign.width = 512;
    sign.height = 120;
    const pen = sign.getContext('2d')!;
    pen.font = 'bold 66px sans-serif';
    pen.textAlign = 'center';
    pen.fillStyle = '#ffedb4';
    pen.fillText('NHÀ THÚ CƯNG', 256, 85, 492);
    this.sign.transparent = true;
    this.label.position.set(0, 1.25, 0.91);
    house.add(this.label);
    for (let j = 0; j < 6; j++) b(house, cream, -1.7 + j * 0.29, 0.236, -0.867, 0.101, 0.48, 0.068);
    b(house, timber, -1, 0.22, -0.867, 1.69, 0.086, 0.078);
    for (let j = 0; j < 2; j++) {
      const bed = group(this.root, -2.32 + j * 3.47, 0, -10.67);
      o(bed, 0xc18c57, 0, 0.11, 0, 0.464, 0.149, 0.383);
      o(bed, j ? 0x53998b : 0xffac64, 0, 0.19, 0, 0.369, 0.099, 0.294);
    }
    k.shape(detail, 'tube', 0xc18a5e, 1.145, 0.51, -11.165, 0.082, 1, 0.082);
    b(detail, timber, 1.145, 1.04, -11.165, 0.86, 0.109, 0.43);
    o(detail, tile, -2.027, 0.133, -9.78, 0.131, 0.131, 0.131);
    for (let j = 0; j < 7; j++)
      o(
        detail,
        j % 2 ? cream : timber,
        1.28 + j * 0.054,
        0.051,
        -10.036 + 0.038 * Math.sin(j),
        0.061,
        0.052,
        0.054,
      );
    o(this.root, 0x52bebe, pond.x, 0.042, pond.z, 1.07, 0.05, 0.79);
    for (let j = 0; j < 20; j++)
      k.shape(
        this.root,
        'rock',
        j % 2 ? 0xb2a789 : 0xa08c74,
        pond.x + Math.sin(j * 0.314) * 1.06,
        0.083,
        pond.z + 0.79 * Math.cos(j * 0.314),
        0.196,
        0.116,
        0.16,
      );
    for (const s of [-1, 1]) {
      b(this.root, timber, hammock.x + s * 1.475, 0.65, hammock.z, 0.108, 1.3, 0.108);
      b(this.root, timber, seat.x + s * 0.53, 0.21, seat.z, 0.11, 0.42, 0.39);
    }
    for (let j = -12; j <= 12; j++) {
      b(
        this.root,
        j % 4 === 0 ? 0xd97846 : cream,
        hammock.x + j * 0.116,
        0.56 + 0.0044 * j * j,
        hammock.z,
        0.126,
        0.045,
        0.77,
      ).rotation.z = j * 0.079;
    }
    b(this.root, timber, seat.x, 0.425, seat.z, 1.48, 0.131, 0.52);
    b(this.root, timber, seat.x, 0.716, seat.z - 0.27, 1.48, 0.37, 0.079);
    k.shape(detail, 'tube', timber, 5.5, 0.395, -9.02, 0.089, 0.79, 0.089);
    k.shape(detail, 'tube', 0xd79950, 5.5, 0.784, -9.02, 0.379, 0.079, 0.379);
    o(detail, 0x78a28b, 5.52, 0.918, -9.05, 0.14, 0.14, 0.14);
    for (const s of [-1, 1]) k.shape(detail, 'tube', cream, 5.51 + s * 0.206, 0.871, -8.947, 0.059, 0.105, 0.059);
    // Arched plank footbridge, resting skiff and lilies.
    this.surface.rotation.x = -Math.PI / 2;
    this.surface.position.set(0, -0.158, -15.45);
    this.root.add(this.surface);
    for (let i = -12; i <= 12; i++) {
      const y = 0.385 - 0.00245 * i * i,
        z = -15.45 + i * 0.286;
      b(this.root, i % 2 ? 0xb97143 : 0xcd8850, -6.25, y, z, 1.846, 0.17, 0.277);
      for (const s of [-1, 1]) {
        const x = -6.25 + s * 0.808;
        if (i % 3 === 0) b(this.root, timber, x, y + 0.366, z, 0.114, 0.739, 0.114);
        b(this.root, 0x975325, x, y + 0.71, z, 0.114, 0.076, 0.303).rotation.x = i * 0.017;
      }
    }
    o(this.boat, timber, 0, 0, 0, 1.28, 0.199, 0.395);
    o(this.boat, 0x633b2b, 0, 0.126, 0, 1.153, 0.106, 0.306);
    for (const s of [-1, 1]) b(this.boat, 0xb67847, s * 0.51, 0.166, 0, 0.144, 0.044, 0.637);
    b(this.boat, 0xc99958, 0.5, 0.22, 0.06, 1.95, 0.045, 0.065).rotation.y = 0.66;
    this.boat.position.set(8.57, -0.084, -13.44);
    for (let i = 0; i < 14; i++) {
      const g = group(this.root);
      this.fish.push(g);
      o(g, i % 3 ? 0x296f70 : 0xeb9855, 0, 0, 0, 0.056, 0.029, 0.163);
      k.shape(g, 'cone', 0x327874, 0, 0, -0.168, 0.058, 0.121, 0.042).rotation.x = 1.57;
      const leaf = group(this.root);
      this.petals.push(leaf);
      o(leaf, i % 2 ? 0xe59f46 : 0x9fbd56, 0, 0, 0, 0.038, 0.008, 0.075);
    }
    // Bamboo, palms, banana fronds and flowering crowns. Instance each grove.
    for (let j = 0; j < 18; j++) {
      const x = j < 5 ? -13.65 : j < 10 ? 13.8 : (j - 10) * 3.75 - 14.5,
        z = j < 10 ? -9.7 + (j % 5) * 4.35 : -19.8;
      const tree = group(this.root, x, 0, z);
      this.branches.push(tree);
      const h = 2.28 + rand(j) * 1.39;
      if (j % 4 === 0) {
        for (let s = -2; s <= 2; s++) {
          const stem = group(tree, s * 0.177, 0, rand(s) * 0.71);
          stem.rotation.z = s * 0.113;
          k.shape(stem, 'tube', 0x769339, 0, h * 0.55, 0, 0.054, h * 1.1, 0.054);
          for (let i = 3; i < 10; i++) {
            o(stem, 0x417d40, i % 2 ? 0.21 : -0.21, (i * h) / 9, 0, 0.351, 0.059, 0.11).rotation.z =
              i % 2 ? 0.57 : -0.57;
            k.shape(stem, 'tube', 0xa3b748, 0, (i * h) / 10, 0, 0.065, 0.046, 0.065);
          }
          k.batch(stem);
        }
      } else {
        k.shape(tree, 'tube', j % 4 === 2 ? 0x83a449 : timber, 0, h / 2, 0, j % 4 === 3 ? 0.327 : 0.137, h, 0.134);
        for (let i = 0; i < 10; i++) {
          const angle = i * 0.628,
            u = Math.cos(angle),
            w = Math.sin(angle);
          if (j % 4 === 3) {
            k.shape(tree, 'rock', 0x46884c, u * 0.899, h + 0.53 * rand(i), w * 0.83, 1.13, 0.84, 1.03);
            o(detail, 0xff8ca5, x + u * 1.76, h + 0.78, w * 1.72 + z, 0.208, 0.142, 0.175);
          } else {
            const leaf = o(
              tree,
              i % 2 ? 0x66ab4e : 0x478f43,
              u * 0.736,
              h + 0.25 * w,
              w * 0.736,
              j % 4 === 1 ? 0.33 : 0.41,
              0.092,
              1.081,
            );
            leaf.rotation.order = 'YXZ';
            leaf.rotation.y = Math.atan2(u, w);
            leaf.rotation.x = 0.185 + rand(i) * 0.497;
            if (i < 4)
              o(tree, j % 4 === 1 ? 0x927434 : 0xfed145, u * 0.304, h - 0.354, w * 0.304, 0.126, 0.199, 0.12);
          }
        }
      }
      k.batch(tree);
    }
    for (let j = 0; j < 130; j++) {
      const x = rand(j + 11) * 23 - 11,
        z = rand(j + 31) * 18 - 9;
      if (Math.abs(x) < 1 || z > 7.4)
        k.shape(detail, 'rock', j % 2 ? 0xb1aa8d : 0xd7be99, x, 0.032, z, 0.061, 0.036, 0.088);
      if (j < 27) {
        const r = 0.084 + rand(j) * 0.083;
        o(detail, cream, -12.9 + rand(j) * 0.62, r * 0.75, z, r * 0.337, r * 0.75, r * 0.331);
        o(detail, 0xac562b, -12.9 + rand(j) * 0.62, r * 1.44, z, r, r * 0.49, r);
      }
      if (j < 18) o(this.rainYard, 0x759ca2, x, 0.04, z, 0.41, 0.012, 0.219);
    }
    for (let i = 0; i < 34; i++)
      for (let j = 0; j < 9; j++)
        k.shape(
          detail,
          'rock',
          i % 2 ? 0xbdbd41 : 0xdbbb4f,
          i * 0.69 - 12,
          0.32,
          -27 - j * 0.67,
          0.54,
          0.416,
          0.584,
        );
    for (const s of [-1, 1]) b(detail, timber, 9.31 + s * 1.55, 0.99, -10.93, 0.08, 1.98, 0.08);
    b(detail, timber, 9.31, 1.85, -10.93, 3.1, 0.022, 0.022);
    for (let i = 0; i < 4; i++)
      this.cloth.push(
        b(this.clothesline, [cream, jade, tile, 0x6799aa][i], 8.22 + i * 0.68, 1.451, -10.93, 0.52, 0.79, 0.033),
      );
    const upgradeMarks = group(this.root);
    for (const [key, x, z] of [
      ['well', 0.675, -2.025],
      ['trough', 2.02, 1.35],
      ['warehouse', 3.37, -6.75],
      ['boots', 4.74, -9.45],
    ] as const) {
      for (let n = 1; n <= 5; n++) {
        const mesh = k.shape(
          upgradeMarks,
          'rock',
          0xffca57,
          x + (n - 3) * 0.167,
          key === 'warehouse' ? 2.23 : key === 'trough' ? 0.48 : 1.69,
          z + 0.67,
          0.078,
          0.072,
          0.048,
        );
        this.levels.push({ key, n, mesh });
      }
    }
    k.batch(this.root);
    k.batch(detail);
    k.batch(this.rainYard);
    k.batch(house);

    for (const p of [porch, seat, hammock, pond]) o(this.cheap, 0x516640, p.x, 0.019, p.z, 1.29, 0.014, 0.79);
  }
  update(
    dt: number,
    t: number,
    night: number,
    hour: number,
    season: SeasonType,
    rain: boolean,
    fx: number,
    grass: number,
    upgrades: FarmUpgradesState,
    eye: T.Vector3,
  ) {
    if (this.season !== season) {
      release(this.seasonal);
      this.seasonal = group(this.root);
      this.season = season;
      for (let i = 0; i < 92; i++) {
        const x = -12.29 + rand(i) * 0.65,
          z = rand(i + 12) * 18 - 9;
        this.k.shape(
          this.seasonal,
          'rock',
          season === 'spring'
            ? 0xff8391
            : season === 'summer'
              ? 0xff5547
              : season === 'autumn'
                ? 0xe9a431
                : 0xb5caaf,
          x,
          0.19 + rand(i) * 0.22,
          z,
          0.095,
          0.13,
          0.103,
        );
      }
      this.k.batch(this.seasonal);
    }
    for (const a of this.blades) a.count = Math.floor(a.instanceMatrix.count * grass);
    this.clothesline.visible = this.details.visible = fx >= 0.48 && eye.y < 24;
    this.cheap.visible = fx < 0.5;
    this.wet = rain ? 1 : Math.max(0, this.wet - dt / 96);
    this.rainYard.visible = this.wet > 0.02;
    this.rainYard.scale.y = this.wet;
    this.water.uniforms.time.value = t % 4096;
    this.water.uniforms.night.value = night;
    this.water.uniforms.wet.value = rain ? 1 : 0;
    this.water.uniforms.fx.value = fx;
    this.water.uniforms.sun.value = Math.cos((Math.PI * (hour - 6)) / 12);
    this.glows.forEach((m, i) => (m.opacity = night * (0.74 + Math.sin(t * 3 + i) * 0.04)));
    this.levels.forEach((a) => (a.mesh.visible = (upgrades?.[a.key] ?? 0) >= a.n));
    this.boat.rotation.z = 0.032 * Math.sin(t * 1.3);
    this.boat.rotation.x = 0.064 * Math.sin(t);
    this.fish.forEach((g, i) => {
      g.visible = i < fx * 16;
      const a = t * 0.5 + i;
      g.position.set(
        Math.sin(a) * 2.65 + ((i % 3) - 1) * 7,
        -0.158 + 0.026 * Math.sin(a * 2),
        -15.58 + 1.45 * Math.cos(a),
      );
      g.rotation.y = a + 1.57 + 0.22 * Math.sin(t * 11);
      const l = this.petals[i];
      l.visible = g.visible;
      l.position.set(((t * 0.38 + i * 2.5) % 34) - 17, -0.145, -15.6 + Math.cos(i) * 2);
      l.rotation.y = a * 0.35;
    });
    this.branches.forEach((g, i) => (g.rotation.z = 0.026 * Math.sin(t * 1.54 + i) * (rain ? 2 : 1)));
    this.cloth.forEach((g, i) => {
      g.rotation.x = 0.18 * Math.sin(t * 2.4 + i);
      g.position.z = -10.93 - 0.391 * Math.sin(g.rotation.x);
    });
  }
  dispose() {
    release(this.root);
    this.water.dispose();
    this.surface.geometry.dispose();
    this.signTexture.dispose();
    this.lightTexture.dispose();
    this.label.geometry.dispose();
    this.sign.dispose();
    this.glows.forEach((m) => m.dispose());
    this.k.dispose();
  }
}

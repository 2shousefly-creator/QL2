import { mounts, type Faction } from './arsenal';
import type { Kit } from './mesh';

const signs = [-1,1], right = Math.PI/2;
const gunmetal = 0x38454f, black = 0x17212a, zinc = 0xa5afb0, alloy = 0xe4e9dc;
const wood = 0x875233, timber = 0xb5814c, stone = 0x969487, sand = 0xc9ab7e;
const amber = 0xffbc50, ice = 0x92f9ff, navy = 0x24456a;

// The moving assembly has its own yaw. A stationary footing and braced
// frame keep the lookout recognisable even when the weapon turns away.
export function watchtower(m: Kit, t: Kit, team: number) {
  const gun = mounts.tower.kc;
  m.plate(0x726454,0,.1,0,5.29,.2,5.25,.96);
  for (const i of signs) {
    for (const j of signs) {
      const x=i*1.92, z=j*1.92;
      m.plate(stone,x,.39,z,.92,.59,.92,.8);
      m.rod(wood,x,.42,z,i*1.19,3.32,j*1.19,.216,7,.163);
      m.tube(gunmetal,x,.64,z,.251,.235,8);
      m.rod(timber,x,.72,z,-i*1.21,3.13,j*1.21,.093);
      m.rod(timber,x,.72,z,i*1.21,3.13,-j*1.21,.093);
      m.tube(zinc,i*1.53,1.94,j*1.53,.206,.147,6);
      for (let n=0;n<3;n++)
        m.plate(n%2 ? sand : 0xb69b71,i*(.62+n*.64),.39,j*2.34,.64,.35,.45,.84,j*.041);
    }
    m.box(wood,0,1.91,i*1.56,3.29,.14,.18);
    m.box(wood,i*1.56,1.91,0,.18,.14,3.29);
    m.rod(gunmetal,.37*i,.23,-2.26,.37*i,3.4,-1.34,.066);
  }
  for (let j=0;j<10;j++) m.box(zinc,0,.34+j*.299,-2.23+j*.087,.84,.079,.13);
  m.plate(black,0,3.28,0,3.77,.26,3.77);
  for (let i=-5;i<=5;i++) m.box(i%2 ? timber : wood,0,3.455,i*.308,3.41,.115,.292);
  for (let i=0;i<4;i++) {
    const a=i*right, x=Math.sin(a), z=Math.cos(a);
    m.box(team,x*1.78,3.37,z*1.78,1.95,.24,.13,a);
    m.box(gunmetal,x*1.69,3.97,z*1.69,3.36,.077,.082,a);
    m.box(zinc,x*1.69,3.74,z*1.69,3.36,.045,.063,a);
    m.box(black,x*1.68+z*1.68,3.73,z*1.68-x*1.68,.12,.67,.12);
  }
  m.tube(gunmetal,0,3.65,0,1.22,.25,12);
  t.plate(wood,0,3.98,-.13,2.53,.66,2.27);
  t.plate(black,0,4.51,-.18,2.08,.56,1.85);
  for (const i of signs) {
    for (const j of signs) t.box(timber,i*1.04,4.52,j*.9-.16,.152,1.21,.152);
    t.box(team,i*1.17,4.14,-.15,.16,.32,1.83);
    t.box(0x79372c,i*.702,5.067,-.16,1.51,.141,2.63,0,0,-i*.237);
    for (let n=-3;n<=3;n++) t.box(n%2 ? 0xb9563f : 0xca654a,i*.703,5.16,n*.373-.16,1.54,.082,.34,0,0,-i*.237);
  }
  t.box(team,0,5.36,-.16,.174,.164,2.69);
  t.box(black,0,gun.height,.97,.51,.4,.95);
  t.tube(gunmetal,0,gun.height,2.14,.118,1.81,8,.104,right);
  t.tube(zinc,0,gun.height,gun.forward-.18,.146,.36,8,.13,right);
  t.tube(black,0,gun.height,gun.forward,.083,.04,8,.083,right);
  t.rod(gunmetal,-1.24,4.03,.85,-1.36,4.62,1.18,.076);
  t.tube(black,-1.36,4.63,1.21,.27,.45,10,.35,right);
  t.tube(amber,-1.36,4.63,1.45,.29,.044,10,.268,right);
  t.rod(black,1.12,4.31,-1.04,1.21,5.94,-1.18,.044,5,.022);
  t.tube(team,1.21,5.98,-1.18,.079,.15,6);
}

// Low, battered walls, deep embrasures and a wide overhanging cap.
export function pillbox(m: Kit, t: Kit, team: number) {
  const gun = mounts.tower.ld;
  m.plate(gunmetal,0,.139,0,5.89,.278,5.89);
  m.plate(0x88928b,0,.682,0,5.67,.94,5.67,.813);
  m.plate(black,0,1.207,0,4.67,.36,4.67,.99);
  for (let k=0;k<4;k++) {
    const a=k*right, x=Math.sin(a), z=Math.cos(a);
    // Two narrow vision slits between the concrete piers.
    for (const j of [-1,0,1]) {
      const d=j*1.384;
      m.box(zinc,x*2.27+z*d,1.222,z*2.27-x*d,j ? .58 : .263,.47,.34,a);
    }
    for (const i of signs) {
      const u=x*2.34+z*.637*i, v=z*2.34-x*.637*i;
      m.box(0x254e64,u,1.236,v,.853,.117,.041,a);
      m.box(ice,u+x*.022,1.293,v+z*.022,.643,.04,.034,a);
    }
    m.box(navy,x*2.51,.722,z*2.51,.54,.74,.36,a,-.32);
    m.plate(alloy,x*1.944+z*1.944,.806,z*1.944-x*1.944,1.68,1.24,.659,.72,a+Math.PI/4);
    m.box(team,x*2.34,1.557,z*2.34,2.38,.195,.128,a);
  }
  m.plate(zinc,0,1.485,0,4.91,.256,4.91,.94);
  m.plate(alloy,0,1.661,0,4.55,.119,4.55,.962);
  for (const i of signs) {
    m.box(team,i*1.707,1.74,0,.354,.064,2.85);
    for (let j=-2;j<=2;j++) m.box(gunmetal,i*1.713,1.79,j*.178-.707,.468,.067,.093);
  }
  m.tube(navy,0,1.803,0,1.41,.205,12,1.265);
  t.plate(black,0,2,-.14,1.95,.469,1.85,.79);
  t.plate(team,0,2.333,-.22,1.82,.246,1.42,.71);
  t.box(ice,0,2.473,-.206,.839,.052,.15);
  t.tube(gunmetal,0,gun.height,1.754,.158,2.408,9,.118,right);
  t.box(navy,0,gun.height,1.262,.469,.482,1.094);
  t.box(ice,0,gun.height+.247,1.33,.104,.047,.77);
  t.tube(zinc,0,gun.height,gun.forward-.237,.195,.467,8,.18,right);
  t.tube(black,0,gun.height,gun.forward,.118,.044,8,.118,right);
  t.shell(ice,.724,2.246,.558,.317,.268,.315);
}

// Gun tubes are instanced separately so only the firing side recoils.
export function antiTank(m: Kit, t: Kit, tube: Kit, faction: Faction, team: number) {
  const tech=faction==='ld', gun=mounts.bunker[faction];
  const trim=tech ? alloy : 0xab784c, hull=tech ? navy : 0x6e5243;
  m.plate(gunmetal,0,.213,0,8.62,.426,7.88,.93);
  m.plate(tech ? zinc : stone,0,.787,0,8.06,.828,7.26,.84);
  for (const s of signs) {
    if (tech) {
      m.plate(navy,s*3.291,1.146,0,1.12,.939,5.492,.685);
      m.box(team,s*3.293,1.644,0,.442,.086,4.177);
      for (let j=-3;j<=3;j++) m.box(ice,s*3.31,1.711,j*.46,.606,.061,.119);
    } else {
      for (let i=-3;i<=3;i++) for (let h=0;h<2;h++) {
        m.plate(h ? sand : 0x998262,s*3.45,1.23+h*.334,i*.781+h*.241,.739,.376,.78,.83,s*.054);
      }
      m.box(black,s*2.34,1.42,-2.384,.922,.67,1.29);
      m.box(team,s*2.34,1.785,-2.384,.872,.061,.326);
    }
    for (let j=-2;j<=2;j++) m.box(j%2 ? gunmetal : team,j*.712,1.237,s*2.927,.62,.11,.405,.16*s);
  }
  m.tube(black,0,1.302,0,2.719,.35,16);
  m.tube(hull,0,1.576,0,2.44,.368,16,2.298);
  for (let j=0;j<16;j++) {
    const a=j*Math.PI/8;
    m.box(j%4 ? trim : team,Math.sin(a)*2.49,1.58,Math.cos(a)*2.49,.69,.219,.296,a);
  }
  t.plate(hull,0,2.07,-.25,4.39,.864,3.49,.81);
  t.plate(trim,0,2.598,-.871,3.78,.542,1.82,.81);
  for (const s of signs) {
    const u=s*gun.offset;
    t.plate(gunmetal,u,gun.height,.781,1.148,.934,2.33,.892);
    t.tube(black,u,gun.height,1.89,.421,.52,10,.381,right);
    t.box(team,u,gun.height+.502,.926,.54,.102,1.62);
    t.plate(trim,1.815*s,2.389,-.382,.94,.81,2.417,.742,s*.112);
    for (let j=-2;j<=2;j++) t.box(black,1.654*s,2.893,j*.205-.897,.597,.085,.096);
  }
  t.tube(black,0,2.978,-.683,.603,.324,10,.527);
  t.box(tech ? ice : amber,0,3.082,-.205,.697,.145,.171);
  if (!tech) t.rod(gunmetal,1.58,2.536,-1.27,1.69,3.932,-1.453,.048,5,.021);
  const start=1.42, length=gun.forward-start;
  tube.tube(black,0,gun.height,start+length*.5,.213,length,10,.157,right);
  if (tech) {
    tube.plate(zinc,0,gun.height,2.928,.547,.441,1.965,.845);
    tube.box(ice,0,gun.height+.236,2.953,.134,.071,1.624);
    tube.plate(navy,0,gun.height,gun.forward-.368,.598,.527,.772,.89);
    tube.box(ice,0,gun.height+.278,gun.forward-.26,.394,.045,.135);
  } else {
    for (let i=0;i<5;i++) tube.tube(zinc,0,gun.height,2.43+i*.173,.264,.083,10,.264,right);
    tube.tube(trim,0,gun.height,gun.forward-.397,.298,.823,8,.282,right);
    for (let j=0;j<3;j++) tube.box(black,0,gun.height+.273,gun.forward-.239-j*.171,.351,.079,.093);
  }
  tube.tube(black,0,gun.height,gun.forward,.174,.048,9,.174,right);
}

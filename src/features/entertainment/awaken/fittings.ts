import { SPECS, type Kind, type Faction } from './arsenal';
import type { Kit } from './mesh';

const sides = [-1,1];
const dark = 0x17212c, rubber = 0x202730, zinc = 0xa8b3ad, ceramic = 0xd6e3e7;
const metal = 0x53636b, amber = 0xffb63d, aqua = 0x91fcff, red = 0xff4930;
const rad = Math.PI*.5;

// Deliberately break up the shoulder, waist and boot silhouettes. The
// helmet and sight remain legible at the minimum tactical zoom.
function kitbag(m:Kit,leg:Kit,k:Kind,tech:boolean,paint:number,armor:number) {
  const owl = k==='owl', helmet=tech?1.42:owl?1.37:1.31;
  const trim=tech?ceramic:0xafa17a;
  m.shell(owl?0x758555:tech?paint:armor,0,helmet,0,owl ? .59:.49,.33,.52,0,0,9);
  m.shell(tech?0x236d95:dark,0,helmet-.13,.213,.38,.165,.192);
  m.box(tech?aqua:amber,-.043,helmet-.099,.304,.19,.025,.022);
  m.box(tech?ceramic:paint,0,helmet+.164,.026,.091,.026,.263);
  for (const s of sides) {
    m.shell(metal,.224*s,helmet-.13,-.02,.104,.19,.183,0,0,6);
    m.shell(tech?ceramic:armor,s*(tech ? .34:.28),tech?1.13:1.01,.023,tech ? .27:.21,.23,.32,0,0,6);
    m.rod(trim,s*.18,1.07,.214,s*.115,.688,.231,.025,5);
    m.plate(tech?metal:0x706648,.162*s,.68,.213,.145,.17,.133,.88);
    m.box(trim,.162*s,.707,.284,.092,.026,.022);
    m.shell(rubber,s*.153,.889,.422,.158,.149,.22,0,0,6);
    if (k==='lynx'||k==='ares') m.tube(tech?paint:0x6e7141,s*.173,.909,-.32,.074,.396,7);
    if (owl) for (let j=0;j<3;j++)
      m.fin(j%2?0x5a693c:0x879255,.07*s,1.18-j*.09,-.18,s*(.4-j*.04),.41,.09,-.23,.047);
  }
  m.rod(dark,.219,helmet-.14,.01,.133,helmet-.257,.302,.018);
  m.tube(dark,0,helmet-.237,.24,.097,.094,8,.075,rad);
  leg.shell(tech?paint:armor,0,-.226,.091,.194,.192,.125,0,0,6);
  leg.box(metal,0,-.368,.108,.153,.046,.047);
  leg.plate(rubber,0,-.516,.048,.199,.065,.314);
  if (k==='vulcan') {
    for (const s of sides) m.rod(amber,s*.31,1.33,-.29,s*.438,.96,.27,.039);
  } else if (k==='scorpion'||k==='tyr') {
    m.tube(amber,0,1.12,-.474,.087,.513,7);
    m.tube(steelBlue,0,1.432,-.474,.087,.147,7,.021);
  } else {
    m.rod(dark,-.21,.69,-.337,-.21,1.31,-.357,.047);
    m.tube(trim,-.21,1.333,-.357,.059,.085,6);
  }
}

const steelBlue=0x58889a;
function runningGear(m:Kit,t:Kit,k:Kind,tech:boolean,paint:number) {
  if (k==='atlas') {
    for (const s of sides) {
      t.shell(ceramic,s*.96,2.55,-.08,.769,.31,1.1);
      for (let i=0;i<3;i++) t.tube(dark,s*.96+(i-1)*.159,2.069,.978,.071,.182,7,.065,rad);
      t.rod(aqua,s*.58,1.59,.63,s*.3,2.43,.63,.039);
    }
    return;
  }
  const scout=k==='coyote'||k==='heimdall', artillery=k==='apollo'||k==='mammoth';
  const aa=k==='porcupine'||k==='artemis';
  const w=scout ? .674:k==='mars'||k==='armadillo' ? .825:1;
  const d=k==='apollo'?1.47:scout ? .91:w<.9?1.08:1.24;
  const finish=tech?ceramic:0x927753;
  for (const s of sides) {
    // Drive sprockets, hub rings, segmented track guards, tow loops.
    const wheels = scout?3:5;
    for (let j=0;j<wheels;j++) {
      const z=(j/(wheels-1)-.5)*d*1.53;
      const x=s*(w+.04);
      m.tube(rubber,x,.314,z,scout ? .223:.175,.053,8,.165,0,rad);
      m.tube(j===0?paint:metal,x+s*.037,.314,z,.112,.07,7,.079,0,rad);
      if (!scout) m.box(j%2?metal:finish,w*s*.847,.739,z,.316,.058,.174);
    }
    m.rod(finish,s*w*.48,.582,d*.946,s*w*.62,.368,d,.045);
    m.shell(tech?aqua:amber,w*s*.681,.751,d*.918,.196,.105,.16,0,0,6);
    m.rod(metal,w*s*.51,.786,-d*.54,w*s*.51,.974,-d*.935,.085,7);
    m.tube(dark,w*s*.51,.992,-d*.935,.069,.032,7);
    if (artillery) {
      m.rod(metal,s*w*.86,.83,-.67,s*w*1.022,.25,-1.47,.069,7);
      m.box(rubber,s*w*1.022,.176,-1.47,.35,.13,.42);
    }
    if (aa) {
      t.rod(zinc,s*.855,1.192,-.23,s*.76,1.94,-.87,.048);
      t.tube(tech?aqua:amber,s*.76,1.976,-.85,.076,.096,6);
    }
  }
  if (k==='salamander') {
    for (const s of sides) t.rod(amber,.617*s,1.91,.31,.24*s,1.57,1.14,.054);
  }
  if (aa || artillery || k==='salamander') return;
  const h=scout?1.57:k==='zeus'?1.712:1.59;
  t.tube(dark,-.18,h,-.27,.241,.126,12,.225);
  t.tube(finish,-.18,h+.088,-.27,.202,.082,12);
  t.box(paint,-.18,h+.141,-.27,.054,.042,.309);
  t.rod(dark,.39,1.236,-.48,.436,h+.738,-.68,.027,5,.014);
  t.box(tech?aqua:red,.436,h+.73,-.68,.079,.063,.073);
  t.plate(dark,.275,h-.048,.122,.313,.144,.218);
  t.box(tech?aqua:amber,.275,h-.02,.228,.231,.062,.033);
  for (let j=0;j<3;j++) t.tube(metal,-.523,1.225+j*.109,.146,.053,.246,6,.047,rad-.46);
}

function flightGear(m:Kit,k:Kind,tech:boolean,paint:number) {
  const jet=SPECS[k].group===4, heavy=SPECS[k].qs===15;
  const trim=tech?ceramic:0xb1a182;
  const y=heavy?1.117:jet ? .833:.948, z=heavy?1.091:jet ? .622:.804;
  const span=heavy?2.23:jet?1.97:1.36;
  // Smoked canopy with curved glare strip, dividers and an IR ball.
  m.shell(0x16364c,0,y,z,heavy?1.347:jet ? .671:.917,heavy ? .849:.601,jet?1.555:1.249,0,.235,12);
  m.shell(steelBlue,-.112,y+.139,z+.127,heavy ? .886:.47,.321,.921,0,.28,8);
  m.rod(zinc,-.138,y+.305,z-.264,-.124,y+.261,z+.255,.021);
  m.shell(metal,0,.413,1.323,.347,.345,.424);
  m.tube(tech?aqua:amber,0,.407,1.516,.083,.109,9,.065,rad);
  for (const s of sides) {
    m.rod(trim,0,y+.264,z-.357,s*(heavy ? .57:.337),y-.046,z+.295,.028);
    // Cranked leading edge, navigation lights and underslung pylons.
    if (jet) {
      m.fin(trim,s*.31,.605,-.12,s*1.71,1.431,.27,tech ? .33:-.721,.089);
      m.fin(paint,s*.836,.666,tech ? .042:-.338,s*1.16,.325,.09,tech ? .269:-.552,.037);
      m.fin(metal,s*.313,.805,-1.083,s*.892,.567,.186,-.312,.081);
    } else {
      m.fin(trim,.39*s,.537,.098,s*(span-.38),.66,.227,-.138,.084);
      m.rod(metal,s*.24,.4,.188,s*.564,.127,-.583,.041);
    }
    m.shell(s>0?red:0x60ffb5,span*s,.692,tech&&jet ? .209:jet?-.815:-.101,.108,.121,.172,0,0,6);
    m.tube(rubber,s*span*.72,.337,-.039,.108,.941,7,.086,rad);
    m.tube(paint,s*span*.72,.337,.497,.111,.215,7,.01,rad);
    const nx=s*(tech ? .552:.357);
    m.tube(dark,nx,.667,-1.086,.211,.673,10,.247,rad);
    m.tube(tech?aqua:amber,nx,.667,-1.437,.149,.094,10,.175,rad);
    for (let j=0;j<3;j++) m.box(metal,nx,.88,-.766-j*.137,.278,.044,.072);
  }
}

function compound(m:Kit,t:Kit,k:Kind,tech:boolean,paint:number) {
  const r=SPECS[k].modelSize/2, trim=tech?ceramic:0xb1986a;
  const light=tech?aqua:amber;
  // Recessed maintenance panels, contrasting corner fasteners and spill
  // lights are repeated at the same scale on both factions' foundations.
  for (const s of sides) for (const j of sides) {
    const x=s*r*.764, z=j*r*.711;
    m.plate(dark,x,.363,z,.252*r,.146,.236*r);
    m.tube(zinc,x,.477,z,.051*r,.105,6);
    m.tube(light,x,.551,z,.032*r,.058,6);
  }
  if (k==='bunker'||k==='sam'||k==='tower') {
    const y=k==='tower'?1.71:1.29;
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      m.box(i%3?metal:paint,Math.sin(a)*1.037,y,Math.cos(a)*1.037,.329,.212,.188,a);
    }
    for (const s of sides) {
      t.rod(tech?ceramic:metal,s*.694,y+.041,-.37,s*.793,y+.72,.023,.068);
      if (k==='tower') {
        t.tube(dark,.47*s,2.506,1.58,.159,.54,9,.144,rad-.15);
        for (let j=0;j<3;j++) t.tube(zinc,.47*s,2.474+j*.024,1.429+j*.146,.164,.047,9,.163,rad-.15);
      } else if (k==='sam'||tech) {
        for (const j of sides) t.tube(light,.641*s+j*.19,k==='sam'?3.012:2.458,k==='sam' ? .816:1.163,.135,.341,7,.033,rad-(k==='sam' ? .76:.17));
      }
    }
    t.shell(tech?ceramic:metal,0,y+.912,-.346,.663,.327,.56);
    t.tube(light,0,y+.938,-.018,.098,.104,9,.071,rad);
    return;
  }
  if (k==='super') {
    for (let i=0;i<16;i++) {
      const a=i*Math.PI/8;
      m.box(i%2?paint:metal,Math.sin(a)*2.29,.831,Math.cos(a)*2.29,.616,.429,.328,a);
      if (tech) t.rod(ceramic,.22*Math.sin(a),2.727,0,1.954*Math.sin(a),3.5-.651*Math.cos(a),1.881*Math.cos(a),.042);
    }
    return;
  }
  if (k==='yard') {
    if (tech) for (const s of sides) {
      m.rod(metal,1.47*s,.882,-.641,1.25*s,2.443,.023,.109);
      m.rod(ceramic,1.228*s,2.381,.03,.67*s,2.68,.859,.127);
      m.tube(aqua,s*.684,2.54,.897,.103,.295,8,.063);
    } else {
      for (let i=0;i<5;i++) m.rod(amber,i%2 ? .235:-.235,1+i*.436,-.304,i%2?-.235:.235,1.436+i*.436,-.304,.055);
      t.rod(metal,0,4.36,0,1.841,3.819,0,.033);
      t.rod(metal,0,4.36,0,-1.252,3.794,0,.033);
    }
    return;
  }
  if (k==='runway'||k==='airfield') {
    for (const s of sides) {
      const x=s*r*.826;
      m.rod(metal,x,.352,r*.77,x,1.27,r*.77,.058);
      m.shell(light,x,1.358,r*.77,.198,.194,.198);
      for (let j=0;j<3;j++) m.box(trim,x*.79,.615,r*.65-.141*j,.531,.039,.071);
    }
    for (let j=-1;j<=1;j++) {
      m.tube(tech?metal:0x886344,j*.512,.761,-r*.839,.231,.836,9,.213);
      m.tube(paint,j*.512,.911,-r*.839,.244,.116,9);
      m.shell(trim,j*.512,1.151,-r*.839,.434,.196,.434);
    }
    return;
  }
  if (k==='hq') {
    for (const s of sides) {
      for (let j=-3;j<=3;j++) m.box(tech?ceramic:metal,j*.435,tech?3.64:3.84,tech?1.352*s:1.342*s-.28,.044,.449,.111);
      m.rod(tech?zinc:trim,s*2.111,3.392,-1,s*1.341,4.217,-.642,.071);
      t.rod(light,s*.579,4.481,0,0,5.571,.011,.035);
    }
    t.tube(light,0,5.596,0,.084,.16,7);
    return;
  }
  // Fabric ribs and external pipework versus recessed service conduits.
  const top=k==='factory'?2.58:2.08;
  if (k==='barracks'||k==='factory') {
    for (let i=-3;i<=3;i++) for (const sign of sides) {
      const z=i*r*.192;
      if (!tech) m.rod(i%2?0xb98b52:metal,0,top+.451,z,r*.799*sign,top-.039,z,.052);
      else m.rod(i%2?steelBlue:aqua,r*.334*sign,top+.231,z,r*.721*sign,top+.111,z,.048);
    }
  }
  for (const s of sides) {
    const x=s*r*.758;
    m.rod(metal,x,top-.04,r*.616,x,top+.188,r*.429,.086);
    m.rod(tech?light:trim,x,top+.187,r*.43,x,top+.187,-r*.414,.082);
    m.rod(metal,x,top+.188,-r*.429,x,top-.386,-r*.677,.086);
    m.box(dark,x*.62,top-.124,r*.811,.146,.247,.122);
    m.box(light,x*.62,top-.129,r*.871,.084,.156,.043);
    if (k==='special') {
      m.tube(metal,x,1.496,-.576,.313,2.331,10,.317);
      m.shell(tech?ceramic:trim,x,2.637,-.576,.621,.35,.621);
      for (let j=0;j<3;j++) m.tube(paint,x,1.37+j*.527,-.576,.336,.116,10);
    }
  }
}

export function fittings(m:Kit,t:Kit,k:Kind,faction:Faction,paint:number,armor:number) {
  const s=SPECS[k], tech=faction==='ld';
  if (s.size) compound(m,t,k,tech,paint);
  else if (s.group===0) kitbag(m,t,k,tech,paint,armor);
  else if (s.air) flightGear(m,k,tech,paint);
  else runningGear(m,t,k,tech,paint);
}

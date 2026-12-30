import React, { useId } from 'react';
import { gradesOf, type Rank } from './career';

// The badge of a rank. There is one emblem, and every title keeps all of the
// one before and adds a single part to it. A lieutenant gathers three Vs and a
// spearhead. A field officer's Vs spread into wings one after the other, then
// the spearhead turns out to be the point of a sword. Generals earn the laurel
// and the stars above. No part ever changes its size or its place, so that the
// eye finds the old badge again in the new one. The colour only changes from
// one class to the next; small stars count the grades.
type Tone = readonly [light: string, plate: string, deep: string];
const TONES: readonly Tone[] = [['#7f9a6c','#435c3a','#1a2818'], ['#5b8fd0','#234f8c','#0b2044'], ['#5d6670','#252b33','#07090c'], ['#ffe6a6','#c98f2e','#4d2c06']];
// Edge, lit side, shaded side and foot of the metal.
const METALS = [['#ffffff','#e3eaee','#93a2ac','#6b7a85'],['#ffffff','#e9eef6','#a3b1c6','#76859c'],['#fffbe2','#ffdb7e','#d09331','#9a661b'],['#ffffff','#fff8e6','#d3b98c','#94703a']] as const;
// Company officers, field officers, generals, the commander in chief.
export const classOf = (title: number) => title < 4 ? 0 : title < 8 ? 1 : title < 12 ? 2 : 3;

type Points = readonly (readonly [number, number])[];
const shape = (p: Points) => 'M' + p.map(([x,y]) => x+' '+y).join('L') + 'z';
// Everything is drawn as its left half; the right one is its mirror image in the shade.
const FLIP = 'matrix(-1 0 0 1 64 0)';
// The Vs from the top one down: where each comes to its point, how far its arms
// reach, and how far they do once they have become wings.
const V: readonly (readonly [y: number, arm: number, wing: number])[] = [[28,13,24.500], [34.300,10.800,19.300], [40.600,8.600,14.100]];
const SLOPE = .6, THICK = 4.600;
const vee = ([y,arm]: (typeof V)[number]): Points => [[32,y],[32-arm,y-arm*SLOPE],[32-arm,y-arm*SLOPE+THICK],[32,y+THICK]];
const wing = ([y,,far]: (typeof V)[number]): Points => [[32,y],[32-far,y-far*(SLOPE+.080)],[32-far+3.800,y-far*(SLOPE+.080)+THICK+2],[32,y+THICK]];
// Leaves along an arc from the foot of the badge to its sides.
const leaf = (i: number) => {
  const a = .32+i*.29, r = 20.500, x = 32-Math.sin(a)*r, y = 29.500+Math.cos(a)*r;
  return `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(180+a*180/Math.PI+8).toFixed(1)}) scale(${(.92-i*.03).toFixed(2)})`;
};
const LEAF = 'M0 0L3-3.100L10.200-1.200L5.400 2z';
const ray = (deg: number, from: number, to: number, w: number) => <path key={deg} d={`M${32-w} ${28-from}L32 ${28-to}L${32+w} ${28-from}z`} transform={`rotate(${deg} 32 28)`}/>;
const star = (r: number) => 'M'+Array.from({ length:10 },(_,i) => { const a = Math.PI*i/5, k = i%2 ? r*.42 : r; return (Math.sin(a)*k).toFixed(2)+' '+(-Math.cos(a)*k).toFixed(2); }).join('L')+'z';
const STAR = star(3.1);

type Build = { vees: number; spear?: boolean; wings?: number; sword?: boolean; leaves?: number; crown?: 1 | 3; burst?: boolean };
const KEPT = { vees:3, spear:true };
const BUILDS: readonly Build[] = [
  { vees:1 }, { vees:2 }, { vees:3 }, KEPT,
  { ...KEPT, wings:1 }, { ...KEPT, wings:2 }, { ...KEPT, wings:3 }, { ...KEPT, wings:3, sword:true },
  { ...KEPT, wings:3, sword:true, leaves:3 }, { ...KEPT, wings:3, sword:true, leaves:6 }, { ...KEPT, wings:3, sword:true, leaves:6, crown:1 },
  { ...KEPT, wings:3, sword:true, leaves:6, crown:3 }, { ...KEPT, wings:3, sword:true, leaves:6, crown:3, burst:true },
];

export function Insignia({ rank, size = 44 }: { rank: Rank; size?: number }) {
  const id = useId().replace(/:/g,''), {title,grade} = rank, kind = classOf(title), [light,plate,deep] = TONES[kind], [edge,lit,shade,foot] = METALS[kind], stars = gradesOf(title) > 1 ? grade : 0, b = BUILDS[title];
  const both = (p: Points | string, key?: number, l = `url(#${id}l)`, r = `url(#${id}r)`) => {
    const d = typeof p === 'string' ? p : shape(p);
    return <g key={key}><path d={d} fill={l}/><path d={d} fill={r} transform={FLIP}/></g>;
  };
  // A dark seam keeps the parts apart, however small the badge is shown.
  const seam = { stroke:deep, strokeWidth:1.2, strokeLinejoin:'miter', paintOrder:'stroke' } as const;
  return <svg className="aw-insignia" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={'Huy hiệu ' + rank.name}>
    <defs>
      <linearGradient id={id+'p'} x1="0" y1="0" x2="0" y2="1"><stop stopColor={light}/><stop offset=".5" stopColor={plate}/><stop offset="1" stopColor={deep}/></linearGradient>
      <linearGradient id={id+'e'} x1="0" y1="0" x2="1" y2="1"><stop stopColor={edge}/><stop offset=".45" stopColor={shade}/><stop offset="1" stopColor={foot}/></linearGradient>
      <linearGradient id={id+'l'} gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="50"><stop stopColor={edge}/><stop offset="1" stopColor={lit}/></linearGradient>
      <linearGradient id={id+'r'} gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="50"><stop stopColor={lit}/><stop offset="1" stopColor={shade}/></linearGradient>
    </defs>
    <path d="M9 1.500h46l7.500 7.500v46l-7.500 7.500H9L1.500 55V9z" fill={`url(#${id}e)`}/>
    <path d="M9.700 3.400h44.600l6.300 6.300v44.600l-6.300 6.300H9.700l-6.300-6.300V9.700z" fill={deep}/>
    <path d="M10.300 4.700h43.400l5.600 5.600v43.400l-5.600 5.600H10.300l-5.600-5.600V10.300z" fill={`url(#${id}p)`}/>
    {b.burst && <g fill={light} opacity=".9">{Array.from({ length:24 },(_,i) => ray(i*15,10,i%2 ? 21 : 25.500,1.500))}</g>}
    <g {...seam}>
      {b.leaves && Array.from({ length:b.leaves },(_,i) => <g key={i}><path d={LEAF} fill={`url(#${id}l)`} transform={leaf(i)}/><g transform={FLIP}><path d={LEAF} fill={`url(#${id}r)`} transform={leaf(i)}/></g></g>)}
      {b.sword && both([[32,41],[30.300,42],[30.300,46],[28.700,47.600],[32,50.500]])}
      {b.spear && both([[32,12.800],[27.900,19.500],[28.500,b.sword ? 27 : 23.500],[32,b.sword ? 32 : 27.500]])}
      {V.slice(0,b.vees).map((v,i) => both(i < (b.wings ?? 0) ? wing(v) : vee(v),i)).reverse()}
      {b.crown && (b.crown > 1 ? [-1,1,0] : [0]).map(n => <path key={n} d={star(n ? 3 : 4)} fill={`url(#${id}l)`} transform={`translate(${32+n*9} ${n ? 12 : 8.800})`}/>)}
    </g>
    {stars > 0 && <g fill={edge} stroke={deep} strokeWidth="1.1" paintOrder="stroke" strokeLinejoin="round">
      {Array.from({ length:stars },(_,i) => <path key={i} d={STAR} transform={`translate(${32+(i-(stars-1)/2)*8.600} 54.600)`}/>)}</g>}
  </svg>;
}

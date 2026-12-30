import React from 'react';
import { Axe, Bomb, Castle, Crosshair, Crown, HeartHandshake, Package, Radiation, Route, ShieldHalf, ShieldPlus, Skull, Swords, Target, Truck } from 'lucide-react';
import type { Kind } from './arsenal';
import type { GoalType } from './campaign';

type Props = { size?: number };
const frame = (size: number) => ({ width: size, height: size, viewBox: '0 0 32 32', 'aria-hidden': true } as const);

export const Ingot = ({ size = 18 }: Props) => <svg {...frame(size)}>
  <path d="m16 2 13 7v14l-13 7L3 23V9Z" fill="#8a5a12"/>
  <path d="m16 2 13 7-13 7L3 9Z" fill="#ffe391"/>
  <path d="M3 9l13 7v14L3 23Z" fill="#f4b63f"/>
  <path d="M29 9l-13 7v14l13-7Z" fill="#d08a20"/>
  <path d="m10 5.3 13 7v5l-3 1.6v-5L7 7Z" fill="#fff5cf" opacity=".85"/>
</svg>;
export const Force = ({ size = 18 }: Props) => <svg {...frame(size)}>
  <path d="M3 30c.6-6.6 5.6-10 13-10s12.4 3.4 13 10Z" fill="#ff9a3c" stroke="#7a3806" strokeWidth="1.4" strokeLinejoin="round"/>
  <path d="M9.8 13h12.4c0 5.4-2.4 8.6-6.2 8.6S9.8 18.4 9.8 13Z" fill="#ffd9a0" stroke="#7a3806" strokeWidth="1.4"/>
  <path d="M5.6 14.6C5.6 7 9.6 2.2 16 2.2S26.4 7 26.4 14.6c-3-1.5-6.5-2.2-10.4-2.2s-7.4.7-10.4 2.2Z" fill="#ff9a3c" stroke="#7a3806" strokeWidth="1.4" strokeLinejoin="round"/>
  <path d="M9.6 9.2c1-2.8 3-4.3 5.8-4.6" fill="none" stroke="#ffe3b8" strokeWidth="1.8" strokeLinecap="round"/>
</svg>;
export const Bolt = ({ size = 18 }: Props) => <svg {...frame(size)}>
  <path d="M18.6 1.8 5 18.4h8.4L10.8 30 26.6 12.6h-9.2Z" fill="#ffe24a" stroke="#6b4a00" strokeWidth="1.8" strokeLinejoin="round"/>
  <path d="M17 5.6 9 15.6h4" fill="none" stroke="#fffbd2" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
</svg>;
export const Dial = ({ size = 18 }: Props) => <svg {...frame(size)} fill="none" strokeLinecap="round">
  <circle cx="16" cy="16" r="12.5" fill="#0d3a40" stroke="#4fe3d0" strokeWidth="3"/>
  <path d="M16 9v7l5 3.5" stroke="#c9fff6" strokeWidth="2.6"/>
</svg>;
// Orders on a clipboard, the first of them ticked off.
export const Orders = ({ size = 20 }: Props) => <svg {...frame(size)} strokeLinejoin="round" strokeLinecap="round">
  <rect x="4.5" y="5" width="23" height="24.500" rx="3.500" fill="#8a5a12" stroke="#5b390a" strokeWidth="1.4"/>
  <path d="M8 9h16v17H8Z" fill="#fff3d0"/><path d="M11 3.500h10v5H11Z" fill="#dfe6ea" stroke="#5d6a72" strokeWidth="1.4"/>
  <path d="m9.800 14 1.700 1.800 3-3.600" fill="none" stroke="#1f9d55" strokeWidth="2.300"/>
  <path d="M17 14.500h5M17 21h5" stroke="#8a6a34" strokeWidth="2.200"/><path d="M10 21h3.500" stroke="#d6532f" strokeWidth="2.600"/>
</svg>;
export const Crane = ({ size = 34 }: Props) => <svg {...frame(size)} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
  <path d="M10 29V7m5 22V7M10 12l5 5m0-5-5 5m0 0 5 6m0-6-5 6"/>
  <path d="M3 7h26M12.5 7V3l12 4M12.5 3 5 7M25 7v7"/>
  <path d="M21.5 14h7v6h-7Z" fill="currentColor"/>
  <path d="M6 29h13"/>
</svg>;
export const Dozer = ({ size = 24 }: Props) => <svg {...frame(size)} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
  <path d="M9 18V7h8l3 8h5v5"/><path d="M12.5 11h3l1.5 4h-4.5Z" fill="currentColor" stroke="none"/>
  <rect x="7" y="20" width="19" height="8" rx="4"/><path d="M12 24h.01m4.5 0h.01m4.5 0h.01"/><path d="M4 14c-2 5-2 9 0 14M4 21h3"/>
</svg>;
export const Rally = ({ size = 24 }: Props) => <svg {...frame(size)}>
  <path d="M8 29V4" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/>
  <path d="M9 4.5c6-3 9 3 17 0v12c-8 3-11-3-17 0Z" fill="currentColor"/>
  <path d="M4 29h9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/>
</svg>;
export const Rise = ({ size = 24 }: Props) => <svg {...frame(size)} fill="currentColor">
  <path d="M16 2 28 14h-7v5H11v-5H4Z"/><path d="M11 22h10v3H11Zm0 5h10v3H11Z" opacity=".75"/>
</svg>;

// The quick upgrade: one bold green arrow.
export const Uplift = ({ size = 34 }: Props) => <svg {...frame(size)}>
  <path d="M16 2.5 29 16.5h-7.2V29H10.2V16.5H3Z" fill="#37d67a" stroke="#0c3b21" strokeWidth="2" strokeLinejoin="round"/>
  <path d="M16 6 23.6 14.4H19.8V27H16Z" fill="#8df5b4" opacity=".75"/>
</svg>;

// An anti-tank mine seen from the side, with its fuse lit.
// A bundle of sticks with a burning cord.
const Satchel = ({ size = 34 }: Props) => <svg {...frame(size)}>
  <path d="M5 13h22v14H5Z" fill="#5a6636"/><path d="M5 20h22M10.5 13v14M16 13v14M21.5 13v14" stroke="#3a4322" strokeWidth="1.5"/>
  <path d="M5 13h22v2.500H5Z" fill="#8b9a5b"/><path d="M8 12.500v15M24 12.500v15" stroke="#d9b46a" strokeWidth="2.4"/>
  <path d="M16 13V9.500c0-3 5-1.5 5.5-5" fill="none" stroke="#e8dcb4" strokeWidth="2" strokeLinecap="round"/>
  <circle cx="22" cy="4" r="2.6" fill="#ff7a35"/><circle cx="22" cy="4" r="1.2" fill="#fff0b8"/>
</svg>;
// Plastic explosive with its timer.
const Brick = ({ size = 34 }: Props) => <svg {...frame(size)}>
  <path d="M4 11h11v17H4ZM17 11h11v17H17Z" fill="#d8d0b4"/><path d="M4 11h11v3H4ZM17 11h11v3H17Z" fill="#f1ebd6"/>
  <path d="M4 17.500h24M4 25h24" stroke="#33404b" strokeWidth="2.2"/>
  <rect x="9" y="5" width="14" height="10" rx="2" fill="#22303b" stroke="#6b7f90"/><path d="M11.5 8h9v4h-9Z" fill="#0b1720"/>
  <path d="M13 10h2m1.5 0h2.5" stroke="#ff5b3c" strokeWidth="2.2"/><path d="M11 15v4m10-4v4" stroke="#3d8bff" strokeWidth="1.8"/>
</svg>;
// A horned mine on the water.
const Horned = ({ size = 34 }: Props) => <svg {...frame(size)}>
  <path d="M16 5V2M8.5 7.5 6.5 5M23.5 7.500l2-2.500M5.5 14H2.500M26.5 14h3" stroke="#ffcf6b" strokeWidth="2.6" strokeLinecap="round"/>
  <circle cx="16" cy="15" r="10.5" fill="#59656b"/><path d="M7.5 9.500a10.5 10.5 0 0 1 17 0Z" fill="#87959c"/>
  <path d="M5.6 14.500h20.800v3H5.600Z" fill="#c23a2a"/>
  <path d="M1 23c2.5-2 5-2 7.5 0s5 2 7.5 0 5-2 7.5 0 5 2 7.5 0v7H1Z" fill="#2f86b5"/>
  <path d="M1 23c2.5-2 5-2 7.5 0s5 2 7.5 0 5-2 7.5 0 5 2 7.5 0" fill="none" stroke="#bfe9ff" strokeWidth="1.6"/>
</svg>;
export const ChargeIcon = ({ kind, size }: Props & { kind: Kind }) => kind === 'cb90' ? <Horned size={size}/> : kind === 'seal' ? <Brick size={size}/> : <Satchel size={size}/>;

const goals = { raze: Castle, storm: Swords, hold: Crosshair, survive: ShieldHalf, trek: Route, hunt: Radiation, supply: Package,
  strike: Bomb, rescue: HeartHandshake, slay: Skull, escort: Truck, ambush: Axe, guard: ShieldPlus, toll: Target, final: Crown };
export function GoalIcon({ type, size = 20 }: Props & { type: GoalType }) {
  const Icon = goals[type];
  return <Icon size={size}/>;
}

// Enlisting: a helmeted soldier with a plus at the shoulder.
export const Enlist = ({ size = 34 }: Props) => <svg {...frame(size)}>
  <path d="M3 29c0-6 3.6-9.4 9.4-9.4S21.8 23 21.8 29Z" fill="#6fb6ff" stroke="#0e2c4a" strokeWidth="1.8" strokeLinejoin="round"/>
  <path d="M7.4 12.600h10v2.800a5 5 0 0 1-10 0Z" fill="#ffd9b0" stroke="#0e2c4a" strokeWidth="1.5"/>
  <path d="M4.6 12.800C4.6 7.2 8 4 12.4 4s7.8 3.2 7.8 8.800Z" fill="#a9d6ff" stroke="#0e2c4a" strokeWidth="1.8" strokeLinejoin="round"/>
  <path d="M25 3.500v11M19.5 9h11" stroke="#0e2c4a" strokeWidth="6.4" strokeLinecap="round"/>
  <path d="M25 3.500v11M19.5 9h11" stroke="#ffd76a" strokeWidth="3.4" strokeLinecap="round"/>
</svg>;

// The arms of the service, seen from the side and all facing right.
const arm = (size: number) => ({ ...frame(size), fill: 'currentColor' } as const);
export const Everyone = ({ size = 24 }: Props) => <svg {...arm(size)}>
  <circle cx="16" cy="9.5" r="4.7"/><path d="M7.5 27c0-6.5 3.3-10 8.5-10s8.5 3.5 8.5 10Z"/>
  <path d="M8.6 7.200a3.7 3.7 0 1 0 .2 7.3 7.6 7.6 0 0 1-.2-7.300ZM8.3 16.600C4.2 16.9 1.8 19.8 1.8 25h3.600c.1-3.4 1.1-6.3 2.9-8.400ZM23.4 7.200a3.7 3.7 0 1 1-.2 7.3 7.6 7.6 0 0 0 .2-7.300ZM23.7 16.600c4.1.3 6.5 3.2 6.5 8.400h-3.600c-.1-3.4-1.1-6.3-2.9-8.400Z" opacity=".7"/>
</svg>;
export const Foot = ({ size = 24 }: Props) => <svg {...arm(size)}>
  <path d="M9.5 7.800a5 5 0 0 1 10 0h1.300v1.700H8.600V7.800Z"/><path d="M10.8 10.600h7.400a3.7 3.7 0 0 1-7.4 0Z" opacity=".75"/>
  <path d="M8 16.500c0-1 .8-1.7 1.8-1.700h9.400l9.3-2.7.7 2.3-6 1.8-.4 3.3-3.3 1v3l2.8 7.300h-4.400l-3.4-6.2-2.6 6.200H7.500L10 23Z"/>
</svg>;
export const Panzer = ({ size = 24 }: Props) => <svg {...arm(size)}>
  <path d="M8.5 8.500h9l2 2.300H31v2.400H19.800l-1 2.600H6.600Z"/><path d="M3.5 16.800h23.800l1.5 3.200H2.200Z" opacity=".8"/>
  <path fillRule="evenodd" d="M5.6 20.800h20.300a3.6 3.6 0 0 1 0 7.200H5.600a3.6 3.6 0 0 1 0-7.200Zm.6 2.400a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.400Zm4.9 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.400Zm4.9 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.400Zm4.9 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.400Zm4.7 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.400Z"/>
</svg>;
export const Lancer = ({ size = 24 }: Props) => <svg {...arm(size)}>
  <path d="M3.200 17.300 21.600 5.100l5.500-1.300-2.900 4.900L9.200 18.700H4.100Z"/><path d="M24.200 13.500h3.300l3 3.900v4.300H1.500v-2.300h22.700Zm1.600 1.600v2.500h3.200l-1.900-2.500Z" fillRule="evenodd" opacity=".85"/>
  <path fillRule="evenodd" d="M6 21.500a3.300 3.300 0 1 1 0 6.600 3.300 3.300 0 0 1 0-6.600Zm0 2.200a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200Zm8-2.200a3.300 3.300 0 1 1 0 6.600 3.300 3.300 0 0 1 0-6.600Zm0 2.200a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200Zm12-2.200a3.300 3.300 0 1 1 0 6.600 3.300 3.300 0 0 1 0-6.600Zm0 2.200a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200Z"/>
</svg>;
export const Chopper = ({ size = 24 }: Props) => <svg {...arm(size)}>
  <path d="M7 5.200h23v2H19.800v2.500h-2.600V7.200H7Z"/><path d="M1.5 8.300h2.600l1.7 3.500h7.400c1.4-1.4 3.4-2.1 6-2.1 6 0 10.3 4.2 10.3 8.2 0 2.3-1.7 3.7-4.5 3.700h-8.300c-2.7 0-4.5-1.7-5.3-4.300L3.8 14Z"/>
  <path d="M21.5 12.200c3 .2 5 1.9 5.6 4.200h-5.600Z" fill="#0b1317" opacity=".65"/><path d="M12.5 25.500h15.800l1.2-1.3 1.3 1.1-1.7 2.200H12.500ZM16 21h2v5h-2Zm7.5 0h2v5h-2Z" opacity=".8"/>
</svg>;
export const Fighter = ({ size = 24 }: Props) => <svg {...arm(size)}>
  <path d="M16 1.500c1.3 2 2 4.6 2 8l.5 3.200L30 21v3l-11.3-2.6-.6 4.2 4 2.700v2.200L16 29.200l-6.1 1.300v-2.200l4-2.7-.6-4.200L2 24v-3l11.5-8.3.5-3.200c0-3.4.7-6 2-8Z"/>
  <path d="M16 6.500c.6 1 .9 2.3.9 4H15.100c0-1.7.3-3 .9-4Z" fill="#0b1317" opacity=".6"/>
</svg>;
export const Frigate = ({ size = 24 }: Props) => <svg {...arm(size)}>
  <path d="M14.5 2.500h2V8h3.300v4.500h3.700V17H8.500v-4.500h3V8h3Z" opacity=".85"/><path d="M23.5 13.500h6v1.800h-6Z"/>
  <path d="M1.5 18.500h29l-3.7 7.500H5.700Z"/><path d="M2 28c2.3 0 2.3 1.5 4.7 1.500S9 28 11.3 28s2.4 1.5 4.7 1.500S18.3 28 20.7 28s2.3 1.5 4.6 1.500S27.7 28 30 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".7"/>
</svg>;
// The lid is a part of its own, so it can fly open.
export const Bin = ({ size = 34 }: Props) => <svg {...frame(size)} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
  <path d="M6.5 11.5 8.3 27a2.5 2.5 0 0 0 2.5 2.200h10.400a2.5 2.5 0 0 0 2.5-2.200l1.8-15.500Z" fill="currentColor" fillOpacity=".22"/>
  <path d="M12.7 16l.6 8.500M16 16v8.500M19.3 16l-.6 8.5"/>
  <g className="aw-lid"><path d="M4.5 8.300h23M12 8V5.200c0-.9.7-1.6 1.6-1.600h4.800c.9 0 1.6.7 1.6 1.600V8"/></g>
</svg>;

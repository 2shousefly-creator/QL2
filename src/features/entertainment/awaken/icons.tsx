import React from 'react';
import { Castle, Crosshair, Package, Radiation, Route, ShieldHalf, Swords } from 'lucide-react';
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
  <path d="m16 2 4.3 9 9.7 1.2-7.2 6.7 1.9 9.6L16 23.7l-8.7 4.8 1.9-9.6L2 12.2 11.7 11Z" fill="#ff9a3c" stroke="#7a3806" strokeWidth="1.4" strokeLinejoin="round"/>
  <path d="m16 6.5 2.9 6.2 6 .8-9 3Z" fill="#ffd9a0"/>
</svg>;
export const Dial = ({ size = 18 }: Props) => <svg {...frame(size)} fill="none" strokeLinecap="round">
  <circle cx="16" cy="16" r="12.5" fill="#0d3a40" stroke="#4fe3d0" strokeWidth="3"/>
  <path d="M16 9v7l5 3.5" stroke="#c9fff6" strokeWidth="2.6"/>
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
export const Charge = ({ size = 34 }: Props) => <svg {...frame(size)}>
  <path d="M4 22c0-4 5.4-7 12-7s12 3 12 7v3c0 1.7-5.4 3-12 3S4 26.7 4 25Z" fill="#4e5a35"/>
  <ellipse cx="16" cy="21.4" rx="12" ry="5.4" fill="#8b9a5b"/>
  <ellipse cx="16" cy="20.6" rx="6.4" ry="2.9" fill="#59663b"/>
  <path d="M13 15h6v5.4c0 1-6 1-6 0Z" fill="#30382a"/><ellipse cx="16" cy="15" rx="3" ry="1.4" fill="#ff5b3c"/>
  <path d="M16 11V4m-6.4 8.4L6 7.8m16.4 4.6L26 7.8" stroke="#ffcf6b" strokeWidth="2.6" strokeLinecap="round"/>
  <path d="M6.6 23.4v2.6m4-1.2v2.9m10.8-2.9v2.9m4-4.3v2.6" stroke="#2c331f" strokeWidth="1.6" strokeLinecap="round"/>
</svg>;

const goals = { raze: Castle, storm: Swords, hold: Crosshair, survive: ShieldHalf, trek: Route, hunt: Radiation, supply: Package };
export function GoalIcon({ type, size = 20 }: Props & { type: GoalType }) {
  const Icon = goals[type];
  return <Icon size={size}/>;
}

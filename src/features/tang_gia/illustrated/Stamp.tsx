import React, { useLayoutEffect, useRef } from 'react';
import { Brush, cream, jade, red, glint, gold, ink } from './brush';
import type { Look } from '../cozy/companions';
import { companion, person, workerLook } from './characters';
import { fowl } from './flock';
import { harvest } from './produce';
import type { AnimalTypeId, CropId } from '../farmTypes';

type Subject =
  | { kind: 'portrait'; look?: Look; rank?: number }
  | { kind: 'pet'; id: number; gear: number; season: string }
  | { kind: 'crop'; id: CropId; seed: boolean }
  | { kind: 'animal'; id: AnimalTypeId }
  | { kind: 'item'; id: string };
function miniature(b: Brush, s: Subject) {
  if (s.kind === 'portrait') {
    b.at(
      0,
      30,
      () =>
        person(
          b,
          s.look ?? workerLook,
          s.rank ?? 0,
          false,
          0,
          { angle: 0.05, pose: 'idle', happy: true, speed: 0 },
          !s.look,
        ),
      0.78,
    );
  } else if (s.kind === 'pet') {
    b.at(
      0,
      20,
      () => companion(b, s.id, s.gear, s.season, 1, { angle: 0.38, pose: 'idle', happy: true, speed: 0 }),
      0.94,
    );
  } else if (s.kind === 'animal') {
    b.at(0, 15, () => fowl(b, s.id, 'idle', 0), 1.05);
  } else if (s.kind === 'crop') {
    if (s.seed) {
      b.box(-16, -21, 32, 42, 4, cream, ink, 2);
      b.box(-16, -21, 32, 8, 2, jade, ink, 1.5);
      b.box(-16, 14, 32, 7, 2, jade, ink, 1.5);
      for (let i = -1; i <= 1; i++) b.oval(i * 6, -17, 1.6, 1.6, glint);
    }
    b.at(0, s.id === 'carrot' || s.id === 'pineapple' ? 4 : 1, () => harvest(b, s.id), s.seed ? 1 : 1.6);
  } else if (s.id === 'store') {
    b.box(-17, -11, 34, 31, 2, cream, ink);
    b.box(-9, 1, 18, 19, 2, jade, ink);
    for (let i = 0; i < 5; i++) b.box(-20 + 8 * i, -15, 8, 15, 4, i % 2 ? glint : red, ink, 1.5);
  } else if (s.id === 'basket') {
    b.oval(0, -4, 14, 15, null, ink, 6);
    b.oval(0, -4, 14, 15, null, gold, 3);
    b.box(-19, -3, 38, 22, 5, '#d59451', ink, 2);
    b.plank(-21, -6, 42, 7);
    for (let i = -2; i < 3; i++) b.line(i * 7, 4, i * 7, 16, cream, 1.6);
  } else if (s.id.endsWith('_egg')) {
    b.path('M0 -21C-12 -21 -25 18 0 18C25 18 12 -21 0 -21Z', b.wash(-21, 39, glint, cream, '#d09155'), ink, 2);
    b.oval(-5, -6, 3, 5, glint, undefined, 1, 0.32);
  } else {
    const feed = s.id.startsWith('feed'),
      f =
        s.id.includes('super') || s.id.includes('premium')
          ? '#a368ae'
          : s.id.includes('growth')
            ? '#4199b6'
            : feed
              ? '#dfa443'
              : jade;
    b.path('M-10 -22H10L7 -13Q23 5 16 17Q0 23 -16 17Q-23 5 -7 -13Z', cream, ink, 2);
    b.line(-9, -13, 9, -13, f, 4);
    b.box(-16, -6, 32, 21, 5, f, ink, 1.5);
    if (feed) for (const i of [-1, 0, 1]) b.leaf(i * 3, 12, 7, 16, i * 0.42, gold);
    else {
      b.leaf(0, 11, 12, 18, 0.64, glint, false);
      b.leaf(0, 11, 10, 13, -0.72, '#c2eb79', false);
    }
  }
}
export function Stamp({ subject, className }: { subject: Subject; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(subject);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(3, 0, 0, 3, 84, 84);
    ctx.clearRect(-28, -28, 56, 56);
    miniature(new Brush(ctx), subject);
  }, [key]);
  return <canvas aria-hidden="true" ref={ref} width={168} height={168} className={className} />;
}

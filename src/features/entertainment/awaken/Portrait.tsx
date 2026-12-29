import React from 'react';
import { WARHEAD, nameOf, type Faction, type Kind } from './arsenal';
import { cutout, portraitStyle, roundStyle } from './portraits';

export function Portrait({ kind, faction = 'kc', neutral = false, bare = false }: { kind: Kind; faction?: Faction; neutral?: boolean; bare?: boolean }) {
  return <span className="aw-portrait" role="img" aria-label={nameOf(kind,faction)}
    style={bare ? cutout(kind,faction) : portraitStyle(kind,faction,neutral)} />;
}

export function Round({ faction, bare = false }: { faction: Faction; bare?: boolean }) {
  return <span className="aw-portrait" role="img" aria-label={WARHEAD.name[faction]} style={roundStyle(faction,bare)} />;
}

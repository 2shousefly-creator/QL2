import React from 'react';
import { nameOf, type Faction, type Kind } from './arsenal';
import { cutout, portraitStyle } from './portraits';

export function Portrait({ kind, faction = 'kc', neutral = false, bare = false }: { kind: Kind; faction?: Faction; neutral?: boolean; bare?: boolean }) {
  return <span className="aw-portrait" role="img" aria-label={nameOf(kind,faction)}
    style={bare ? cutout(kind,faction) : portraitStyle(kind,faction,neutral)} />;
}

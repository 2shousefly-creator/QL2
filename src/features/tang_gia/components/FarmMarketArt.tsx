import React from 'react';
import { Stamp } from '../illustrated/Stamp';
import type { AnimalTypeId, CropId } from '../farmTypes';
import { PROP_NAMES } from '../mobile/FarmArtRegistry';

// Accept existing inventory keys without loading a second set of crop and poultry images.
export function FarmMarketArt({
  art,
  enabled,
  children,
}: {
  art: string;
  enabled: boolean;
  children?: React.ReactNode;
}) {
  if (!enabled) return <>{children}</>;
  const [sheet, frame = '0,0'] = art.split('#frame=');
  const [column, row] = frame.split(',').map(Number);
  const key = sheet.slice(sheet.lastIndexOf('/') + 1).split('.')[0];
  const props = { className: 'farm-market-art' };
  if (key.startsWith('crop-'))
    return <Stamp {...props} subject={{ kind: 'crop', id: key.slice(5) as CropId, seed: column <= 1 }} />;
  if (key.startsWith('animal-'))
    return <Stamp {...props} subject={{ kind: 'animal', id: key.slice(7) as AnimalTypeId }} />;
  return (
    <Stamp
      {...props}
      subject={{ kind: 'item', id: key === 'props' ? PROP_NAMES[row * 8 + column] : key.slice(5) }}
    />
  );
}

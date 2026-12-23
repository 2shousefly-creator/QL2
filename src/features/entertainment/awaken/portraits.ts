import { BUILDINGS, TROOPS, type Base, type Kind, type Unit } from './arsenal';

export const TROOP_ART = '/games/awaken/troops.webp';
const BASE_ART = '/games/awaken/structures.webp';

export function portraitStyle(kind: Kind) {
  let i = TROOPS.indexOf(kind as Unit);
  const sheet = i < 0 ? BASE_ART : TROOP_ART;
  if (i < 0) i = BUILDINGS.indexOf(kind as Base);
  return { backgroundImage: 'url(' + sheet + ')', backgroundSize: '400% 200%',
    backgroundPosition: (i % 4) * 100 / 3 + '% ' + (i < 4 ? 0 : 100) + '%' };
}

export function drawPortrait(ctx: CanvasRenderingContext2D, image: HTMLImageElement, kind: Unit, x: number, y: number, size: number) {
  const i = TROOPS.indexOf(kind);
  if (image.naturalWidth && image.complete) {
    const w = image.naturalWidth / 4, h = image.naturalHeight / 2;
    ctx.drawImage(image, (i % 4) * w + 2, (i < 4 ? 0 : h) + 2, w - 4, h - 4, x, y, size, size);
  }
}

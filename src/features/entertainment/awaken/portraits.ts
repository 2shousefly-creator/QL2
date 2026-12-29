import { ART, SPECS, type Faction, type Kind } from './arsenal';
import { skinPortrait } from './skins';

const frame = (neutral: boolean, faction: Faction) => neutral ? ['#be9548','#463625'] :
  faction === 'kc' ? ['#8d5a48','#2c2027'] : ['#567e9f','#142c48'];
const sideOf = (kind: Kind, faction: Faction) => SPECS[kind].faction ?? faction;

export function portraitStyle(kind: Kind, faction: Faction, neutral = false) {
  const side = sideOf(kind,faction), [light,shade] = frame(neutral,side);
  return { backgroundImage:`url(${skinPortrait(kind,side,neutral)}),linear-gradient(135deg,${light},${shade} 70%,#101925)` };
}

// Bare cut-out for tiles that bring their own background.
export const cutout = (kind: Kind, faction: Faction) =>
  ({ backgroundImage:`url(${skinPortrait(kind,sideOf(kind,faction),false)})` });

// The missile that goes into a silo, or the satellite that answers its call.
export const roundStyle = (faction: Faction, bare: boolean) => {
  const card = `url(/games/awaken/models/${faction}-warhead.webp${ART})`, [light,shade] = frame(false,faction);
  return { backgroundImage: bare ? card : `${card},linear-gradient(135deg,${light},${shade} 70%,#101925)` };
};

const studio = new Map<string, HTMLImageElement>();
export function drawPortrait(ctx: CanvasRenderingContext2D, kind: Kind, faction: Faction, x: number, y: number, width: number) {
  const side = sideOf(kind,faction), card = skinPortrait(kind,side,false);
  let image = studio.get(card);
  if (!image) {
    image = new Image();
    image.src = card;
    studio.set(card,image);
  }
  ctx.fillStyle = frame(false,side)[1];
  ctx.fillRect(x,y,width,width);
  if (image.complete && image.naturalWidth) ctx.drawImage(image,x,y,width,width);
}

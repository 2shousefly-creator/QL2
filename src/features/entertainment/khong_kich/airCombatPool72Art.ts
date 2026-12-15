import beam from "../../../assets/khong-kich/pool72/purge-beam-tile.png";
import contact from "../../../assets/khong-kich/pool72/purge-contact.png";
import muzzle from "../../../assets/khong-kich/pool72/purge-muzzle.png";
import gate from "../../../assets/khong-kich/pool72/wrap-gate.png";
import vortex from "../../../assets/khong-kich/pool72/void-ring.png";
import titan from "../../../assets/khong-kich/pool72/titan-frame.png";
import phoenix from "../../../assets/khong-kich/pool72/phoenix-rise.png";
import star from "../../../assets/khong-kich/pool72/counter-star.png";
import split from "../../../assets/khong-kich/pool72/conversion-split.png";
import type { AtlasFrame } from "./pixi/airCombatPixiTypes";

// Original transparent Không Kích sprites. Frame objects are stable keys in the Pixi texture cache.
export const POOL72_ART = {
  poolBeam: beam, poolContact: contact, poolMuzzle: muzzle, poolGate: gate, poolVoid: vortex,
  poolTitan: titan, poolPhoenix: phoenix, poolStar: star, poolSplit: split,
};
export type Pool72Atlas = keyof typeof POOL72_ART;
const full = (atlas: Pool72Atlas): AtlasFrame => ({ atlas, rect: [0, 0, 1, 1] });
const cell = (x: number, y: number): AtlasFrame => ({ atlas: "vfx", rect: [x / 4, y / 4, .25, .25] });
export const POOL72_FRAMES = {
  beam: full("poolBeam"), contact: full("poolContact"), muzzle: full("poolMuzzle"),
  gate: full("poolGate"), vortex: full("poolVoid"), titan: full("poolTitan"),
  phoenix: full("poolPhoenix"), star: full("poolStar"), split: full("poolSplit"),
  flash: cell(0, 0), tracer: cell(1, 0), sparks: cell(0, 2), fire: cell(3, 2), charge: cell(1, 3),
};

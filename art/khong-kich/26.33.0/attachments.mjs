// Hand-authored silhouettes for physical extras, and the open-state crown insert.
export const hardware={
 escort_drone:`
 <path fill="url(#metal)" d="M115 66L74 97 38 48 13 121 19 179 59 212 104 152H152L197 212 237 179 243 121 218 48 182 97 141 66Z"/>
 <path fill="url(#violet)" d="M110 86L88 149 41 180 30 126 49 88 68 119ZM146 86L168 149 215 180 226 126 207 88 188 119Z"/>
 <path fill="#15203c" d="M39 120L56 153 98 119 57 179ZM217 120L200 153 158 119 199 179Z"/>
 <path fill="url(#metal)" d="M128 12L159 72 164 148 148 209H108L92 148 97 72Z"/>
 <path fill="url(#violet)" d="M128 34L145 87 128 131 111 87Z"/>
 <path fill="#9bfcff" d="M114 183H142V200H114Z"/>
 <path stroke="#f9ebff" d="M128 58V98M26 142L42 181M230 142L214 181"/>`,
 shieldPanel:`<path fill="url(#metal)" d="M127 7L195 44 176 191 127 248 80 191 61 44Z"/>
 <path fill="url(#violet)" d="M128 22L180 53 160 181 128 225 96 181 76 53Z"/>
 <path fill="#26163d" d="M128 52L151 127 128 204 105 127Z"/>
 <path fill="#aefbff" d="M128 53L130 159 109 126Z"/>`,
 tempest_weakpoint:`<circle cx="128" cy="128" r="48" fill="#141222" stroke="#fb9fbe"/>
 <path d="M128 73L175 100V156L128 183 81 156V100Z" fill="url(#metal)"/>
 <circle cx="128" cy="128" r="37" fill="url(#ember)" stroke="#ffd186"/>
 <path d="M128 82V98M128 158V174M82 128H98M158 128H174" stroke="#fff3d0" stroke-width="6"/>`
};
export function vector(id,n){
 return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 256 256">
 <defs>
 <linearGradient id="metal" x2="90%" y2="45%"><stop stop-color="#ffffff"/><stop offset=".27" stop-color="#72819f"/><stop offset=".4" stop-color="#2b314a"/><stop offset=".51" stop-color="#dce3ff"/><stop offset=".72" stop-color="#667699"/><stop offset="1" stop-color="#19213a"/></linearGradient>
 <linearGradient id="violet" x2="45%" y2="90%"><stop stop-color="#e4f8ff"/><stop offset=".32" stop-color="#9077fc"/><stop offset=".57" stop-color="#362079"/><stop offset=".9" stop-color="#d276ff"/></linearGradient>
 <radialGradient id="ember"><stop stop-color="#fffffc"/><stop offset=".39" stop-color="#ffea78"/><stop offset=".74" stop-color="#ff6433"/><stop offset="1" stop-color="#8c0b45"/></radialGradient>
 </defs><g stroke="#10182c" stroke-width="4" stroke-linejoin="round">${hardware[id]}</g></svg>`);
}
// Opening centers in the trimmed master. The exporter remaps through padding and scale.
export const sockets={
 black_eagle:[[.5,.905,.112]],breaker:[[.35,.932,.102],[.65,.932,.102]],
 phantom:[[.433,.85,.066],[.567,.85,.066]],astra:[[.5,.936,.068]],
 cinder:[[.367,.895,.069],[.633,.895,.069]],riptide:[[.445,.856,.06],[.555,.856,.06]],
 argent:[[.5,.809,.079]],sylva:[[.5,.932,.069]],terra:[[.5,.955,.095]]
};
// Distances from axis along the joint at nose, shoulder, hip, tail.
export const joints={
 black_eagle:[.055,.109,.122,.097],breaker:[.18,.186,.206,.23],phantom:[.087,.131,.134,.125],
 astra:[.045,.103,.112,.046],cinder:[.07,.113,.191,.197],riptide:[.067,.122,.117,.085],
 argent:[.047,.075,.081,.068],sylva:[.049,.117,.105,.077],terra:[.17,.216,.265,.141],
 leviathan:[.145,.172,.178,.12],tempest_crown:[.09,.173,.184,.08],parallax_zero:[.11,.13,.174,.07],
 stormbreaker_omega:[.1,.156,.123,.081],nyxara:[.082,.147,.13,.085],hive_tyrant:[.12,.145,.178,.125],
 forest_mantis:[.06,.113,.113,.082],forest_web_spider:[.09,.134,.12,.081],forest_fae_moth:[.065,.066,.061,.044],
 brood_ark:[.148,.174,.155,.08],crucible_ark:[.083,.2,.23,.122]
};

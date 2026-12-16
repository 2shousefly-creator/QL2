export type RegionId = 'gate' | 'forest' | 'harbor' | 'ash';
export type HeroRole = 'tank' | 'fighter' | 'marksman' | 'mage' | 'support';
export type Effect = 'guard'|'protect'|'resist'|'share'|'interrupt'|'break'|'slash'|'mark'|'pull'|'volley'|'chain'|'snipe'|'burn'|'cleanse'|'heal'|'haste'|'rescue';
export interface Skill { name:string; text:string; effect:Effect; cooldown?:number; power?:number }
export interface Hero { id:string; name:string; role:HeroRole; hp:number; attack:number; armor:number; interval:number; color:string; ultimate:Skill; passive:Skill; auto:Skill }
export interface Enemy { id:string; name:string; hp:number; attack:number; armor:number; interval:number; color:string; behavior:'front'|'back'|'all'|'heal'|'poison'|'boss'; boss?:RegionId; elite?:boolean }
export interface Stage { id:string; region:RegionId; title:string; kind:'normal'|'side'|'elite'|'boss'|'rematch'; order:number; requires:string[]; waves:string[][]; level:number; gold:number; books:number; unlock?:string; intro:string; sideId?:string }
export interface Region {id:RegionId; name:string; chapter:number; intro:string; color:string}
export interface Sigil {id:string; name:string; text:string; price:number; trigger:'interrupt'|'shieldBreak'|'cleanse'|'battleStart'|'skill'|'kill'|'lowHealth'|'waveStart'|'attack'|'receiveHeal'|'enemyMark'|'rescue'; color:string}
export interface CampaignProgress { version:1; cleared:Record<string, number>; unlocked:string[]; team:string[]; gold:number; books:number; ranks:Record<string,number>; ownedSigils:string[]; equipped:Record<string,string>; processedRuns:string[]; lastStage?:string }
export interface BattleConfig { stage:Stage; team:string[]; teamLevel:number; ranks:Record<string, number>; equipped:Record<string,string>; sideCleared:boolean; seed:number }
export interface CombatUnit { uid:string; id:string; side:'hero'|'enemy'; slot:number; hp:number; maxHp:number; shield:number; energy:number; alive:boolean; pose:'idle'|'attack'|'cast'|'hurt'|'down'; statuses:string[] }
export interface Telegraph { title:string; icon:string; progress:number; interruptible:boolean; targetSlots:number[]; side:'hero'|'enemy' }
export interface BattleEvent { id:number; kind:'damage'|'heal'|'shield'|'cast'|'interrupt'|'wave'|'status'; target:string; amount?:number; text?:string; effect?:Effect }
export interface BattleSnapshot { units:CombatUnit[]; wave:number; waveCount:number; elapsed:number; phase:'fighting'|'won'|'lost'; telegraph:Telegraph|null; events:BattleEvent[]; tip:string; stats:{ damage:number; healing:number; interrupts:number; downs:number } }
export interface Battle { tick(dtSeconds:number, autoUltimate?:boolean):void; cast(slot:number):boolean; snapshot():BattleSnapshot }

import { generatedPortrait } from './airCombatGeneratedArt';
import React from 'react';
import { HIVE_ART } from './airCombatHiveArt';
export function HiveThumbnail({id,className=''}:{id:string;className?:string}){
 const url=generatedPortrait(id);
 if(url)return <img src={url} alt="" className={className} loading="lazy" style={{width:'100%',height:'100%',objectFit:'contain'}}/>;
 return <span className={className} style={{display:'inline-block',position:'relative',overflow:'hidden',aspectRatio:'1',width:'100%',height:'100%'}} aria-hidden="true"><img src={HIVE_ART.ammoUrl} alt="" style={{position:'absolute',maxWidth:'none',width:'400%',height:'400%',left:'-200%',top:'-200%'}}/></span>;
}

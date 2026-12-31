// Luật chung cho trận quay phim, dùng y hệt ở node và trong trình duyệt.
// cfg: { f, m (từ 0), seed, cash, tier }
exports.make=(A,P,b,cfg)=>{const M=P.mirror(A,b,1,true);window.__cine.reveal=true;
 if(cfg.no)b.winnerless=1;
 return ()=>{ if(b.tick%30===0){for(const s of [0,1])b.armies[s].cash=Math.min(4000,b.armies[s].cash+(cfg.cash??60));}
  b.step(); if(b.hqs[0]&&b.hqs[1]&&!b.secured&&b.winner==null)M.beat(); if(cfg.each)cfg.each(b,M); }; };

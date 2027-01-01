// node map2.cjs <build> <m> <out> [w] : whole map picture with N flags
process.env.DEV = process.argv[2]; const lib = require('./lib.cjs'); const [,,,m,out,x='0',z='0',sc='0'] = process.argv;
(async () => { const g = await lib.open({ m:+m, f:process.env.F || 'kc', w:+(process.env.W||1600), h:+(process.env.H||760), dpr:+(process.env.D||1) });
  await g.pic(out,+x,+z,+sc || 1600/404,16); const i = await g.run(() => ({ ruins:b.field.ruins.length, farms:b.field.farms.length, mounds:b.field.mounds.length, ridges:b.field.ridges.length, trees:b.land.flora.length, groves:b.land.groves.length, W:F.view?.width })); console.log(m,out,JSON.stringify(i)); await g.b.close(); process.exit(0); })();

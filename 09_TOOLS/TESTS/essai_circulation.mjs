// GAME GMC, essai de la circulation (T50) : 1 heure simulée, sauts, contacts entre voitures, blocages.
// Usage : node 09_TOOLS/TESTS/essai_circulation.mjs 02_ENVIRONMENTS/01_LUMUMBA/GIS/lumumba_carre600_2026-12-18_local_m.geojson
import fs from 'fs'; 
const {creerCirculation}=await import('data:text/javascript;base64,'+fs.readFileSync(new URL('../../04_GAMEPLAY/PROTOTYPE_WEB/circulation.js',import.meta.url)).toString('base64'));
const geo=JSON.parse(fs.readFileSync(process.argv[2]));
let bilan={};
for(let g=1;g<=6;g++){ let x=g*7919; const alea=()=>{x=(x*1103515245+12345)%2147483648;return x/2147483648};
 const dep={x:52.7,z:-3.8}, c=creerCirculation(geo,12,dep,{alea}); const V=c.voitures;
 let sauts=0,chocs=0,force=0,stop=0,n=0,dt=1/30,pires=0,rot=0,visibles=0,demi=0,exemples=[];
 let px=dep.x,pz=dep.z;
 const prec=V.map(v=>[v.x,v.z,v.dx,v.dz]);
 for(let i=0;i<30*600;i++){ if(i%3000===0){px=dep.x+(alea()-.5)*120;pz=dep.z+(alea()-.5)*120}
  const av=V.map(v=>v.force>0), s0=V.map(v=>v.seg); c.maj(dt,px,pz);
  V.forEach((v,k)=>{const p=prec[k],d=Math.hypot(v.x-p[0],v.z-p[1]); const vis=Math.hypot(p[0]-px,p[1]-pz)<115;
   if(d>.5&&vis){sauts++; if(exemples.length<4)exemples.push([p[0]|0,p[1]|0])} const a=Math.acos(Math.min(1,v.dx*p[2]+v.dz*p[3])); if(d<.5&&a>.35){rot++;const K='rot '+(v.x/6|0)+','+(v.z/6|0);(bilan[K]??={n:0,ex:''}).n++;bilan[K].ex=`x${v.x|0} z${v.z|0} angle ${a.toFixed(2)} seg ${v.seg.long.toFixed(1)}`} prec[k]=[v.x,v.z,v.dx,v.dz];
   if(v.force>0&&!av[k])force++; if(v.vit<.1)stop++; if(s0[k]!==v.seg&&v.seg.b===s0[k].a)demi++; n++; if(Math.hypot(v.x-px,v.z-pz)<115)visibles++;
   for(let j=k+1;j<V.length;j++){const o=V[j]; // rectangles 4.1x1.7 approx : 3 disques
    let t=false;for(const e of[-1.3,0,1.3])for(const f of[-1.3,0,1.3])if(Math.hypot(v.x+v.dx*e-o.x-o.dx*f,v.z+v.dz*e-o.z-o.dz*f)<1.6)t=true; if(t){chocs++;const K=`${v.x/6|0},${v.z/6|0}`;(bilan[K]??={n:0,ex:''}).n++; bilan[K].ex=`x${v.x|0} z${v.z|0} cos ${(v.dx*o.dx+v.dz*o.dz).toFixed(2)} ronds ${v.seg.rond}/${o.seg.rond} vit ${v.vit.toFixed(1)}/${o.vit.toFixed(1)} force ${v.force>0}/${o.force>0} suite ${v.suite&&v.suite.b===v.seg.a}/${o.suite&&o.suite.b===o.seg.a} g${g}`;}}});
 }
 console.log(g,'voitures',V.length,'sauts visibles',sauts,exemples.join(' '),'pivots brusques',rot,'images de contact',chocs,'forçages',force,'arrêt %',(100*stop/n).toFixed(1),'demi-tours',demi,'visibles en moyenne',(visibles/(30*600)).toFixed(1));
}
const r=creerCirculation(geo,1,{x:0,z:0}).segments.filter(s=>s.rond);let a=0;for(const s of r)a+=s.a.x*-s.b.z-s.b.x*-s.a.z;console.log('rond-point',a>0?'sens antihoraire (correct)':'sens horaire');

for(const [k,b] of Object.entries(bilan).sort((a,b)=>b[1].n-a[1].n).slice(0,24))console.log(k,b.n,b.ex);
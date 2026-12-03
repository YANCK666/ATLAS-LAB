/* LAB 6.5 — conservative polar index; original geometries retained. */
(function(g){
"use strict";
function create({project,bounds,cx,cy,radius}){
 const tau=2*Math.PI,p=project([0,0]),origin=Math.atan2(p[1]-cy,p[0]-cx);
 const norm=a=>((a%tau)+tau)%tau;
 const roots=[],memo=new WeakMap(),indexes=new WeakMap();
 const intersects=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
 function extent(c){const a=[c.a,c.b];for(let k=0;k<=5;k++){const t=k*Math.PI/2;if(t>c.a&&t<c.b)a.push(t);}const pts=a.flatMap(t=>[c.r,c.s].map(r=>[cx+r*Math.cos(t),cy+r*Math.sin(t)]));return [Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];}
 for(let j=0;j<12;j++)for(let i=0;i<24;i++){const a=norm(origin+i*tau/24),c={id:j+':'+i,r:radius*j/12,s:radius*(j+1)/12,a,b:a+tau/24};c.box=extent(c);roots.push(c);}
 function box(f){if(!memo.has(f)){const b=bounds(f);memo.set(f,[b[0][0],b[0][1],b[1][0],b[1][1]]);}return memo.get(f);}
 function index(rows){if(indexes.has(rows))return indexes.get(rows);const bins=new Map(roots.map(c=>[c.id,[]])),fallback=[];for(const row of rows){const b=box(row.feature||row);if(!b.every(Number.isFinite)){fallback.push(row);continue;}let found=false;for(const c of roots)if(intersects(c.box,b)){bins.get(c.id).push(row);found=true;}if(!found)fallback.push(row);}const result={bins,fallback};indexes.set(rows,result);return result;}
 function query(rows,view){if(!view)return rows;const {bins,fallback}=index(rows),hits=new Set(fallback);for(const c of roots)if(intersects(c.box,view))for(const row of bins.get(c.id))if(intersects(box(row.feature||row),view))hits.add(row);return [...hits];}
 function address(ll,level=0){const p=project(ll);if(!p||!p.every(Number.isFinite))return null;const r=Math.hypot(p[0]-cx,p[1]-cy);if(r>radius+1e-6)return null;const a=norm(Math.atan2(p[1]-cy,p[0]-cx)-origin);let j=Math.min(11,Math.floor(r/radius*12)),i=Math.min(23,Math.floor(a/tau*24)),u=r/radius*12-j,v=a/tau*24-i,id=j+':'+i;for(let d=0;d<Math.min(16,Math.max(0,level));d++){const x=u>=.5?1:0,y=v>=.5?1:0;id+='/'+(2*x+y);u=u*2-x;v=v*2-y;}return id;}
 return {query,address,roots:()=>roots.map(c=>({...c})),version:'6.5'};
}
g.AtlasPolar65={create};
})(globalThis);

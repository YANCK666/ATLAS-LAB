/* LAB 2.9 — physical terrain, independent of display exaggeration. */
(function(g){"use strict";
let sample=null,meta=null;
const rad=Math.PI/180,R=6371008.8;
function distance(a,b){const p=a[1]*rad,q=b[1]*rad,d=(b[0]-a[0])*rad;return 2*R*Math.asin(Math.min(1,Math.sqrt(Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(d/2)**2)));}
function destination(a,bearing,m){const p=a[1]*rad,l=a[0]*rad,t=bearing*rad,d=m/R;const q=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(t));return [((l+Math.atan2(Math.sin(t)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(q)))/rad+540)%360-180,q/rad];}
function inspect(geo){if(!sample)return null;const z=sample(geo);if(!Number.isFinite(z))return null;const step=2*Math.PI*R/meta.width;const neighbors=Array.from({length:8},(_,i)=>{const bearing=i*45,p=destination(geo,bearing,step),v=sample(p);return {bearing,geo:p,z:v,slope:Number.isFinite(v)?(z-v)/distance(geo,p):null};});const valid=neighbors.filter(n=>n.slope!==null),down=valid.filter(n=>n.slope>0).sort((a,b)=>b.slope-a.slope)[0];return {z,step,neighbors,down:down||null,depression:valid.length===8&&valid.every(n=>n.slope<0),slope:down?Math.atan(down.slope)/rad:null,source:meta.source};}
g.AtlasTerrain=Object.freeze({configure(fn,m){sample=fn;meta=m;},inspect,distance,destination,elevation:geo=>sample?sample(geo):null});
})(window);
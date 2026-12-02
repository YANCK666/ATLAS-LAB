/* LAB 1.2 — shared temporal reference; no fabricated historical geometry. */
(function(g){"use strict";
let current=null;const listeners=new Set();
function day(d){return d.toISOString().split("T")[0];}
function publish(d){if(!(d instanceof Date)||!Number.isFinite(+d))return;const next={iso:d.toISOString(),day:day(d),year:d.getUTCFullYear(),month:d.getUTCMonth()+1};const changed=!current||current.day!==next.day;current=Object.freeze(next);if(changed)for(const f of listeners){try{f(current);}catch(e){console.warn("Atlas temporal",e);}}}
function subscribe(f){listeners.add(f);if(current)f(current);return ()=>listeners.delete(f);}
function validAt(record,iso){return !!record&&typeof record.from==="string"&&typeof record.to==="string"&&record.from<=iso&&iso<=record.to;}
function period(year,mode){if(!Number.isInteger(year))return null;const start=mode==="decade"?Math.floor(year/10)*10:year;return {start,end:mode==="decade"?start+9:start};}
function historical(year,referenceYear){return year!==referenceYear;}
g.AtlasTime=Object.freeze({publish,subscribe,get:()=>current,validAt,period,historical});
})(window);
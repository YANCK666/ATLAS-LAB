/* PVI — preserve provenance and distinguish missing from zero. */
(function(g){"use strict";
const normalize=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/\s+/g," ").trim();
const number=v=>v==null||v===""||!Number.isFinite(Number(v))?null:Number(v);
function select(rows,predicate){const matches=rows.filter(predicate);return {value:matches.length===1?number(matches[0].valor):null,status:matches.length===1&&number(matches[0].valor)!==null?"documentado":matches.length>1?"ambíguo":"indisponível",records:matches};}
function difference(a,b){return a==null||b==null?null:b-a;}
function sum(values){return values.length&&values.every(v=>typeof v==="number"&&Number.isFinite(v))?values.reduce((a,b)=>a+b,0):null;}
g.AtlasPVI=Object.freeze({normalize,number,select,difference,sum});
})(window);

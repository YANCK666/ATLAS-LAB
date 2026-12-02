/* ATLAS LAB 0.7 — identity records, no network or persistence. */
(function(g){
"use strict";
const adapters=new Map();
const token=x=>encodeURIComponent(String(x).trim().toLowerCase());
const present=x=>x!==undefined&&x!==null&&String(x).trim()!=="";
function registerAdapter(id,adapter){if(!present(id)||typeof adapter?.lookup!=="function"||adapters.has(id))throw Error("Invalid or duplicate adapter");adapters.set(id,adapter);}
async function lookup(id,query){const a=adapters.get(id);if(!a)return {status:"unavailable",source:id};try{return {status:"returned",source:id,data:await a.lookup(query)};}catch{return {status:"unavailable",source:id};}}
function describe(r){
 const kind=r.kind||"unknown", p=r.feature?.properties||{}, c=r.celestial, s=r.star;
 let key=null,source=null,namespace=kind;
 if(kind==="country"){key=r.iso;source="mapa.json";namespace="country.iso";}
 else if(kind==="city"||kind==="state"){key=r.id;source="IBGE";namespace=kind+".ibge";}
 else if(kind==="admin"){key=r.id||p.adm1_code;source="geography/regions/index.json";namespace="admin.catalog";}
 else if(kind==="constellation"){key=c?.id||c?.properties?.id;source=c?"astronomy/constellations.json":null;}
 else if(kind==="sky"&&s){key=s.hip||s.id;namespace="star.catalog";source="astronomy/stars.json";}
 else if(kind==="sky"&&r.body){key=r.body;namespace="body";source="Astronomy Engine";}
 else if(kind==="address"){source="OpenStreetMap / Nominatim";}
 const id=present(key)?namespace+"."+token(key):null;
 const position=Number.isFinite(r.lat)&&Number.isFinite(r.lon)?{frame:"geographic",lat:r.lat,lon:r.lon,datum:null}:s&&Number.isFinite(s.ra)&&Number.isFinite(s.dec)?{frame:"equatorial",epoch:"J2000",raHours:s.ra,decDegrees:s.dec}:null;
 return {schema:1,id,identityStatus:id?"catalog-key":"unresolved",kind,name:r.name,names:g.AtlasLanguage?.names(r)||[r.name],position,period:null,etymology:null,sources:source?[{reference:source,status:"catalog-reference"}]:[],classification:"catalog-record"};
}
g.AtlasIdentity=Object.freeze({version:"0.7",describe,registerAdapter,lookup});
})(window);

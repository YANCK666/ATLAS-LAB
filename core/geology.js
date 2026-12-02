/* GLiM 0.5 degree: surface lithology, not subsurface depth. */
window.AtlasGeology=(()=>{
 const codes=['','su','vb','ss','pb','sm','sc','va','mt','pa','vi','wb','py','pi','ev','nd','ig'];
 const names=['Sem cobertura','Sedimentos inconsolidados','Vulcânicas básicas','Sedimentares siliciclásticas','Plutônicas básicas','Sedimentares mistas','Sedimentares carbonáticas','Vulcânicas ácidas','Metamórficas','Plutônicas ácidas','Vulcânicas intermediárias','Corpos de água','Piroclásticas','Plutônicas intermediárias','Evaporitos','Sem classificação','Gelo e geleiras'];
 const colors=['','#d9c58e','#795b9c','#d39d61','#59446b','#b6a67d','#78b6b0','#d8879e','#a56c81','#b35d53','#9a84c4','#4986ae','#d6a0bd','#8c6c57','#e5d76b','#999999','#e4f2ff'];
 let data=null;
 function load(buffer){const a=new Uint8Array(buffer);if(a.length!==259200||a.some(v=>v>16))throw Error('Grade GLiM inválida');data=a;}
 function inspect(geo){if(!data||!geo)return null;const [lon,lat]=geo;if(!Number.isFinite(lon)||!Number.isFinite(lat)||lat>90||lat< -90||lon< -180||lon>180)return null;const x=Math.min(719,Math.floor(((lon+180)%360)/.5)),y=Math.min(359,Math.floor((90-lat)/.5));const id=data[y*720+x];return {id,code:codes[id],name:names[id],color:colors[id],west:x*.5-180,north:90-y*.5};}
 return {load,inspect,codes,names,colors,ready:()=>!!data};
})();
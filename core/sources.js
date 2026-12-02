/* LAB 0.8 — public, keyless sources; requests only on explicit action. */
(function(g){
"use strict";
const cache=new Map(), TTL=300000, MAX=80;
async function json(url){const hit=cache.get(url);if(hit&&Date.now()-hit.at<TTL)return hit.data;const c=new AbortController(),timer=setTimeout(()=>c.abort(),12000);try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw Error("HTTP "+r.status);const data=await r.json();cache.set(url,{at:Date.now(),data});if(cache.size>MAX)cache.delete(cache.keys().next().value);return data;}finally{clearTimeout(timer);}}
const wiki=(params)=>"https://www.wikidata.org/w/api.php?"+new URLSearchParams({...params,format:"json",origin:"*"});
async function exactSearch(q,lang="pt"){const languages=[...new Set([lang,"en","es"])];const results=await Promise.allSettled(languages.map(language=>json(wiki({action:"wbsearchentities",search:q,language,uselang:lang,limit:12,type:"item"}))));if(results.every(x=>x.status==="rejected"))throw Error("Wikidata indisponível");const rows=new Map();for(const r of results)if(r.status==="fulfilled")for(const x of r.value.search||[])if(/^Q\d+$/.test(x.id)&&!rows.has(x.id))rows.set(x.id,{id:x.id,name:x.label||x.id,description:x.description||"",source:"Wikidata"});return [...rows.values()];}
async function search(q,lang="pt",context=""){const l=/^[a-z]{2,3}$/.test(lang)?lang:"pt",query=[q,context].filter(Boolean).join(" "),norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();const wp=(language,params)=>json("https://"+language+".wikipedia.org/w/api.php?"+new URLSearchParams({...params,format:"json",origin:"*"}));const jobs=await Promise.allSettled([exactSearch(q,l),...([...new Set([l,"en"])].map(async language=>{const d=await wp(language,{action:"query",generator:"search",gsrsearch:query,gsrlimit:15,prop:"pageprops|description",ppprop:"wikibase_item"});return {language,pages:Object.values(d.query?.pages||{}).sort((a,b)=>a.index-b.index)};})),wp(l,{action:"query",list:"search",srsearch:query,srinfo:"suggestion",srlimit:5})]);const rows=new Map(),suggestions=new Set();for(const x of jobs.slice(1,-1))if(x.status==="fulfilled")for(const p of x.value.pages){const id=p.pageprops?.wikibase_item;if(id&&!rows.has(id))rows.set(id,{id,name:p.title,description:p.description||"",source:"Wikipédia"});}if(jobs[0].status==="fulfilled")for(const row of jobs[0].value)rows.set(row.id,row);const last=jobs.at(-1);if(last.status==="fulfilled"){const s=last.value.query?.searchinfo?.suggestion;if(s){suggestions.add(s);try{for(const row of await exactSearch(s,l))if(!rows.has(row.id))rows.set(row.id,row);}catch{}}}if(jobs.every(x=>x.status==="rejected"))throw Error("Fontes indisponíveis");return {rows:[...rows.values()].sort((a,b)=>Number(norm(b.name)===norm(q))-Number(norm(a.name)===norm(q))).slice(0,60),suggestions:[...suggestions]};}
async function entity(id){if(!/^Q\d+$/.test(id))throw Error("ID inválido");const d=await json(wiki({action:"wbgetentities",ids:id,props:"labels|descriptions|aliases|claims|sitelinks",languages:"pt|en|es|la|he|grc",languagefallback:1}));const e=d.entities?.[id];if(!e||e.missing!==undefined)throw Error("Entidade indisponível");return e;}
async function labels(ids){const valid=[...new Set(ids)].filter(x=>/^[QP]\d+$/.test(x)).slice(0,50);if(!valid.length)return {};const d=await json(wiki({action:"wbgetentities",ids:valid.join("|"),props:"labels",languages:"pt|en",languagefallback:1}));return Object.fromEntries(Object.entries(d.entities||{}).map(([id,e])=>[id,e.labels?.pt?.value||e.labels?.en?.value||id]));}
const camara="https://dadosabertos.camara.leg.br/api/v2";
async function deputies(q){const d=await json(camara+"/deputados?"+new URLSearchParams({nome:q,itens:"15"}));return d.dados||[];}
async function deputy(id){if(!/^\d+$/.test(String(id)))throw Error("ID inválido");return (await json(camara+"/deputados/"+id)).dados;}
async function expenses(id,year){if(!/^\d+$/.test(String(id))||!Number.isInteger(year)||year<1900||year>2100)throw Error("Consulta inválida");const url=camara+"/deputados/"+id+"/despesas?"+new URLSearchParams({ano:String(year),itens:"100",pagina:"1"});const d=await json(url);return {rows:d.dados||[],partial:(d.links||[]).some(x=>x.rel==="next"),url};}
async function economy(iso){if(!/^[A-Z]{2,3}$/i.test(iso))throw Error("Código inválido");const base="https://api.worldbank.org/v2/country/"+iso+"/indicator/";const indicators={gdp:"NY.GDP.MKTP.CD",perCapita:"NY.GDP.PCAP.CD",population:"SP.POP.TOTL",growth:"NY.GDP.MKTP.KD.ZG"};const results=await Promise.allSettled(Object.entries(indicators).map(async ([k,v])=>{const url=base+v+"?format=json&per_page=20";const d=await json(url);return [k,{url,values:(d[1]||[]).filter(x=>x.value!==null).map(x=>({year:x.date,value:x.value}))}];}));return Object.fromEntries(results.filter(x=>x.status==="fulfilled").map(x=>x.value));}
async function fiscalReport(id,year,period,annex="01"){if(!/^\d{2}$|^\d{7}$/.test(String(id))||!Number.isInteger(year)||year<1900||year>2100||period<1||period>6)throw Error("Consulta inválida");const url="https://apidatalake.tesouro.gov.br/ords/siconfi/tt/rreo?"+new URLSearchParams({id_ente:String(id),an_exercicio:String(year),nr_periodo:String(period),co_tipo_demonstrativo:"RREO",no_anexo:"RREO-Anexo "+annex});let rows=[],offset=0;for(let i=0;i<20;i++){const d=await json(url+"&offset="+offset);const page=d.items||[];rows.push(...page);if(!d.hasMore)return {rows,url,partial:false};if(!page.length)break;offset+=page.length;}return {rows,url,partial:true};}

/* LAB 2.2 — independent source adapters. Results are discovery, not verification. */
const catalog=[
["IBGE","https://www.ibge.gov.br/","território, população, economia"],
["SIDRA","https://sidra.ibge.gov.br/","estatísticas brasileiras"],
["NASA","https://science.nasa.gov/","astronomia e Terra"],
["INPE","https://www.gov.br/inpe/pt-br","atmosfera e observação terrestre"],
["ANA","https://www.gov.br/ana/pt-br","hidrologia"],
["SGB","https://www.sgb.gov.br/","geologia e minerais"],
["Arquivo Nacional","https://sian.an.gov.br/","documentos históricos"],
["FAO","https://www.fao.org/faostat/","agricultura"],
["UNESCO","https://whc.unesco.org/","patrimônio"],
["NOAA","https://www.noaa.gov/","oceano e atmosfera"],
["GBIF","https://www.gbif.org/","biodiversidade"],
["Crossref","https://search.crossref.org/","publicações científicas"],
["OpenAlex","https://openalex.org/","literatura científica"],
["Europeana","https://www.europeana.eu/","acervos culturais"],
["Portal da Transparência","https://portaldatransparencia.gov.br/","despesas federais"],
["Banco Mundial","https://data.worldbank.org/","indicadores internacionais"]
];
function references(){return catalog.map(([name,url,scope])=>({name,url,scope}));}
async function research(q,provider){
 q=String(q).trim().slice(0,300);if(!q)throw Error("Informe uma pesquisa");
 let url,parse;
 if(provider==="crossref"){
 url="https://api.crossref.org/works?"+new URLSearchParams({query:q,rows:"10"});
 parse=d=>(d.message?.items||[]).map(x=>({title:x.title?.[0]||x.DOI,description:[(x.author||[]).slice(0,3).map(a=>[a.given,a.family].filter(Boolean).join(" ")).join(", "),x.published?.["date-parts"]?.[0]?.[0]].filter(Boolean).join(" · "),url:x.DOI?"https://doi.org/"+x.DOI:x.URL}));
 }else if(provider==="gbif"){
 url="https://api.gbif.org/v1/species/search?"+new URLSearchParams({q,limit:"10"});
 parse=d=>(d.results||[]).map(x=>({title:x.scientificName||x.canonicalName,description:[x.rank,x.taxonomicStatus,x.kingdom].filter(Boolean).join(" · "),url:"https://www.gbif.org/species/"+x.key}));
 }else if(provider==="ibge"){
 url="https://servicodados.ibge.gov.br/api/v1/localidades/municipios";
 const norm=x=>String(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 parse=d=>d.filter(x=>norm(x.nome).includes(norm(q))).slice(0,15).map(x=>({title:x.nome,description:"Município · código IBGE "+x.id+" · "+(x.microrregiao?.mesorregiao?.UF?.sigla||""),url:"https://servicodados.ibge.gov.br/api/v1/localidades/municipios/"+x.id}));
 }else if(provider==="openlibrary"){
 url="https://openlibrary.org/search.json?"+new URLSearchParams({q,limit:"10",fields:"key,title,author_name,first_publish_year"});
 parse=d=>(d.docs||[]).map(x=>({title:x.title,description:[(x.author_name||[]).join(", "),x.first_publish_year].filter(Boolean).join(" · "),url:"https://openlibrary.org"+x.key}));
 }else throw Error("Fonte desconhecida");
 const rows=parse(await json(url)).filter(x=>x.title&&/^https:\/\//i.test(x.url||""));
 return {url,rows};
}
g.AtlasSources=Object.freeze({fiscalReport,search,entity,labels,deputies,deputy,expenses,economy,research,references});
if(g.AtlasIdentity){g.AtlasIdentity.registerAdapter("wikidata",{lookup:search});g.AtlasIdentity.registerAdapter("camara",{lookup:deputies});}
})(window);

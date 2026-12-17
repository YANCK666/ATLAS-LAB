// node tests/admin.cjs from repository root (optional flattened properties JSON as argv[2]).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
require('../core/admin.js')
const A=globalThis.AtlasAdmin
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const rows=process.argv[2]?read(process.argv[2]):[...new Set(read('geography/regions/index.json').map(x=>x.key))].flatMap(k=>read('geography/regions/'+k+'.json').features.map(f=>f.properties))
const html=fs.readFileSync('index.html','utf8')
const script=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('function atlasRegionalMatch'))[1]
new Function(script)
const queries=[]
const ctx={AtlasAdmin:A,URLSearchParams,atlasJSON:async url=>{
 const q=new URL(url).searchParams
 if(q.has('srsearch'))queries.push(q.get('srsearch'))
 return {entities:{Q192811:{labels:{he:{value:'מחוז תל אביב'},ar:{value:'منطقة تل أبيب'}}},Q123:{labels:{en:{value:'district of Example'}}}}}
}}
vm.runInNewContext(script.slice(script.indexOf('function atlasRegionalAliases'),script.indexOf('// Independent discovery evidence')),ctx)
const ids=new Set(), count={typed:0,unknown:0}
for(const p of rows){
 const id=A.key(p,p.iso_3166_2)
 assert(!ids.has(id));ids.add(id)
 assert(A.label(p))
 count[A.types(p).length?'typed':'unknown']++
}
let synthetic=0
for(const p of rows.filter(p=>p.type_en||p.type)){
 const title='Flag of '+p.name+' ('+(p.type_en||p.type)+') · '+p.admin
 assert(A.match(p,[p.name],title).ok,title)
 synthetic++
}
console.log({synthetic,records:rows.length,uniqueKeys:ids.size,...count})
const cases=[
 ['IL','Tel Aviv','Flag of the municipality of Tel Aviv','Flag of Tel Aviv District'],
 ['BR','São Paulo','Bandeira do município de São Paulo','Bandeira do estado de São Paulo'],
 ['US','New York','Flag of New York City','Flag of New York State'],
 ['JP','Hiroshima','Flag of Hiroshima City','Flag of Hiroshima Prefecture']
]
for(const [iso,n,bad,good] of cases){
 const p=rows.find(x=>x.iso_a2===iso&&x.name===n)
 assert(p,n)
 assert(!ctx.atlasRegionalMatch(p,n,[],bad,good),bad)
 assert(ctx.atlasRegionalMatch(p,n,[],good,bad),good)
 assert(!ctx.atlasRegionalMatch(p,n,[],'Flag of '+n,''),n)
 assert(A.match(p,[n],'Flag of '+n,'',true).ok)
}
const jp=rows.find(x=>x.iso_3166_2==='JP-34')
assert(!ctx.atlasRegionalMatch(jp,'Hiroshima',[],'広島市旗',''))
assert(ctx.atlasRegionalMatch(jp,'Hiroshima',[],'広島県旗',''))
const il=rows.find(x=>x.iso_3166_2==='IL-TA')
assert(ctx.atlasRegionalMatch(il,'Tel Aviv',['תל אביב'],'דגל מחוז תל אביב',''))
assert(!ctx.atlasRegionalMatch(il,'Tel Aviv',['תל אביב'],'דגל עיריית תל אביב',''))
assert(!A.countryCheck(il,'Tel Aviv District France',new Map([['FR','france']])))
const storage=new Map()
storage.getItem=storage.get.bind(storage);storage.setItem=storage.set.bind(storage)
A.store(il,'Tel Aviv','Município',20260101,'test.svg',storage)
const city={...il,type_en:'Municipality',type:'Municipality',adm1_code:'city-test'}
assert.equal(A.reuse(il,'Tel Aviv',20260101,storage).length,0)
assert.equal(A.reuse(city,'Tel Aviv',20260101,storage).length,1)
assert.equal(A.reuse(city,'Tel Aviv',20260102,storage).length,0)
assert.equal(A.reuse({...city,iso_a2:'XX'},'Tel Aviv',20260101,storage).length,0)
assert(ctx.atlasRegionalMatch(city,'Tel Aviv',[],'Flag of the municipality of Tel Aviv',''))
async function test(){
 await ctx.atlasRegionalNative(il,'Tel Aviv',il.wikidataid,'IL')
 assert(queries.some(q=>q.includes('מחוז')&&q.includes('דגל')))
 assert(queries.some(q=>q.includes('منطقة')&&q.includes('علم')))
 const unknown={...rows.find(p=>!p.type&&!p.type_en)}
 assert(!A.match(unknown,['Example'],'Flag of Example District').ok)
 await ctx.atlasAdminContext(unknown,{claims:{P31:[{mainsnak:{datavalue:{value:{id:'Q123'}}}}]}})
 assert(A.label(unknown).includes('sugerida'))
 console.log('Administrative tests passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
// Exercise the actual queue, with deterministic network and image responses.
async function queueTest(){
 const date=20261217,code='il-ta',key=A.key(il,code)+'|'+date
 const visualGroup={selectAll(){return this},filter(){return this},text(){}}
 const q={...ctx,atlasRegionalWorkers:0,atlasRegionalPending:[{code,key,countryCode:'il',date,row:{name:il.name,feature:{properties:il}}}],
   atlasRegionalSymbols:new Map(),atlasRegionalArea:new Set([code]),atlasRegionalAreaDate:date,
   atlasRegionalQueued:new Set([key]),atlasRegionalStatus:new Map(),atlasRegionalRetried:new Set(),atlasRegionalAttempts:new Map(),
   atlasRegionalEvidence:new Map(),atlasCulturalSVG:()=>null,visualGroup,adminCountries:new Map(),localStorage:storage,
   atlasResolvedFlagURLs:new Map(),atlasDateNumber:Number,atlasAssociativeDiscovery:async()=>[],
   atlasRegionalNative:async()=>({native:[],candidates:[]}),atlasTerritoryFlags:async()=>[
     [il.wikidataid,'Flag of Tel Aviv City.svg',null,null,'identidade e autenticidade não verificadas'],
     [il.wikidataid,'Flag of Tel Aviv District expired.svg',19900101,20100101,'P41'],
     [il.wikidataid,'Flag of Tel Aviv District.svg',null,null,'identidade e autenticidade não verificadas']],
   atlasJSON:async()=>({query:{pages:{a:{imageinfo:[{url:'local',extmetadata:{LicenseShortName:{value:'CC0'}}}]}}}}),
   atlasRecoverFlag:async names=>({url:'local',file:names[0]}),atlasLoadFlagImage:null,atlasCommonsImageURL:null,
   vq:()=>({value:'none'}),atlasIdentityKey:A.norm}
 vm.runInNewContext(script.slice(script.indexOf('function atlasRegionalPump()'),script.indexOf('const visualGroup=d3.select')),q)
 q.atlasRegionalPump()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(q.atlasRegionalSymbols.get(key)?.file,'Flag of Tel Aviv District.svg')
 assert.equal(q.atlasRegionalWorkers,0)
 assert(A.reuse(city,'Tel Aviv',date,storage).some(x=>x[1]==='Flag of Tel Aviv City.svg'))
 console.log('Queue test passed')
}
queueTest().catch(e=>{console.error(e);process.exitCode=1})

async function recoveryTest(){
 const p=rows.find(r=>r.wikidataid==='Q41079'),code='cn-nm',date=20261217
 const aliases=ctx.atlasRegionalAliases(p,p.name_pt),key=A.key(p,code)+'|'+date
 const file='Flag of Inner Mongolia.svg',entry={file,src:'https://upload.wikimedia.org/example.svg',rank:2}
 storage.setItem('atlas-symbol-v2:'+code+'|'+date,JSON.stringify(entry))
 assert(A.restore(storage,key,code,date,p,aliases)?.review)
 assert(!A.restore(storage,key+'x',code,date+1,p,aliases))
 storage.setItem('atlas-symbol-v2:'+code+'|'+date,JSON.stringify({...entry,file:'Flag of Inner Mongolia City.svg'}))
 assert(!A.restore(storage,key,code,date,p,aliases))
 const v=A.match(p,aliases,file,'Flag of Inner Mongolia, China')
 assert(!v.ok&&A.provisional(p,aliases,file,'Flag of Inner Mongolia, China',v))
 assert(!A.provisional(p,aliases,file,'',v))
 assert(!A.provisional(p,aliases,'Flag of Inner Mongolia in the National Games of China.svg','China',v))
 const search=[],categories=[],seen=[]
 const mock={...ctx,atlasDateNumber:Number,atlasJSON:async url=>{
   const q=new URL(url).searchParams
   if(q.has('ids'))return {entities:{Q41079:{labels:{zh:{value:'内蒙古自治区'}},claims:{P94:[{mainsnak:{datavalue:{value:'Example.svg'}}}]}}}}
   if(q.has('srsearch')){search.push(q.get('srsearch'));return {error:{code:'cirrussearch-too-busy-error'}}}
   categories.push(q.get('cmtitle'))
   return {query:{categorymembers:[{ns:6,title:'File:'+file}]}}
 }}
 vm.runInNewContext(script.slice(script.indexOf('function atlasRegionalAliases'),script.indexOf('// Independent discovery evidence')),mock)
 const result=await mock.atlasRegionalNative(p,p.name_pt,p.wikidataid,'cn',list=>seen.push(...list))
 assert.equal(seen[0][1],'Example.svg')
 assert(search.some(x=>x.includes('内蒙古自治区')&&!x.includes('Zìzhìqu')))
 assert(search.every(x=>!x.includes('|')))
 assert(result.issues.includes('cirrussearch-too-busy-error'))
 assert(categories.includes('Category:Flags of Inner Mongolia'))
 assert.equal(result.candidates[0][1],file)
 console.log('Cache, language, fallback and direct claim tests passed')
}
recoveryTest().catch(e=>{console.error(e);process.exitCode=1})

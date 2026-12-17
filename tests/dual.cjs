// Run from repository root: node tests/dual.cjs. Local catalog/index, no remote results.
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm')
const read=f=>fs.readFileSync(f,'utf8')
require('../core/dual.js')
const D=global.AtlasDual, index=require('../acervo-historico/graficos/historicos/index-temporal.json')
const profiles=require('../core/dual-profiles.json')
const pool=D.prepare(index,profiles)
const text=read('index.html')
function runner(enabled){
 const scope={console,AbortSignal,AtlasDual:enabled?D:null,atlasLocalSymbols:[],atlasResolvedFlagURLs:new Map(),
   atlasDateNumber:v=>Number.isFinite(v)?v:null, atlasIdentityKey:s=>s.toLowerCase(),atlasMemoryNames:n=>[n],
   atlasHistoricalIndex:new Map(),atlasArchive:{entities:{},flags:{}},atlasDiscoveryRecords:()=>[],
   atlasEntity:async()=>null,atlasFlagRows:async()=>[],atlasJSON:async()=>({}),
   fetch:async f=>({ok:true,json:async()=>f.endsWith('adquiridos.json')?{records:[]}:JSON.parse(read(f))})}
 for(const key of ['atlasLocalSymbols','atlasEmbeddedCatalog']){
   const line=text.split('const '+key+'=')[1].split('\n')[0].trim().replace(/;$/,'')
   scope.atlasLocalSymbols.push(...JSON.parse(line))
 }
 vm.runInNewContext(text.slice(text.indexOf('const atlasCatalogStates='),text.indexOf('async function atlasFlagsFor(')),scope)
 return scope
}
async function test(){
 const old=runner(false), lab=runner(true)
 const distinct=new Map(pool.map(e=>[e.file,e]))
 const before=new Set(),after=new Set(),added=[]
 for(const {file,x,names} of distinct.values()){
   const args=[names[0]||x.entity,x.from,[],{id:x.entity}]
   const a=await old.atlasTerritoryFlags(...args),b=await lab.atlasTerritoryFlags(...args)
   assert(a.every(r=>b.some(q=>q[1]===r[1])))
   if(a.some(r=>r[1]===file))before.add(file)
   if(b.some(r=>r[1]===file))after.add(file)
   if(after.has(file)&&!before.has(file)){
     added.push(file)
     assert(b.find(r=>r[1]===file)[4].includes('Candidato LAB'))
     assert(fs.existsSync(lab.atlasResolvedFlagURLs.get(file)))
   }
 }
 console.log({profiles:Object.keys(profiles).length,dated:distinct.size,before:before.size,after:after.size,added})
 assert.equal(added.length,3)
 const matches=(date,id)=>D.find(pool,['República Popular da Mongólia'],new Set(id?[id]:[]),date)
 assert.equal(matches(19401201).length,1)
 assert.equal(matches(19600703)[0].row[3],19600704)
 assert.equal(matches(19600704)[0].row[2],19600704)
 assert.equal(matches(19920212).length,0)
 assert.equal(matches(19500601,'Q945').some(e=>added.includes(e.row[1])),false)
 assert.equal(D.find(pool,[],new Set(['Q212056']),19500601).length,1)
 for (const term of ['urso','bear','熊','медведь','خرس'])assert(D.concepts(term).includes('urso'))
 assert(D.concepts('ひろしま').includes('escrita_kana'))
 assert(D.concepts('ایران').includes('escrita_arabe'))
 const f=profiles['Flag of France.svg']
 assert.equal(D.compare('bleu blanc rouge',f,'','azul branco vermelho').decision,1)
 assert.equal(D.compare('blue white red',f,'','vermelho branco azul').decision,0)
 assert.equal(D.compare('bear',f,'urso floresta').decision,0)
 let swaps=0,accepted=0
 for(const {ref,file} of distinct.values())if(ref){
   for(const [other,p] of Object.entries(profiles))if(other!==file){
     swaps++;accepted+=D.compare(ref[4],p,'',ref[5]).decision
   }
 }
 console.log({swaps,accepted})
}
test().catch(e=>{console.error(e);process.exitCode=1})

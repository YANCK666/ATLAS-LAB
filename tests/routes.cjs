const fs=require('node:fs'),assert=require('node:assert/strict')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
global.fetch=async path=>({ok:true,json:async()=>read(path)})
require('../core/routes.js')
const a=globalThis.AtlasRoutes
async function test(){
 const all=process.argv[2]?read(process.argv[2]):[...new Set(read('geography/regions/index.json').map(x=>x.key))].flatMap(k=>read('geography/regions/'+k+'.json').features.map(f=>f.properties))
 const results=await a.init(()=>{})
 assert(results.every(r=>r.status==='fulfilled'))
 const pick=(p,d=20261217,local=null,cached=null)=>a.choose(p,d,local,cached)
 const flags=all.filter(p=>pick(p))
 assert.equal(flags.length,399)
 for(const p of flags){
   assert(!pick(p,20000101))
   assert(!pick(p,20261217,'existing.svg'))
   assert(!pick(p,20261217,null,{rank:2}))
   assert(!pick({...p,iso_3166_2:'XX-0'}))
   assert(pick(p).src.startsWith('data:image/webp;base64,'))
 }
 const byCode=c=>all.find(p=>p.iso_3166_2===c)
 for(const c of ['CN-NM','EG-C','KR-11','GB-BDF','FR-2A','JP-01'])assert(!pick(byCode(c)),c)
 const jp=byCode('JP-34')
 a.fail(jp,pick(jp).src,()=>{})
 assert(!pick(jp))
 console.log({tested:all.length,candidates:flags.length})
}
test().catch(e=>{console.error(e);process.exitCode=1})

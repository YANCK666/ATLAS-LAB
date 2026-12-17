// Independent evidence layer. Never writes to the accepted symbol cache.
globalThis.AtlasRoutes=(()=>{
  const flags={},patterns={},evidence={},bad=new Set(),pending=new Map();
  let version=0, panel;
  function read(name){
    if(!pending.has(name))pending.set(name,fetch('./regional/'+name+'.json').then(r=>{
      if(!r.ok)throw Error(r.status);
      return r.json();
    }).catch(e=>{pending.delete(name);throw e}));
    return pending.get(name);
  }
  async function init(refresh){
    let timer;
    return Promise.allSettled(['patterns','evidence','flags0','flags1','flags2','flags3'].map(async name=>{
      Object.assign(name==='patterns'?patterns:name==='evidence'?evidence:flags,await read(name));
      version++;
      clearTimeout(timer);
      timer=setTimeout(refresh,100);
    }));
  }
  function choose(p,date,local,record){
    if(local || (record && record.rank!==0.5) || Math.floor(date/10000)!==2026)return;
    const key=p.adm1_code,code=p.iso_3166_2;
    if(!key||!code||code==='EG-C')return; // Multiple undated designs, compare in panel.
    const flag=flags[key];

    if(flag?.code===code&&flag.preview&&!bad.has(key))
      return {src:'data:image/webp;base64,'+flag.preview,source:'Bandeira candidata · código, nome e categoria coincidem · em revisão'};
  }
  function fail(p,src,refresh){
    const key=src.startsWith('data:')?p.adm1_code:src;
    if(!bad.has(key)){bad.add(key);version++;setTimeout(refresh,0)}
  }
  function link(parent,title,url){
    if(!/^https?:\/\//i.test(url))return;
    const a=document.createElement('a');
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    a.textContent=title;a.style.cssText='display:block;color:#c6dcff;margin:6px 0';
    parent.append(a);
  }
  function show(el,p,date){
    const code=p?.iso_3166_2, id=p?.adm1_code;
    if(!code||!id||Math.floor(date/10000)!==2026){panel?.remove();panel=null;return}
    const token=id+'|'+code+'|'+version;
    if(panel?.dataset.key===token)return;
    const box=document.createElement('details');
    box.dataset.key=token;
    box.style.cssText='font-size:12px;overflow-wrap:anywhere;max-height:185px;overflow:auto;margin:6px 0';
    const summary=document.createElement('summary');
    summary.textContent='Fontes e evidências · '+code+' · 2026';
    box.append(summary);
    const pattern=patterns[code];
    if(pattern){
      link(box,pattern.inscription+' · '+pattern.motif,pattern.source);
      for(const v of pattern.variants)link(box,v.kind+' · '+v.description,v.url);
    }
    const flag=flags[id];
    if(flag?.code===code)link(box,flag.name+' · '+flag.type+' · '+(flag.preview?(code==='EG-C'?'variantes em revisão':'candidata'):flag.shared?'imagem compartilhada · revisar':'revisar nome ou categoria'),flag.url);
    for(const row of evidence[code]||[]){
      link(box,row.platform+' · '+row.status+' · '+row.checked,row.url);
      if(row.catalog)link(box,'Abrir catálogo',row.catalog);
      if(row.asset)link(box,row.alt,row.asset);
    }
    box.ontoggle=async()=>{
      if(!box.open||box.dataset.loaded)return;
      box.dataset.loaded='1';
      const info=document.createElement('div');
      box.append(info);
      try{
        const portals=await read('portals'+(code.charCodeAt(0)%8));
        const rows=portals[code.slice(0,2)]||[];
        const list=rows.filter(r=>r[0]===code).concat(rows.filter(r=>!r[0]));
        info.textContent='Diretório Dateno · '+list.length+' referências locais ou nacionais · acesso a verificar';
        let start=0;
        const more=document.createElement('button');
        more.type='button';more.textContent='Ver mais fontes';
        function next(){
          more.remove();
          for(const [region,name,url,software] of list.slice(start,start+12))
            link(box,(region||code.slice(0,2))+' · '+name+' · '+software,url);
          start+=12;
          if(start<list.length)box.append(more);
        }
        more.onclick=next;next();
      }catch{info.textContent='Diretório indisponível · reabra para tentar novamente';delete box.dataset.loaded}
    };
    panel?.remove();panel=box;el.after(box);
  }
  return {init,choose,fail,show};
})();

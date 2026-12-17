// Administrative identity is independent of zoom, polygon size and economic indicators.
(function (g) {
  'use strict';
  const norm = s => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu,'')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const categories = {
    'Estado':'state|estado|estadual|administrative state|bundesland',
    'Distrito federal':'federal district|distrito federal',
    'Distrito da capital':'capital district|captial district|distrito capital',
    'Distrito':'district|distrito|mehoz|mahoz|מחוז|منطقة|bezirk|район|distrikt',
    'Subdistrito':'subdistrict|sub district|subdistrito|נפה',
    'Município':'municipality|municipal|municipio|municipalidade|municipalidad|comune|município de|municipal council|بلدية|עיריית|شهرداری',
    'Cidade':'city|cidade|ciudad|ville|stadt|citta|town|город|עיר|شهر',
    'Prefeitura':'prefecture|prefeitura japonesa',
    'Província':'province|provincia|provincial|provinsi|provinz|استان|مقاطعة|провинция',
    'Região':'region|regiao|regione|regional|région',
    'Departamento':'department|departement|departamento',
    'Departamento metropolitano':'metropolitan department',
    'Departamento ultramarino':'overseas department',
    'Condado':'county|condado|administrative county',
    'Governadoria':'governorate|governorate of|محافظة',
    'República':'republic|republica|республика',
    'Região autônoma':'autonomous region|automonous region|regiao autonoma|region autonoma',
    'Comunidade autônoma':'autonomous community|comunidad autonoma',
    'Província autônoma':'autonomous province|provincia autonoma',
    'Cidade autônoma':'autonomous city|ciudad autonoma',
    'Município especial':'special municipality',
    'Território':'territory|territorio',
    'Território federal':'federal territory|territorio federal',
    'Território da União':'union territory',
    'Cantão':'canton|kanton|cantao',
    'Emirado':'emirate|emirado|إمارة',
    'Comuna':'commune|comuna',
    'Oblast':'oblast|область',
    'Bairro':'neighbourhood|neighborhood|bairro|barrio',
    'Freguesia':'parish|freguesia',
    'Borough de Londres':'london borough',
    'Autoridade unitária':'unitary authority',
    'Divisão':'division|divisao'
  };
  const dictionary=new Map();
  for(const [key,terms] of Object.entries(categories))
    for(const word of terms.split('|')) dictionary.set(norm(word),key);
  const family = k=>({
    'Cidade':'Município','Comuna':'Município','Departamento metropolitano':'Departamento',
    'Departamento ultramarino':'Departamento','Prefeitura japonesa':'Prefeitura'
  })[k]||k;
  function types(p){
    const raw=p.type_en||p.type||p.atlasTypeHint||'';
    if(p.iso_a2==='JP'&&['Ken','Fu','To','Do'].includes(p.type))return ['Prefeitura'];
    return raw.split('|').filter(Boolean).map(t=>dictionary.get(norm(t))||t);
  }
  function label(p){
    const list=types(p);
    if(!list.length)return 'Categoria em investigação';
    const base=list.join(' / ');
    if(!p.type&&!p.type_en)return base+' (categoria sugerida)';
    return base+(p.type&&norm(p.type)!==norm(base)?' ('+p.type+')':'');
  }
  const contains=(s,w)=>!!w&&(' '+s+' ').includes(' '+w+' ');
  const patterns=[...dictionary.entries()].sort((a,b)=>b[0].length-a[0].length);
  function detect(text,p){
    let t=norm(text);
    // Names like Ciudad de Buenos Aires can themselves contain a type word.
    if(norm(p.name).length>2)t=(' '+t+' ').replace(' '+norm(p.name)+' ',' ').trim();
    if(p.iso_a2==='JP'){
      if(/[市町村](?:旗|章|の|\s|$)/u.test(text))return 'Município';
      if(/[県府都道](?:旗|章|の|\s|$)/u.test(text))return 'Prefeitura';
    }
    if(/自治区(?:旗|徽|の|\s|$)/u.test(text))return 'Região autônoma';
    if(/省(?:旗|徽|\s|$)/u.test(text))return 'Província';
    if(/市(?:旗|徽|\s|$)/u.test(text))return 'Município';
    let best='',position=Infinity;
    const raw=p.type_en||p.type||p.atlasTypeHint;
    if(raw&&norm(raw).length>=3){
      const start=(' '+t+' ').indexOf(' '+norm(raw)+' ');
      if(start>=0){position=start;best=family(types(p)[0]);}
    }
    for(const [word,category] of patterns){
      const i=(' '+t+' ').indexOf(' '+word+' ');
      if(i>=0&&i<position){position=i;best=family(category);}
    }
    if(best)return best;
    return '';
  }
  function match(p,aliases,title,desc='',linked=false){
    const allowed=types(p).map(family);
    const a=norm(title), b=norm(desc);
    const countryNamed=!!p.admin&&(contains(a,norm(p.admin))||contains(b,norm(p.admin)));
    const named=s=>aliases.filter(Boolean).some(v=>{
      const n=norm(v);
      return /[\u3400-\u9fff]/u.test(n)?s.includes(n):(n.length>=3||countryNamed&&n.length===2)&&contains(s,n);
    });
    const name=named(a)||named(b);
    // A municipal title takes precedence over incidental mentions of the parent.
    const actual=detect(title,p)||detect(desc,p);
    const explicit=allowed.includes(actual);
    if(actual&&allowed.length&&!explicit&&(!linked||['Município','Distrito','Subdistrito','Bairro'].includes(actual)))
      return {ok:false,actual,reason:'outra categoria',save:name};
    if(linked)return {ok:true,actual,reason:'identificador'};
    if(!name)return {ok:false,actual,reason:'nome ausente'};
    if(!allowed.length)return {ok:false,actual,reason:'categoria desconhecida',save:true};
    const literal=[p.type,p.type_en,p.atlasTypeHint].filter(t=>t&&norm(t).length>2&&norm(t)!==norm(p.name)).some(t=>contains(a,norm(t))||contains(b,norm(t)));
    if(!explicit&&!literal)return {ok:false,actual,reason:'nível não demonstrado',save:true};
    return {ok:true,actual,reason:'nome e categoria'};
  }
  function query(p,lang){
    if(p.iso_a2==='IL'&&p.type_en==='District')return ({he:'מחוז',ar:'منطقة'})[lang]||'District';
    if(p.iso_a2==='JP'&&lang==='ja')return ({Ken:'県',Fu:'府',To:'都',Do:'道'})[p.type]||'';
    return (lang==='en'?p.type_en||p.atlasTypeHint:p.type)||'';
  }
  const key=(p,code)=>p.adm1_code?String(p.adm1_code)+'@'+code:code;
  function store(p,name,actual,date,file,storage){
    if(!actual||!p.iso_a2||!name)return;
    const id='atlas-review-v1:'+JSON.stringify([p.iso_a2,norm(name),actual,date]);
    try{
      const old=JSON.parse(storage.getItem(id)||'[]');
      const list=old.filter(v=>v.file!==file);
      list.unshift({file,origin:p.adm1_code});
      storage.setItem(id,JSON.stringify(list.slice(0,12)));
    }catch{}
  }
  function reuse(p,name,date,storage){
    const out=[];
    for(const t of types(p).map(family)){
      try{
        const id='atlas-review-v1:'+JSON.stringify([p.iso_a2,norm(name),t,date]);
        for(const v of JSON.parse(storage.getItem(id)||'[]'))if(v.origin!==p.adm1_code)
          out.push(['local',v.file,null,null,'Revisão local · identidade e autenticidade não verificadas']);
      }catch{}
    }
    return out;
  }
  function countryCheck(p,title,countries){
    const t=norm(title);
    for(const [iso,n] of countries){
      if(n.length<4||!contains(t,n)||iso===p.iso_a2||norm(p.admin)===n)continue;
      if([p.name,p.name_pt,p.name_en].some(name=>contains(norm(name),n)))continue;
      if(t.endsWith(' '+n)||t.startsWith(n+' '))return false;
    }
    return true;
  }
  function unrelated(file,date){
    const t=norm(file);
    return /\b(national games|sports|football|proposed|fictional|fantasy|separatist|independence movement|political party|reconstruction|proposal)\b/.test(t)||
      (date>=20200101&&/\b(historical|former|autonomous government|people s party|1[0-9]{3})\b/.test(t));
  }
  function provisional(p,aliases,file,desc,verdict,sameKey=false){
    if(!['nível não demonstrado','categoria desconhecida'].includes(verdict.reason)||verdict.actual)return false;
    const title=norm(file.replace(/\.[a-z]+$/i,''));
    const bare=title.replace(/^(?:flag|coat of arms|emblem|seal|bandeira|brasao|bandera|escudo|drapeau|blason) (?:of |do |da |de |du |del )?(?:the )?/,'');
    // Only the entire name may match. Never infer a district from a municipal title.
    if(title===bare||!aliases.some(n=>norm(n).length>=3&&norm(n)===bare))return false;
    if(/\b(historical|former|proposed|unofficial|fictional|municipal|city of|reconstruction)\b/.test(norm(desc)))return false;
    return sameKey||!!p.admin&&contains(norm(desc),norm(p.admin));
  }
  function restore(storage,key,code,date,p,aliases){
    const get=k=>{try{return JSON.parse(storage.getItem(k)||'null');}catch{return null;}};
    const current=get('atlas-symbol-v3:'+key);
    if(current?.src)return current;
    const old=get('atlas-symbol-v2:'+code+'|'+date);
    if(!old?.src||!old.file||!p.adm1_code||unrelated(old.file,date))return;
    const v=match(p,aliases,old.file);
    if(!v.ok&&!['nível não demonstrado','categoria desconhecida'].includes(v.reason))return;
    if(!v.ok&&!provisional(p,aliases,old.file,'',v,true))return;
    return {...old,rank:0.6,review:true,source:'Referência anterior em revisão · '+(old.source||old.file)};
  }
  g.AtlasAdmin={restore,provisional,unrelated,countryCheck,match,types,label,query,key,store,reuse,norm};
})(globalThis);

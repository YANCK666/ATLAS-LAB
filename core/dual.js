// LAB: only explicit identity + bounded dates + visual evidence may add a candidate.
(function (scope) {
  'use strict';
  const norm = s => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu,'')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const words = {
    urso:'urso bear ours медведь 熊 خرس', cavalo:'cavalo horse cheval лошадь 馬 اسب',
    aguia:'aguia eagle aigle орел 鷲 عقاب', leao:'leao lion лев 獅子 شیر',
    arvore:'arvore tree arbre дерево 木 درخت', floresta:'floresta forest foret 森 лес جنگل',
    neve:'neve snow neige 雪 снег برف', tropical:'tropical tropico tropics 熱帯',
    rio:'rio river fleuve река 川 رود', montanha:'montanha mountain montagne 山 гора کوه',
    mar:'mar sea mer море 海 دریا', sol:'sol sun soleil солнце 太陽 خورشید',
    estrela:'estrela star etoile звезда 星 ستاره', crescente:'crescente crescent croissant هلال',
    coroa:'coroa crown couronne корона 王冠 تاج', cruz:'cruz cross croix крест 十字架',
    trigo:'trigo wheat ble пшеница 小麦 گندم', engrenagem:'engrenagem gear cog',
    vermelho:'vermelho vermelha red rouge 赤 красный قرمز', azul:'azul blue bleu 青 синий آبی',
    branco:'branco branca white blanc 白 белый سفید', amarelo:'amarelo ouro yellow gold jaune 黄 زرد',
    verde:'verde green vert 緑 зеленый سبز', preto:'preto black noir 黒 черный سیاه'
  };
  function concepts(text) {
    const tokens = new Set(norm(text).split(' ')), out = new Set();
    for (const [key,list] of Object.entries(words))
      if (list.split(' ').some(w=>tokens.has(norm(w)))) out.add(key);
    for (const [script,re] of Object.entries({kana:/[ぁ-ヿ]/u,han:/\p{Script=Han}/u,
      arabe:/\p{Script=Arabic}/u,cirilico:/\p{Script=Cyrillic}/u,latino:/\p{Script=Latin}/u}))
      if (re.test(text)) out.add('escrita_'+script);
    return [...out];
  }
  // Lab hypotheses calibrated on the archive. Not independent historical attestations.
  const references = [
    [["People's Republic of Mongolia","Mongolian People's Republic","República Popular da Mongólia","Бүгд Найрамдах Монгол Ард Улс"],'coat_of_arms',19400101,19600704,'vermelho verde azul amarelo branco','- branco - azul azul azul - vermelho -'],
    [["People's Republic of Mongolia","Mongolian People's Republic","República Popular da Mongólia","Бүгд Найрамдах Монгол Ард Улс"],'coat_of_arms',19600704,19920212,'azul amarelo vermelho verde branco','- azul - amarelo branco amarelo - vermelho -'],
    [['Togo'],'flag',19570101,19580101,'verde branco azul','vermelho verde verde verde verde verde verde verde verde'],
    [['Togo'],'flag',19580101,19600427,'verde branco','verde verde verde verde verde verde verde verde verde'],
    [['Mongolia','Mongólia'],'flag',19920101,20110101,'vermelho azul amarelo','vermelho azul vermelho']
  ];
  function compare(description,profile,context='',middle='') {
    const expected=concepts(description).filter(k=>!k.startsWith('escrita_'));
    const observed=new Set([...profile.colors,...concepts(profile.labels||'').filter(k=>!Object.hasOwn(words,k)||!['vermelho','verde','azul','amarelo','preto','branco'].includes(k))]);
    const matches=expected.filter(k=>observed.has(k));
    const clues=concepts(context).filter(k=>observed.has(k));
    const layout=!!middle && (middle.split(' ').length===9?profile.samples.flat():profile.samples[1]).join(' ')===middle;
    const colors=expected.filter(k=>profile.colors.includes(k));
    const decision=Number(matches.length===expected.length && colors.length>=2 &&
      (middle?layout:matches.length>colors.length));
    return {decision,matches,clues,layout,missing:expected.filter(k=>!observed.has(k))};
  }
  function prepare(index,profiles) {
    const pool=[];
    for (const [file,profile] of Object.entries(profiles)) {
      const asset=index[file];
      if (!asset || asset.file!==profile.file || asset.temporal_status==='excluded_non_symbol') continue;
      for (const x of asset.historical_records||[]) {
        if (!x.entity || !Number.isInteger(x.from)||!Number.isInteger(x.to)||x.from>=x.to) continue;
        const title=norm(file.replace(/\.svg$/i,'').replace(/\s*\([^()]*\)\s*$/,'')
          .replace(/^(?:state emblem|coat of arms|flag|banner|standard) of (?:the )?/i,''));
        const ref=references.find(([names,kind,start,end])=>kind===x.kind&&names.some(n=>norm(n)===title)
          &&x.from>=start&&x.to<=end);
        const names=[...new Set([...(x.names||[]),...(ref?.[0]||[])])];
        pool.push({x,file,profile,names,ref,source:asset.source});
      }
    }
    return pool;
  }
  function find(pool,names,ids,date,record={}) {
    if (!Number.isFinite(date)) return [];
    const keys=new Set(names.filter(Boolean).map(norm));
    const context=['fauna','flora','biome','bioma','climate','clima','history','historia','geography','geografia','culture','cultura','language','idioma','inscription'].map(k=>record[k]||'').join(' ');
    const results=[];
    for (const {x,file,profile,names:aliases,ref,source} of pool) {
      if (date<x.from||date>=x.to) continue;
      if (ids.size ? !ids.has(x.entity) : !aliases.some(a=>keys.has(norm(a)))) continue;
      if (record.symbolKind && record.symbolKind!==x.kind) continue;
      const desc=record.symbolDescription||x.description||ref?.[4]||'';
      const evidence=compare(desc,profile,context,record.symbolMiddle||ref?.[5]);
      if(!evidence.decision) continue;
      results.push({exact:true,kind:x.kind,evidence,row:[x.entity,file,x.from,x.to,
        'Candidato LAB · sem confirmação histórica · '+evidence.matches.join(', ')+
        (evidence.clues.length?' · contexto: '+evidence.clues.join(', '):'')+' · '+source]});
    }
    return [...new Map(results.map(e=>[e.row[1],e])).values()].sort((a,b)=>b.evidence.clues.length-a.evidence.clues.length);
  }
  scope.AtlasDual={concepts,compare,prepare,find};
})(globalThis);

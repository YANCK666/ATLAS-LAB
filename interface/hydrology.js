window.AtlasHydrology={mount({proj,group,refresh}){
 const panel=document.createElement('section');panel.className='atlas-source-panel';
 const base='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
 const defs=[['rivers','Rios','ne_50m_rivers_lake_centerlines.geojson','#57b8e8'],['lakes','Lagos','ne_50m_lakes.geojson','#398dc8']];
 const path=d3.geoPath(proj), ns='http://www.w3.org/2000/svg', states=[];
 const query=document.createElement('input');query.type='search';query.placeholder='Pesquisar rios e lagos';panel.append(query);
 const results=document.createElement('div');panel.append(results);
 function search(){results.replaceChildren();const q=query.value.trim().toLocaleLowerCase();if(!q)return;for(const s of states)for(const f of s.features||[]){const n=name(f);if(n.toLocaleLowerCase().includes(q)&&results.childElementCount<30){const b=document.createElement('button');b.type='button';b.textContent=n+' · '+s.label;b.onclick=()=>{s.toggle.checked=true;s.toggle.dispatchEvent(new Event('change'));s.g.querySelectorAll('path').forEach(p=>p.style.opacity=p.__feature===f?'1':'.2');};results.append(b);}}}
 function name(f){return f.properties?.name || f.properties?.name_en || f.properties?.NAME || 'Sem nome cadastrado';}
 for(const [id,label,file,color] of defs){
 const g=document.createElementNS(ns,'g');g.id='atlas-hydro-'+id;group.append(g);
 const toggle=document.createElement('input');toggle.type='checkbox';const row=document.createElement('label');row.className='geo-switch';row.append(toggle,document.createTextNode(' '+label));panel.append(row);
 const status=document.createElement('small');status.textContent='Sob demanda · Natural Earth 1:50 milhões';panel.append(status);
 const s={g,toggle,label,features:null,pending:null};states.push(s);
 async function load(){if(s.features)return;if(s.pending)return s.pending;s.pending=(async()=>{status.textContent='Carregando…';try{let response;const cache=window.caches?await caches.open('atlas-hydrology-data-v1'):null;const url=base+file;response=cache&&await cache.match(url);if(!response){response=await fetch(url);if(!response.ok)throw Error('HTTP '+response.status);}const data=await response.clone().json();if(data.type!=='FeatureCollection'||!Array.isArray(data.features))throw Error('Formato inválido');if(cache)try{await cache.put(url,response);}catch(_){}s.features=data.features;for(const f of s.features){const p=document.createElementNS(ns,'path');p.__feature=f;p.setAttribute('d',path(f)||'');p.setAttribute('fill',id==='lakes'?color:'none');p.setAttribute('stroke',color);p.setAttribute('stroke-width',id==='lakes'?'.4':'.8');p.setAttribute('pointer-events','none');g.append(p);}status.textContent=s.features.length+' registros · Natural Earth · domínio público';search();refresh();}catch(e){status.textContent='Fonte indisponível: '+e.message+' · desative e reative para tentar novamente';}finally{s.pending=null;}})();return s.pending;}
 function sync(){g.style.display=toggle.checked?'':'none';if(toggle.checked)load();refresh();}
 toggle.onchange=sync;sync();
 const layer=window.AtlasLayers?.register({id:'hydro-'+id,name:label,group:'Superfície',color,selectors:['#'+g.id],visible:false});
 if(layer){const original=toggle.onchange;toggle.onchange=()=>{layer.set(toggle.checked);original();};const obs=new MutationObserver(()=>{if(toggle.checked!==layer.visible){toggle.checked=layer.visible;original();}});obs.observe(document.getElementById('mapwrap'),{attributes:true,attributeFilter:['data-atlas-layer-hydro-'+id]});}
 }
 window.AtlasHydrology.inspect=geo=>states.map(s=>{if(!s.features)return {label:s.label,state:'não consultado'};if(s.label==='Lagos'){const found=s.features.filter(f=>d3.geoContains(f,geo));return {label:s.label,state:found.length?'catalogado':'sem registro nesta escala',names:found.map(name)};}return {label:s.label,state:'proximidade não calculada'};});
 query.oninput=search;const link=document.createElement('a');link.href='https://www.naturalearthdata.com/';link.target='_blank';link.rel='noopener';link.textContent='Fonte: Natural Earth · domínio público';panel.append(link);
 return panel;
}};
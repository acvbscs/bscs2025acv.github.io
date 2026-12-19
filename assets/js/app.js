const $=s=>document.querySelector(s),NEW_DAYS=14,LIM=200;
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const st={files:[],dirs:[],sems:[],failed:[],root:null,loc:{k:'path',s:[]},hist:[{k:'path',s:[]}],hi:0,exp:new Set(['']),favs:new Set(ls.get('favs',[])),picked:new Set(),sel:null,vis:[],sort:{k:'name',d:1},limit:LIM,sig:''};
const el=(t,o={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(o))a in e?e[a]=v:e.setAttribute(a,v);e.append(...k);return e};
const fmt=b=>b>=1e9?(b/1e9).toFixed(2)+' GB':b>=1e6?(b/1e6).toFixed(1)+' MB':Math.max(1,Math.round(b/1e3))+' KB';
const enc=p=>p.split('/').map(encodeURIComponent).join('/');
const url=f=>f.release||f.base+enc(f.path),base=f=>f.name||f.path.split('/').pop();
const isNew=f=>Date.now()-Date.parse(f.added)<NEW_DAYS*864e5,nat=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
const theme=t=>{document.documentElement.dataset.theme=t;ls.set('theme',t);const b=$('#theme'),l=t==='dark'?'Switch to light theme':'Switch to dark theme';b.setAttribute('aria-label',l);b.title=l};
theme(ls.get('theme','dark'));$('#theme').onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
const NS='http://www.w3.org/2000/svg',ICON={folder:'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',chev:'M9 6l6 6-6 6'};
const svg=(d,s=18)=>{const n=document.createElementNS(NS,'svg'),p=document.createElementNS(NS,'path');for(const[a,v]of Object.entries({viewBox:'0 0 24 24',width:s,height:s,fill:'none',stroke:'currentColor','stroke-width':1.8,'aria-hidden':'true'}))n.setAttribute(a,v);p.setAttribute('d',d);n.append(p);return n};
async function load(){
  st.sems=await (await fetch('config/semesters.json')).json();
  const res=await Promise.allSettled(st.sems.map(async s=>{const m=await (await fetch(s.base+'manifest.json')).json();(m.dirs||[]).forEach(p=>st.dirs.push({sem:s.label,path:p}));return m.files.map(f=>({...f,sem:s.label,base:s.base,key:s.label+'/'+f.path}))}));
  res.forEach((r,i)=>r.status==='fulfilled'?st.files.push(...r.value):st.failed.push(st.sems[i].label));
  build();render();
}
function build(){
  const root={n:'This drive',p:[],d:new Map(),f:[]};
  const node=segs=>{let c=root;for(const s of segs){if(!c.d.has(s))c.d.set(s,{n:s,p:[...c.p,s],d:new Map(),f:[]});c=c.d.get(s)}return c};
  st.sems.forEach(s=>node([s.label]));st.dirs.forEach(d=>node([d.sem,...d.path.split('/')]));
  st.files.forEach(f=>{const g=f.path.split('/');g.pop();node([f.sem,...g]).f.push(f)});st.root=root;
}
const at=segs=>segs.reduce((c,s)=>c&&c.d.get(s),st.root);
function stats(n){if(n._s)return n._s;let f=n.f.length,s=n.f.reduce((a,x)=>a+x.size,0),d=n.f.reduce((a,x)=>x.added>a?x.added:a,''),fo=0;for(const c of n.d.values()){const t=stats(c);f+=t.f;s+=t.s;fo+=1+t.fo;if(t.d>d)d=t.d}return n._s={f,s,d,fo}}
function go(loc,push=true){
  $('#q').value='';if(push){st.hist=st.hist.slice(0,st.hi+1);st.hist.push(loc);st.hi++}
  st.loc=loc;st.sel=null;$('#dl').textContent='';
  if(loc.k==='path')loc.s.forEach((_,i)=>st.exp.add(loc.s.slice(0,i+1).join('/')));
  if(loc.k==='recent')st.sort={k:'added',d:-1};
  render();
}
const nav=d=>{const i=st.hi+d;if(i>=0&&i<st.hist.length){st.hi=i;go(st.hist[i],false)}};
function items(){
  const q=$('#q').value.trim().toLowerCase(),L=st.loc;let dirs=[],files=[],flat=false;
  if(q){flat=true;files=st.files.filter(f=>(f.sem+'/'+f.path).toLowerCase().includes(q))}
  else if(L.k==='recent'){flat=true;files=st.files.filter(isNew)}
  else if(L.k==='favs'){flat=true;files=st.files.filter(f=>st.favs.has(f.key))}
  else{const n=at(L.s)||st.root;dirs=[...n.d.values()].sort((a,b)=>nat(a.n,b.n));files=[...n.f]}
  const{k,d}=st.sort,c={name:(a,b)=>nat(base(a),base(b)),added:(a,b)=>a.added.localeCompare(b.added),size:(a,b)=>a.size-b.size,type:(a,b)=>a.type.localeCompare(b.type)||nat(base(a),base(b))}[k];
  files.sort((a,b)=>d*c(a,b));if(k==='name'&&d<0)dirs.reverse();
  return{dirs,files,flat};
}
function render(){
  const q=$('#q').value.trim(),sig=[JSON.stringify(st.loc),q,st.sort.k,st.sort.d].join('|');if(sig!==st.sig){st.sig=sig;st.limit=LIM}
  const{dirs,files,flat}=items(),rows=dirs.map(dirRow),shown=files.slice(0,st.limit);st.vis=shown;
  shown.forEach(x=>rows.push(row(x,flat)));
  if(files.length>shown.length)rows.push(el('li',{className:'more'},el('button',{className:'pill',type:'button',textContent:`Show more (${files.length-shown.length} remaining)`,onclick:()=>{st.limit+=LIM;render()}})));
  $('#list').replaceChildren(...rows);$('#empty').hidden=rows.length>0;
  const atRoot=st.loc.k==='path'&&!st.loc.s.length&&!q;$('#hero').hidden=!atRoot;
  tree();addr(q);
  $('#quick').replaceChildren(...[['recent','Recent'],['favs','Favorites']].map(([k,l])=>el('button',{type:'button',textContent:l,'aria-current':st.loc.k===k&&!q,onclick:()=>go({k})})));
  $('#back').disabled=st.hi===0;$('#fwd').disabled=st.hi>=st.hist.length-1;$('#up').disabled=st.loc.k==='path'&&!st.loc.s.length&&!q;
  const n=st.picked.size,sz=st.files.filter(f=>st.picked.has(f.key)).reduce((a,f)=>a+f.size,0),cur=st.loc.k==='path'&&!q&&st.loc.s.length?at(st.loc.s):null;
  $('#sel').hidden=!st.selecting;$('#nsel').textContent=`${n} selected`;document.body.toggleAttribute('data-sel',!!st.selecting);
  $('#all').checked=st.vis.length>0&&st.vis.every(x=>st.picked.has(x.key));
  document.querySelectorAll('[data-k]').forEach(b=>{b.removeAttribute('aria-sort');if(b.dataset.k===st.sort.k)b.setAttribute('aria-sort',st.sort.d>0?'ascending':'descending')});
  $('#count').textContent=`${dirs.length+files.length} item${dirs.length+files.length===1?'':'s'}${st.failed.length?` · Couldn't load: ${st.failed.join(', ')}`:''}`;
  $('#selinfo').textContent=n?`${n} selected · ${fmt(sz)}`:'';
  if(!st.sel)summary(dirs,files,q);
}
const dots=()=>{const n=document.createElementNS(NS,'svg');for(const[a,v]of Object.entries({viewBox:'0 0 24 24',width:18,height:18,fill:'currentColor','aria-hidden':'true'}))n.setAttribute(a,v);for(const y of[5,12,19]){const c=document.createElementNS(NS,'circle');c.setAttribute('cx',12);c.setAttribute('cy',y);c.setAttribute('r',1.8);n.append(c)}return n};
function kebab(label,getItems){
  const b=el('button',{className:'kb',type:'button','aria-haspopup':'menu','aria-expanded':'false','aria-label':label},dots());
  b.onclick=e=>{e.stopPropagation();if(menuBtn===b&&!$('#menu').hidden){closeMenu();return}const r=b.getBoundingClientRect();openMenu(getItems(),r.right,r.bottom+2,b,true)};return b;
}
function dirRow(n){
  const s=stats(n),items=()=>dirItems(n);
  return el('li',{className:'tr dir',oncontextmenu:e=>{e.preventDefault();openMenu(items(),e.clientX,e.clientY,null)}},el('span'),
    el('div',{className:'nm'},el('button',{className:'pick',type:'button',onclick:()=>go({k:'path',s:n.p})},svg(ICON.folder,26),el('span',{className:'t',textContent:n.n}))),
    el('span',{className:'c-date',textContent:s.d||'—'}),el('span',{className:'c-type',textContent:'Folder'}),el('span',{className:'c-size',textContent:s.f?fmt(s.s):'Empty'}),kebab('More actions for '+n.n,items));
}
function row(x,flat){
  const cb=el('input',{type:'checkbox',checked:st.picked.has(x.key),'aria-label':'Select '+base(x),onchange:e=>{e.target.checked?st.picked.add(x.key):st.picked.delete(x.key);render()}});
  const lbl=el('span',{},el('span',{className:'t',textContent:base(x)}),...(flat?[el('small',{textContent:x.sem+(x.path.includes('/')?' › '+x.path.split('/').slice(0,-1).join(' › '):'')})]:[]));
  const nm=el('div',{className:'nm'},el('button',{className:'pick',type:'button',ondblclick:()=>canView(x)&&fullView(x),onclick:()=>pick(x)},el('span',{className:'ic',textContent:x.type.slice(0,4).toUpperCase()}),lbl));
  if(isNew(x))nm.append(el('span',{className:'new',textContent:'New'}));
  if(st.favs.has(x.key))nm.append(el('span',{className:'fav','aria-label':'Favorite',role:'img',textContent:'★'}));
  const items=()=>fileItems(x,flat);
  return el('li',{className:'tr','aria-selected':st.sel===x.key,oncontextmenu:e=>{e.preventDefault();openMenu(items(),e.clientX,e.clientY,null)}},cb,nm,el('span',{className:'c-date',textContent:x.added}),el('span',{className:'c-type',textContent:x.type.toUpperCase()}),el('span',{className:'c-size',textContent:fmt(x.size)}),kebab('More actions for '+base(x),items));
}
function tree(){
  const q=$('#q').value.trim(),cur=st.loc.k==='path'&&!q?st.loc.s.join('/'):null;
  const add=n=>{
    const key=n.p.join('/'),kids=[...n.d.values()].sort((a,b)=>nat(a.n,b.n)),open=st.exp.has(key),li=el('li',{role:'treeitem'}),r=el('div',{className:'tn'+(cur===key?' cur':'')});
    if(kids.length)li.setAttribute('aria-expanded',open);r.style.paddingLeft=(6+n.p.length*14)+'px';
    r.append(kids.length?el('button',{className:'caret',type:'button','aria-label':(open?'Collapse ':'Expand ')+n.n,onclick:()=>{open?st.exp.delete(key):st.exp.add(key);render()}},svg(ICON.chev,14)):el('span',{className:'caret'}),
      el('button',{className:'tl',type:'button',title:n.n,onclick:()=>go({k:'path',s:n.p})},svg(ICON.folder,16),el('span',{textContent:n.n})));
    li.append(r);if(open&&kids.length){const u=el('ul',{role:'group'});kids.forEach(k=>u.append(add(k)));li.append(u)}return li;
  };
  $('#tree').replaceChildren(add(st.root));
}
function addr(q){
  const L=st.loc,b=(t,loc)=>el('button',{type:'button',textContent:t,onclick:()=>go(loc)}),sp=()=>el('span',{className:'sep',textContent:'›'}),p=[b('This drive',{k:'path',s:[]})];
  if(q)p.push(sp(),el('span',{className:'cur',textContent:`Search results for “${q}”`}));
  else if(L.k==='path'){const k=L.s.length>2?L.s.length-2:0;if(k)p.push(sp(),b('…',{k:'path',s:L.s.slice(0,k)}));L.s.forEach((s,i)=>{if(i>=k)p.push(sp(),b(s,{k:'path',s:L.s.slice(0,i+1)}))})}
  else p.push(sp(),el('span',{className:'cur',textContent:L.k==='recent'?'Recent':'Favorites'}));
  $('#addr').replaceChildren(...p);
}
function summary(dirs,files,q){
  const L=st.loc,n=L.k==='path'&&!q?at(L.s)||st.root:null,s=n&&stats(n),dl=el('dl',{}),add=(k,v)=>dl.append(el('dt',{textContent:k}),el('dd',{textContent:v}));
  add('Location',n?n.n:q?'Search results':L.k==='recent'?'Recent':'Favorites');add('Folders',String(n?s.fo:dirs.length));add('Files',String(n?s.f:files.length));add('Size',fmt(n?s.s:files.reduce((a,f)=>a+f.size,0)));
  $('#detail').replaceChildren(dl,el('p',{className:'empty',textContent:'Select a file to preview it.'}));
}
function pick(x){st.sel=x.key;show(x);render();if(matchMedia('(max-width:900px)').matches)$('#detail').scrollIntoView({behavior:'smooth',block:'start'})}
async function zip(list,file,nameOf){
  const ok=list.filter(f=>!f.release),big=list.filter(f=>f.release),s=$('#dl'),sz=ok.reduce((a,f)=>a+f.size,0);
  if(!ok.length){s.textContent='Nothing to zip. These files are download-only.';return}
  if(sz>3e8&&!confirm(`This zip is ${fmt(sz)}. Large zips can fail on phones. Continue?`))return;
  try{
    const{downloadZip}=await import('../vendor/client-zip.js');let n=0;
    async function* gen(){
      for(const f of ok){s.textContent=`Zipping ${++n} of ${ok.length}…`;const r=await fetch(url(f));if(!r.ok)throw new Error(f.path);yield{name:nameOf(f),input:r,lastModified:new Date(f.added)}}
      if(big.length)yield{name:'_NOT_INCLUDED.txt',input:'These files are too large for the zip. Download them separately:\n\n'+big.map(f=>`${f.path}\n${f.release}\n`).join('\n')}}
    const blob=await downloadZip(gen()).blob(),a=el('a',{href:URL.createObjectURL(blob),download:file});
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
    s.textContent=`Downloaded ${file}${big.length?` (${big.length} large file${big.length>1?'s':''} listed in _NOT_INCLUDED.txt)`:''}.`;
  }catch(e){s.textContent=`Couldn't finish the zip${e.message?` at ${e.message}`:''}. Try again, or download files one by one.`}
}
async function pdfView(box,u){
  const msg=el('p',{textContent:'Loading preview…'});box.append(msg);
  try{
    const pdfjs=await import('../vendor/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdf.worker.min.mjs',import.meta.url).href;
    const doc=await pdfjs.getDocument({url:u}).promise;let n=0;msg.remove();
    const more=el('button',{className:'btn2',type:'button'});box.append(more);
    const next=async()=>{for(let k=0;k<5&&n<doc.numPages;k++){const pg=await doc.getPage(++n),vp=pg.getViewport({scale:1.4}),c=el('canvas',{});c.width=vp.width;c.height=vp.height;c.style.cssText='width:100%;display:block';box.insertBefore(c,more);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}
      more.hidden=n>=doc.numPages;more.textContent=`Show more pages (${n} of ${doc.numPages})`};
    more.onclick=next;await next();
  }catch{msg.isConnected||box.append(msg);msg.textContent="Couldn't render this PDF here. Download it to read it."}
}
function show(x){
  const u=url(x),pv=el('div',{className:'pv'});
  if(x.release)pv.append(el('p',{textContent:'This file is too large to preview. Download it instead.'}));
  else if(x.preview)pdfView(pv,x.base+enc(x.preview));
  else if(x.type==='pdf')pdfView(pv,u);
  else if(['png','jpg','jpeg','gif','webp','svg'].includes(x.type))pv.append(el('img',{src:u,alt:x.path}));
  else if(['txt','md','csv','py','js','c','cpp','java'].includes(x.type)){const p=el('pre',{textContent:'Loading…'});pv.append(p);fetch(u).then(r=>r.text()).then(t=>p.textContent=t.slice(0,20000)).catch(()=>p.textContent="Couldn't load this preview.")}
  else pv.append(el('p',{textContent:'No preview for this file type yet. Download it to open it.'}));
  const dl=el('dl',{});[['Name',base(x)],['Type',x.type.toUpperCase()],['Size',fmt(x.size)],['Semester',x.sem],['Added',x.added]].forEach(([k,v])=>dl.append(el('dt',{textContent:k}),el('dd',{textContent:v})));
  const canView=!x.release&&(x.preview||x.type==='pdf');
  $('#detail').replaceChildren(pv,dl,...(canView?[el('button',{className:'pill wide',type:'button',textContent:'Open full view',onclick:()=>fullView(x)})]:[]),el('a',{className:'btn',href:u,download:'',textContent:'Download file'}));
}
let vtok=0,vprev=null,curV=null;
async function fullView(x){
  const u=x.preview?x.base+enc(x.preview):url(x),body=$('#vbody'),tok=++vtok;
  vprev=document.activeElement;$('#vtitle').textContent=base(x);$('#vdl').href=url(x);$('#viewer').hidden=false;document.body.style.overflow='hidden';$('#vclose').focus();
  body.replaceChildren(el('p',{className:'empty',textContent:'Loading…'}));
  try{
    const pdfjs=await import('../vendor/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdf.worker.min.mjs',import.meta.url).href;
    const doc=await pdfjs.getDocument({url:u}).promise;if(tok!==vtok)return;
    const Z=[.5,.75,1,1.25,1.5,2,3];let zi=2;const cssW=()=>Math.max(200,Math.min(body.clientWidth-32,900))*Z[zi];
    const build=()=>{
      curV&&(curV.alive=false,curV.io&&curV.io.disconnect());const me=curV={alive:true,io:null},dpr=Math.min(devicePixelRatio||1,2);
      body.replaceChildren();$('#vz').textContent=Math.round(Z[zi]*100)+'%';
      me.io=new IntersectionObserver(es=>es.forEach(async e=>{
        if(!e.isIntersecting)return;const w=e.target;me.io.unobserve(w);
        const pg=await doc.getPage(+w.dataset.n);if(!me.alive)return;
        const s=cssW()/pg.getViewport({scale:1}).width,vp=pg.getViewport({scale:s*dpr}),c=el('canvas',{});
        c.width=vp.width;c.height=vp.height;c.style.width=cssW()+'px';c.style.height=vp.height/dpr+'px';w.style.minHeight='';w.replaceChildren(c);
        await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}),{root:body,rootMargin:'800px'});
      for(let n=1;n<=doc.numPages;n++){const w=el('div',{className:'pg','data-n':n});w.style.width=cssW()+'px';w.style.minHeight=cssW()*1.41+'px';body.append(w);me.io.observe(w)}
    };
    $('#vout').onclick=()=>{if(zi>0){zi--;build()}};$('#vin').onclick=()=>{if(zi<Z.length-1){zi++;build()}};build();
  }catch{if(tok===vtok)body.replaceChildren(el('p',{className:'empty',textContent:"Couldn't render this PDF here. Use the download button."}))}
}
function closeView(){curV&&(curV.alive=false,curV.io&&curV.io.disconnect());$('#viewer').hidden=true;document.body.style.overflow='';vtok++;vprev&&vprev.focus&&vprev.focus()}
$('#vclose').onclick=closeView;
document.addEventListener('keydown',e=>{if($('#viewer').hidden)return;if(e.key==='Escape')closeView();else if(e.key==='+'||e.key==='=')$('#vin').click();else if(e.key==='-')$('#vout').click()});


$('#back').onclick=()=>nav(-1);$('#fwd').onclick=()=>nav(1);
$('#up').onclick=()=>go(st.loc.k==='path'&&!$('#q').value?{k:'path',s:st.loc.s.slice(0,-1)}:{k:'path',s:[]});
$('#q').addEventListener('input',()=>{st.sel=null;render()});
$('#head').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)sortBy(b.dataset.k)});
const view=v=>{document.body.dataset.view=v;$('#vd').setAttribute('aria-pressed',v==='details');$('#vi').setAttribute('aria-pressed',v==='icons');ls.set('view',v)};
$('#vd').onclick=()=>view('details');$('#vi').onclick=()=>view('icons');view(ls.get('view','details'));
$('#all').onchange=e=>{st.vis.forEach(x=>e.target.checked?st.picked.add(x.key):st.picked.delete(x.key));render()};
const canView=x=>!x.release&&(x.preview||x.type==='pdf');
function sortBy(k){st.sort=st.sort.k===k?{k,d:-st.sort.d}:{k,d:k==='added'?-1:1};render()}
const zipSel=()=>zip(st.files.filter(f=>st.picked.has(f.key)),'selected-files.zip',f=>f.sem+'/'+f.path);
const inside=s=>{const sem=s[0],rel=s.slice(1).join('/'),pre=rel?rel+'/':'';return st.files.filter(f=>f.sem===sem&&f.path.startsWith(pre))};
const folderZip=s=>{const d=s[s.length-1],pre=s.length>1?s.slice(1).join('/')+'/':'';zip(inside(s),d+'.zip',f=>d+'/'+f.path.slice(pre.length))};
function dlFile(x){const a=el('a',{href:url(x),download:base(x)});document.body.append(a);a.click();a.remove()}
async function copyLink(x){const u=new URL(url(x),location.href).href;try{await navigator.clipboard.writeText(u);$('#dl').textContent='Link copied.'}catch{$('#dl').textContent='Copy failed. Link: '+u}}
function showIn(x){go({k:'path',s:[x.sem,...x.path.split('/').slice(0,-1)]});st.sel=x.key;show(x);render()}
function fileItems(x,flat){
  const p=st.picked.has(x.key),f=st.favs.has(x.key);
  return[{label:'Preview',fn:()=>pick(x)},{label:'Open full view',fn:()=>fullView(x),off:!canView(x)},{label:'Download',fn:()=>dlFile(x)},{sep:1},
    {label:p?'Deselect':'Select',fn:()=>{st.selecting=true;p?st.picked.delete(x.key):st.picked.add(x.key);render()}},
    {label:f?'Remove from favorites':'Add to favorites',fn:()=>{f?st.favs.delete(x.key):st.favs.add(x.key);ls.set('favs',[...st.favs]);render()}},
    {label:'Copy link',fn:()=>copyLink(x)},...(flat?[{sep:1},{label:'Show in folder',fn:()=>showIn(x)}]:[])];
}
function dirItems(n){const has=stats(n).f>0;return[{label:'Open',fn:()=>go({k:'path',s:n.p})},{label:'Download folder',fn:()=>folderZip(n.p),off:!has},{sep:1},{label:'Select all files inside',fn:()=>{st.selecting=true;inside(n.p).forEach(f=>st.picked.add(f.key));render()},off:!has}]}
function moreItems(){
  const n=st.picked.size,L=st.loc,node=L.k==='path'&&!$('#q').value.trim()&&L.s.length?at(L.s):null,sel=!!st.selecting;
  const exit=()=>{st.selecting=false;st.picked.clear();render()};
  return[...(sel?[{label:'Select all',fn:()=>{st.vis.forEach(x=>st.picked.add(x.key));render()},off:!st.vis.length},{label:'Clear selection',fn:()=>{st.picked.clear();render()},off:!n},
      {label:n?`Download selected (${n})`:'Download selected',fn:zipSel,off:!n},{label:'Exit selection mode',fn:exit}]:[{label:'Select files',fn:()=>{st.selecting=true;render()}}]),{sep:1},
    {label:'Download this folder',fn:()=>folderZip(L.s),off:!(node&&stats(node).f)},{sep:1},
    ...[['name','Name'],['added','Date added'],['type','Type'],['size','Size']].map(([k,l])=>({label:'Sort by '+l.toLowerCase(),radio:1,on:st.sort.k===k,fn:()=>sortBy(k)}))];
}
let menuBtn=null;
function openMenu(items,x,y,btn,right){
  closeMenu();const m=$('#menu');menuBtn=btn||null;if(btn)btn.setAttribute('aria-expanded','true');
  m.replaceChildren(...items.map(i=>{if(i.sep)return el('div',{className:'msep',role:'separator'});
    const b=el('button',{className:'mi',type:'button',role:i.radio?'menuitemradio':'menuitem',disabled:!!i.off,textContent:i.label,onclick:()=>{closeMenu();i.fn()}});if(i.radio)b.setAttribute('aria-checked',!!i.on);return b}));
  m.hidden=false;const w=m.offsetWidth,h=m.offsetHeight;m.style.left=Math.max(8,Math.min(right?x-w:x,innerWidth-w-8))+'px';m.style.top=Math.max(8,Math.min(y,innerHeight-h-8))+'px';
  const f=m.querySelector('.mi:not(:disabled)');f&&f.focus({preventScroll:true});
}
function closeMenu(restore){const m=$('#menu');if(m.hidden)return;m.hidden=true;if(menuBtn){menuBtn.setAttribute('aria-expanded','false');if(restore&&menuBtn.isConnected)menuBtn.focus()}menuBtn=null}
$('#more').onclick=e=>{const b=$('#more');if(menuBtn===b&&!$('#menu').hidden){closeMenu();return}const r=b.getBoundingClientRect();openMenu(moreItems(),r.right,r.bottom+2,b,true)};
document.addEventListener('mousedown',e=>{if(!$('#menu').hidden&&!e.target.closest('#menu')&&!e.target.closest('.kb,#more'))closeMenu()});
$('#menu').addEventListener('keydown',e=>{
  const it=[...$('#menu').querySelectorAll('.mi:not(:disabled)')],i=it.indexOf(document.activeElement),go_=n=>{e.preventDefault();it[n].focus()};
  if(e.key==='Escape'){e.preventDefault();closeMenu(true)}else if(e.key==='ArrowDown')go_((i+1)%it.length);else if(e.key==='ArrowUp')go_((i-1+it.length)%it.length);
  else if(e.key==='Home')go_(0);else if(e.key==='End')go_(it.length-1);else if(e.key==='Tab')closeMenu(true);
});
addEventListener('resize',()=>closeMenu());document.addEventListener('scroll',()=>closeMenu(),true);

document.addEventListener('keydown',e=>{if(e.key==='Escape'&&st.selecting&&$('#menu').hidden&&$('#viewer').hidden){st.selecting=false;st.picked.clear();render()}},true);
load().catch(()=>{$('#empty').hidden=false;$('#empty').textContent="Couldn't load the file list. Refresh to try again."});


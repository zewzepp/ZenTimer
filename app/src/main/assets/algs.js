/* Zen Algorithms: a category menu first (F2L, AF2L, OLL, PLL, VLS, ZBLL), then the list of that category.
   F2L, OLL, PLL are built in; Advanced F2L, VLS and ZBLL load on demand from algdata.js. Cards are added a screenful at a time. */
(function(){
'use strict';
const RAW=["U R U' R'","y' R' U' R","y' U' R' U R","R U R'","U' R U R' U2 R U' R'","U' R U2 R' U2 R U' R'","y' U R' U' R U2 R' U R","y' U R' U2 R U2 R' U R","y' U R' U' R U' R' U' R","U' R U2 R' U F' U' F",
"y' U R' U R U' R' U' R","U' R U R' U R U R'","R' U2 R2 U R2 U R","U' R U' R' U R U R'","y' R' U R U' y U' R U R'","R U2 R' U' R U R'","R U' R' U2 F' U' F","y' R' U2 R U R' U' R","U R U2 R' U R U' R'","U2 R U R' U R U' R'",
"y' U' R' U2 R U' R' U R","y' U2 R' U' R U' R' U R","R U R' U2 R U R' U' R U R'","y' R' U' R U2 R' U' R U R' U' R","U' R' F R F' R U R'","R U' R' U R U' R'","y' R' U' R U R' U' R","U R U' R' F R' F' R","y' R' U R U' R' U R","R U R' U' R U R'",
"R U' R' y' R' U2 R","U' R U' R' U2 R U' R'","U2 R U R' y' U' R' U R","R U R' U' R U R' U' R U R'","U' R U2 R' U R U R'","U F' U' F U' R U R'","R U' R' U' R U R' U2 R U' R'","R U' R' U y' R' U' R U' R' U' R","R2 U2 F R2 F' U2 R' U R'","R U' R' U R U2 R' U R U' R'","R U' R' F' L' U2 L F"];
const COL={'0,1,0':'#ffd23f','0,-1,0':'#f5f5f5','0,0,1':'#25c26e','1,0,0':'#ff8a1f','-1,0,0':'#ef4444','0,0,-1':'#2f7bff'},GRAY='#4a4a4a';
const CW={x:v=>[v[0],v[2],-v[1]],y:v=>[-v[2],v[1],v[0]],z:v=>[v[1],-v[0],v[2]]};
const MV={R:['x',p=>p[0]>0,1],L:['x',p=>p[0]<0,3],U:['y',p=>p[1]>0,1],D:['y',p=>p[1]<0,3],F:['z',p=>p[2]>0,1],B:['z',p=>p[2]<0,3],r:['x',p=>p[0]>=0,1],l:['x',p=>p[0]<=0,3],u:['y',p=>p[1]>=0,1],d:['y',p=>p[1]<=0,3],f:['z',p=>p[2]>=0,1],b:['z',p=>p[2]<=0,3]};
function solved(){const s=[];for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(const n of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
 const q=[x+n[0],y+n[1],z+n[2]];if(q.some(c=>Math.abs(c)>1))s.push({p:[x,y,z],h:[x,y,z],n,c:COL[n],isF2L:(x==1&&z==1&&(y==-1||y==0))});}return s}
function turn(s,t){const m=t[0],k=t[1]=="2"?2:t[1]=="'"?3:1,[ax,f,r]=MV[m];for(let i=0;i<k*r;i++)for(const q of s)if(f(q.p)){q.p=CW[ax](q.p);q.n=CW[ax](q.n)}}
const inv=a=>a.split(' ').reverse().map(t=>t[1]=="'"?t[0]:t[1]=="2"?t:t[0]+"'");
function slots(){return solved().filter(q=>q.n[1]==1||q.n[2]==1||q.n[0]==1)}
const SLOTS=slots(),key=(p,n)=>p+'|'+n;
const DIR={R:[1,0,0],L:[-1,0,0],U:[0,1,0],D:[0,-1,0],F:[0,0,1],B:[0,0,-1]},LET=v=>Object.keys(DIR).find(k=>DIR[k].join()==v.join());
function toAbs(alg){let O=v=>v;const out=[];for(const t of alg.replace(/2'/g,'2').split(' ')){const m=t[0],f=t.slice(1);
 if('xyz'.includes(m)){const n=f=="'"?1:f=="2"?2:3,P=O;O=v=>{let w=v;for(let i=0;i<n;i++)w=CW[m](w);return P(w)};continue}{const U0=m.toUpperCase(),L0=LET(O(DIR[U0]));out.push((m==U0?L0:L0.toLowerCase())+f)}}return out}
function colors0(alg){const s=solved(),set=inv(toAbs(alg).join(' '));set.forEach(t=>turn(s,t));const m={};
 for(const q of s){
  let col = GRAY;
  if(q.isF2L) {
    col = q.c;
  } else {
    const isFrontGreen = (q.n[2] == 1 && q.p[1] <= 0 && q.p[0] <= 0);
    const isRightOrange = (q.n[0] == 1 && q.p[1] <= 0 && q.p[2] <= 0);
    if(isFrontGreen || isRightOrange) col = q.c;
  }
  m[key(q.p,q.n)] = col;
 }
 return{m,set}}
const _cm=new Map(),colors=a=>{let r=_cm.get(a);if(!r){r=colors0(a);_cm.set(a,r)}return r};
const P=v=>[(v[0]-v[2])*.866,-v[1]+(v[0]+v[2])*.5];
function polys(){return SLOTS.map(q=>{const ax=q.n.findIndex(c=>c),t=[0,1,2].filter(i=>i!=ax),h=.45,pts=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>{const v=[q.p[0]+q.n[0]*.5,q.p[1]+q.n[1]*.5,q.p[2]+q.n[2]*.5];v[t[0]]+=a*h;v[t[1]]+=b*h;return P(v).map(c=>c.toFixed(3)).join(',')}).join(' ');return{pts,k:key(q.p,q.n)}})}
const PG=polys();
const svgStr=m=>PG.map(g=>`<polygon points="${g.pts}" fill="${m[g.k]||GRAY}"/>`).join('');

// previews for the advanced sets: the case is the first listed algorithm undone on a solved cube
const HUE={U:COL['0,1,0'],D:COL['0,-1,0'],F:COL['0,0,1'],R:COL['1,0,0'],L:COL['-1,0,0'],B:COL['0,0,-1']};
function caseOf(a){const s=PLLC.solved();PLLC.apply(s,PLLC.inverse(a));return PLLC.fixOrient(s)}
const TOFR={FL:"y'",BL:'y2',BR:'y'};// turn that brings a slot to the front right
// which F2L slots a state leaves unsolved, e.g. "FR" or "BL FR"
function openSlots(s){const bad=new Set(),at=new Map();for(const q of s){const k=q.p.join();at.set(k,(at.get(k)||[]).concat(q))}
 for(const g of at.values()){const f=g.map(q=>q.f);if(g.length>1&&!f.includes('U')&&g.some(q=>q.n.join()!=DIR[q.f].join()))bad.add(f.filter(x=>x!='D').sort().join(''))}return[...bad].sort().join(' ')}
// skip listed algorithms that don't fit the case: VLS leaves one slot open (front-right preferred), AF2L follows the majority of its first few
function sample(id,algs){const ev=a=>{try{const s=caseOf(a);return{s,o:openSlots(s)}}catch(_){return null}};
 if(id=='adv'){const all=algs.slice(0,5).map(ev).filter(Boolean),n=o=>all.filter(x=>x.o==o).length;return all.sort((a,b)=>n(b.o)-n(a.o))[0]}
 let alt=null;for(const a of algs){const x=ev(a);if(!x)continue;if(id=='zbll'){if(!x.o)return x}else{if(x.o=='FR')return x;if(!alt&&TOFR[x.o])alt=x}}return alt}
function topView(s){let h='';for(const q of s){if(q.p[1]!=1||q.n[1]<0)continue;const[x,,z]=q.p,[a,b,c]=q.n;
 const r=b?[x+1,z+1,.92,.92]:a?[a>0?3.08:-.5,z+1,.34,.92]:[x+1,c>0?3.08:-.5,.92,.34];
 h+=`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx=".1" fill="${HUE[q.f]}"/>`}return`<svg viewBox="-.6 -.6 4.12 4.12">${h}</svg>`}
const pvc=new Map();
function thumb(id,c,sl){const k=id+c.k+sl;if(pvc.has(k))return pvc.get(k);const x=sample(id,c.v[sl]);let h='';
 if(x){if(id=='zbll')h=topView(x.s);else{
  const turn=id=='vls'?TOFR[x.o]:TOFR[['FR','FL','BL','BR'][sl]];if(turn)PLLC.apply(x.s,turn);
  const top=new Set(x.s.filter(q=>q.f=='U').map(q=>q.p.join())),m={};
  for(const q of x.s)if(!top.has(q.p.join())||(id=='vls'&&q.f=='U'))m[key(q.p,q.n)]=HUE[q.f];
  h='<svg viewBox="-3.2 -3.6 6.4 6.9">'+svgStr(m)+'</svg>'}}
 pvc.set(k,h);return h}

const SETS=[
 {id:'f2l',n:'F2L',s:'F2L',c:RAW.map((a,i)=>({k:'F2L '+(i+1),a:[a],svg:'<svg viewBox="-3.2 -3.6 6.4 6.9">'+svgStr(colors(a).m)+'</svg>'}))},
 {id:'adv',n:'Advanced F2L',s:'AF2L',c:[],cnt:54},
 {id:'oll',n:'OLL',s:'OLL',c:LL.list('oll').map((c,i)=>({k:c.k,a:[c.alg],svg:LL.mini('oll',i)}))},
 {id:'pll',n:'PLL',s:'PLL',c:PLLC.CASES.map((c,i)=>({k:c.name+' perm',a:[c.alg],svg:LL.mini('pll',i)}))},
 {id:'vls',n:'VLS',s:'VLS',c:[],cnt:189},
 {id:'zbll',n:'ZBLL',s:'ZBLL',c:[],cnt:472}];
const SL=['Front Right','Front Left','Back Left','Back Right'],SHOW=3,CH=10;
const BL={f2l:'First two layers',adv:'Advanced F2L cases',oll:'Orient the last layer',pll:'Permute the last layer',vls:'Last slot + orientation',zbll:'Last layer, edges oriented'};
const R=document.querySelector('#valgs .al');
let cur=0,built=false,fl='',q='',slot=0,gen=0,rows=[],shown=0,io=null,so=null,at=new Map();
const esc=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const copy=(a,el)=>{try{if(window.ZenNative&&ZenNative.copy)ZenNative.copy(a);else navigator.clipboard.writeText(a)}catch(_){}
 try{SFX.play('save')}catch(_){}
 el.classList.add('ok');setTimeout(()=>el.classList.remove('ok'),700)};
// the big data file is fetched and parsed only when a lazy category is opened
function load(S){if(S.c.length)return Promise.resolve();
 return new Promise(ok=>{const done=()=>{const d=window.ALGDATA&&ALGDATA[S.id]||[];S.c=d.map(r=>({k:r[0],g:r[1],u:r[2],v:r[3]}));ok()};
  if(window.ALGDATA)return done();
  const s=document.createElement('script');s.src='algdata.js';s.onload=done;s.onerror=()=>ok();document.head.appendChild(s)})}
const code=a=>`<div class="al-r"><code data-a="${esc(a)}">${esc(a)}</code><button class="al-cp" type="button" aria-label="Copy algorithm">Copy</button></div>`;
const MASK={adv:'EDGES:----IIII----,CORNERS:----IIII,CENTERS:------',vls:'EDGES:----OOOO----,CORNERS:----OOOO,CENTERS:------',zbll:'EDGES:----PPPP----,CORNERS:----PPPP,CENTERS:-----D'};
const cubing=()=>window.TwistyPlayer?Promise.resolve():new Promise(ok=>{const s=document.createElement('script');s.src='cubing.js';s.onload=s.onerror=ok;document.head.appendChild(s)});
function closePv(){const o=R.querySelector('.al-pv');if(o){o.previousElementSibling.classList.remove('open');o.remove()}}
function pv(row){const was=row.nextElementSibling&&row.nextElementSibling.classList.contains('al-pv'),alg=row.firstChild.dataset.a,id=SETS[cur].id;closePv();if(was)return;
 row.classList.add('open');const box=document.createElement('div');box.className='al-pv';box.textContent='Loading…';row.after(box);
 cubing().then(()=>{if(!box.isConnected)return;box.textContent='';
  try{box.appendChild(new TwistyPlayer({puzzle:'3x3x3',alg,experimentalSetupAnchor:'end',experimentalSetupAlg:'z2',experimentalStickeringMaskOrbits:MASK[id],visualization:'3D',background:'none',controlPanel:'bottom-row',hintFacelets:'none',viewerLink:'none'}))}
  catch(e){box.textContent='Preview could not load.'}})}
// cards: lazy sets show every algorithm of a case; built-in sets are one tap-to-copy row
function card(S,c,i){if(!S.cnt)return`<button class="al-c" data-i="${i}" type="button"><span class="al-img">${c.svg||''}</span><span class="al-t"><b>${esc(c.k)}</b>${c.a.map(a=>`<code>${esc(a)}</code>`).join('')}</span></button>`;
 const v=c.v[S.id=='adv'?slot:0];
 return`<div class="al-c al-x" data-i="${i}"><span class="al-img"></span><span class="al-t"><b>${esc(c.k)}<small>${esc(c.g)}</small></b>${c.u?`<em>setup ${esc(c.u)}</em>`:''}${v.slice(0,SHOW).map(code).join('')}${v.length>SHOW?`<button class="al-m" data-m="${v.length-SHOW}" type="button">+${v.length-SHOW} more</button>`:''}</span></div>`}
// diagrams are drawn only when their card nears the screen (and cached once drawn), about 6 ms per frame
let jobs=[],drawing=0;
function draw(){const end=performance.now()+6;while(jobs.length&&performance.now()<end)jobs.shift()();drawing=jobs.length?requestAnimationFrame(draw):0}
function watch(L){jobs=[];if(io)io.disconnect();if(so)so.disconnect();at=new Map();
 io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);const S=SETS[cur],r=at.get(e.target),el=e.target,sl=S.id=='adv'?slot:0;if(r){jobs.push(()=>{if(el.isConnected)el.innerHTML=thumb(S.id,r,sl)});if(!drawing)drawing=requestAnimationFrame(draw)}}),{root:L,rootMargin:'300px'});
 so=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))more(L)},{root:L,rootMargin:'700px'})}
function more(L){const S=SETS[cur];if(shown>=rows.length)return;const s=L.querySelector('.al-s');if(s)s.remove();
 const end=Math.min(rows.length,shown+CH),from=L.children.length;
 L.insertAdjacentHTML('beforeend',rows.slice(shown,end).map((c,i)=>card(S,c,shown+i)).join(''));
 if(S.cnt)[...L.children].slice(from).forEach(el=>{const i=+el.dataset.i,im=el.querySelector('.al-img');at.set(im,rows[i]);io.observe(im)});
 shown=end;if(shown<rows.length){const t=document.createElement('div');t.className='al-s';L.appendChild(t);so.observe(t)}}
function list(){const S=SETS[cur],L=R.querySelector('.al-l');L.scrollTop=0;closePv();watch(L);shown=0;
 const n=q.trim().toLowerCase();
 if(S.cnt&&!S.c.length){L.innerHTML='<p class="al-e">Loading…</p>';rows=[];return}
 rows=S.c.filter(c=>(!fl||c.g==fl)&&(!n||c.k.toLowerCase().includes(n)));
 L.innerHTML=rows.length?'':'<p class="al-e">No cases match.</p>';more(L)}
// search + group chips + slot chips exist only for the categories that use them
function filters(){const S=SETS[cur],H=R.querySelector('.al-fh');if(!H)return;
 const g=S.cnt?[...new Set(S.c.map(c=>c.g))]:[],hasG=g.length>1,hasS=S.id=='adv',F=R.querySelector('.al-f');
 if(!S.c.length&&S.cnt){F&&F.remove();return}
 let h='<input class="al-q" type="search" placeholder="Search, e.g. 12 or U 5" aria-label="Search cases" autocomplete="off" value="'+esc(q)+'">';
 if(hasG)h+='<div class="al-fc">'+[''].concat(g).map(v=>`<button type="button" data-g="${esc(v)}"${v==fl?' class="on"':''}>${v?esc(v):'All'}</button>`).join('')+'</div>';
 if(hasS)h+='<div class="al-fc al-sc">'+SL.map((v,i)=>`<button type="button" data-s="${i}"${i==slot?' class="on"':''}>${v}</button>`).join('')+'</div>';
 H.innerHTML=h?'<div class="al-f">'+h+'</div>':''}
function menu(){gen++;closePv();R.dataset.s='menu';R.querySelector('.al-ht').textContent='Algorithms'}
function open(i,push){cur=i;fl='';q='';slot=0;const my=++gen,S=SETS[i];R.dataset.s='list';R.querySelector('.al-ht').textContent=S.n;
 if(push)history.pushState({v:'algs',c:i},'');
 R.querySelector('.al-fh').innerHTML='';const L=R.querySelector('.al-l');L.innerHTML='';if(io)io.disconnect();if(so)so.disconnect();
 // let the screen change paint first, then fill the list
 requestAnimationFrame(()=>setTimeout(()=>load(S).then(()=>{if(my==gen&&cur==i&&R.dataset.s=='list'){filters();list()}})))}
function build(){built=true;
 R.innerHTML='<header class="al-h"><button class="pill close-btn" id="alHome" type="button" aria-label="Back"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button><h1 class="al-ht">Algorithms</h1><span></span></header>'+
 '<div class="al-menu"><p class="al-mt">Pick a set to browse</p><div class="al-grid">'+SETS.map((s,i)=>`<button class="al-cat" type="button" data-t="${i}"><b>${s.s}</b><small>${BL[s.id]}</small><em>${s.cnt||s.c.length} cases</em></button>`).join('')+'</div></div>'+
 '<div class="al-list"><div class="al-fh"></div><div class="al-l"></div></div>';
 R.dataset.s='menu';
 R.querySelector('#alHome').onclick=()=>history.back();
 R.querySelector('.al-grid').onclick=e=>{const t=e.target.closest('.al-cat');if(t)open(+t.dataset.t,true)};
 R.querySelector('.al-fh').oninput=e=>{if(!e.target.classList.contains('al-q'))return;q=e.target.value;list()};
 R.querySelector('.al-fh').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if('g' in b.dataset)fl=b.dataset.g;else if('s' in b.dataset)slot=+b.dataset.s;else return;
  const k=R.querySelector('.al-q'),v=k&&k.value;filters();const k2=R.querySelector('.al-q');if(k2)k2.value=v||'';list()};
 R.querySelector('.al-l').onclick=e=>{
  const m=e.target.closest('.al-m');
  if(m){const x=m.closest('.al-x'),S=SETS[cur],c=rows[+x.dataset.i],v=c.v[S.id=='adv'?slot:0];
   m.insertAdjacentHTML('beforebegin',v.slice(SHOW).map(code).join(''));m.remove();return}
  const r=e.target.closest('.al-r');if(r){if(e.target.closest('.al-cp'))return copy(r.firstChild.dataset.a,e.target);return pv(r)}
  const b=e.target.closest('.al-c[data-i]');if(b&&!b.classList.contains('al-x'))copy(rows[+b.dataset.i].a[0],b)}}
// entering Algorithms from home always starts at the menu; the back button / Android back goes list -> menu -> home
new MutationObserver(()=>{if(document.body.dataset.v!='algs')return;if(!built)build();else if(!(history.state&&history.state.c!=null))menu();
 setTimeout(()=>{const S=SETS.find(s=>s.cnt&&!s.c.length);if(S&&document.body.dataset.v=='algs')load(S)},450)}).observe(document.body,{attributes:true,attributeFilter:['data-v']});
addEventListener('popstate',e=>{if(document.body.dataset.v!='algs'||!built)return;const c=e.state&&e.state.c;c==null?menu():open(c,false)});
})();

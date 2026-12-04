/* Community: Messenger-style group chats, friends and private chats over the Firestore REST API.
   Android app only: it reuses the Google sign-in from sync.js and gets its ID token from ZenCloud.token(). */
(()=>{
const N=window.ZenCloud,$=i=>document.getElementById(i),LS=localStorage;
const PRJ='zentimerr',RN='projects/'+PRJ+'/databases/(default)/documents',API='https://firestore.googleapis.com/v1/'+RN;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>';
const IC={
 sv:svg('M12 8v5l3 2M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M9 2h6'),go:svg('M3 11l18-8-8 18-2-8z'),no:svg('M6 6l12 12M18 6L6 18'),ok:svg('M5 12l5 5 9-10'),
 cam:svg('M4 8h3l2-3h6l2 3h3v11H4zM12 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6'),usr:svg('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0'),
 usrs:svg('M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3'),sw:svg('M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7'),
 out:svg('M9 4H5v16h4M16 8l4 4-4 4M20 12H9'),mu:svg('M6 8a6 6 0 0 1 9-5M18 8c0 4 2 6 2 6H8M10 21h4M3 3l18 18'),bell:svg('M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4'),
 plus:svg('M12 5v14M5 12h14'),rp:svg('M9 14L4 9l5-5M4 9h9a7 7 0 0 1 7 7v3'),sh:svg('M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'),dn:svg('M6 9l6 6 6-6'),
 sr:svg('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M21 21l-5-5'),cp:svg('M9 9h11v11H9zM5 15V4h11'),tr:svg('M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14'),
 ed:svg('M4 20h4L19 9l-4-4L4 16zM13 7l4 4'),mo:svg('M5 12h.01M12 12h.01M19 12h.01'),crn:svg('M4 8l4 4 4-7 4 7 4-4-2 11H6z'),
 gt:svg('M4 7h16M4 12h16M4 17h10')};
const RXI={up:svg('M7 11v9H4v-9zM7 11l4-7c1.5 0 2.5 1 2 2.5L12.5 10H19a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.8 20H7'),hrt:svg('M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'),
 lol:svg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8.5 10h.01M15.5 10h.01M7.5 14h9a4.5 4.5 0 0 1-9 0z'),wow:svg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8.5 10h.01M15.5 10h.01M12 14.5a1.7 2 0 1 0 0 4 1.7 2 0 0 0 0-4'),
 fire:svg('M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z')};
/* Firestore value <-> plain object */
const V=v=>typeof v=='number'?{integerValue:String(Math.round(v))}:Array.isArray(v)?{arrayValue:{values:v.map(V)}}:{stringValue:String(v)};
const F=o=>{const f={};for(const k in o)if(o[k]!=null&&o[k]!=='')f[k]=V(o[k]);return f};
const D=f=>{const o={};for(const k in f){const v=f[k];o[k]=v.stringValue!=null?v.stringValue:v.integerValue!=null?+v.integerValue:v.timestampValue?Date.parse(v.timestampValue):v.arrayValue?(v.arrayValue.values||[]).map(x=>x.stringValue):null}return o};
const fm=ms=>{const s=ms/1000;return s>=60?Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0'):s.toFixed(2)};
const tmf=r=>r.p==3?'DNF':fm(r.t+(r.p==2?2000:0))+(r.p==2?'+2':'');
const isOpen=()=>document.body.dataset.v=='com';
const OKID=/^\d{5}zen$/i,EMO=['up','hrt','lol','wow','fire'];
let lastNew=0,tk='',tkAt=0,tkW=[],me=null,peer=null,fr=[],pf={},cur=null,since='',maxT=0,seen=new Set(),tm=0,hb=0,n=0,errT=0,grp=null,sub='',gv=0,sv=0,st=0,rpl=null,sw=0;

const busy=()=>!!(window.zenBusy&&zenBusy()),gap=()=>{const q=Date.now()-lastNew;return q<2e4?1200:q<6e4?2500:5000};
/* ---------- avatars and colours ---------- */
const HUE=['#2F4A8F','#3B5BA5','#34507A','#41506B','#2C3F63','#46508F','#3A6A99','#555F73'];
const col=u=>{let h=0;u=String(u);for(let i=0;i<u.length;i++)h=(h*31+u.charCodeAt(i))>>>0;return HUE[h%HUE.length]};
const avc=(n,ph)=>ph?'<img src="'+esc(ph)+'" alt="">':esc((String(n||'?').trim()[0]||'?').toUpperCase());
const av=(n,ph,u,c)=>'<span class="av '+(c||'')+'" style="background:'+col(u||n)+'">'+avc(n,ph)+'</span>';

/* ---------- network ---------- */
const token=()=>tk&&Date.now()-tkAt<30*6e4?Promise.resolve(tk):new Promise((ok,no)=>{tkW.push({ok,no});if(tkW.length==1)N.token()});
async function fs(path,o={}){
 const t=await token(),r=await fetch(API+path,{method:o.m||'GET',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:o.b?JSON.stringify(o.b):undefined});
 if(r.status==401&&!o.re){tk='';return fs(path,{...o,re:1})}
 const j=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(j.error&&j.error.message||'Error '+r.status);e.code=r.status;throw e}
 return j
}
const query=(parent,q)=>fs((parent?'/'+parent:'')+':runQuery',{m:'POST',b:{structuredQuery:q}}).then(r=>r.filter(x=>x.document));
const idOf=d=>d.name.split('/').pop();
const upd=(path,fields,mask)=>fs('/'+path+'?'+mask.map(i=>'updateMask.fieldPaths='+i).join('&'),{m:'PATCH',b:{fields:F(fields)}});
const xform=(path,field,op,val)=>fs(':commit',{m:'POST',b:{writes:[{update:{name:RN+'/'+path,fields:{}},updateMask:{fieldPaths:[]},updateTransforms:[{fieldPath:field,[op]:{values:[{stringValue:val}]}}],currentDocument:{exists:true}}]}});

/* ---------- profile and presence ---------- */
const beat=x=>{hb=Date.now();const f={n:me.name,nl:me.name.toLowerCase(),seen:hb,...x};return upd('profiles/'+me.uid,f,Object.keys(f))};
async function newId(){
 let last;
 for(let i=0;i<12;i++){
  const c=String(crypto.getRandomValues(new Uint32Array(1))[0]%1e5).padStart(5,'0')+'zen';
  try{await fs('/uids?documentId='+c,{m:'POST',b:{fields:F({u:me.uid})}});return c}catch(e){if(e.code!=409&&e.code!=403)throw e;last=e}
 }
 throw new Error('Couldn\u2019t create your user ID'+(last?' ('+last.code+': '+last.message+')':'')+'. Try again.')
}
async function loadMe(){
 let p;try{p=D((await fs('/profiles/'+me.uid)).fields)}catch(e){if(e.code!=404)throw e}
 if(p&&p.n)me.name=String(p.n).slice(0,30);
 me.ph=p&&p.ph||'';let code=p&&p.code;
 if(!OKID.test(code||'')){code=await newId();await beat({code})}else await beat();
 me.code=code.toLowerCase()
}
const online=u=>!!u&&Date.now()-u.seen<15e4;

/* ---------- screens ---------- */
const body=()=>$('comBody');
const note=t=>'<div class="com-sc"><div class="ct-card"><small style="margin:0">'+t+'</small></div></div>';
function fail(e){
 body().innerHTML=note(e.code==403?'Community isn\u2019t set up on the server yet. Publish the Firestore rules from the firebase folder.':esc(e.message))+'<div class="com-sc" style="flex:none;padding-top:0"><button class="com-btn p wide" id="comRetry">Try again</button></div>';
 $('comRetry').onclick=start
}
function head(o){
 $('comTitle').textContent=o.t||'Chats';$('comSub').textContent=o.s||'';
 const m=$('comMe'),a=$('comAv');
 m.hidden=!(o.root&&me);if(!m.hidden){m.innerHTML=av(me.name,me.ph,me.uid);m.classList.toggle('rq',fr.some(f=>f.s=='pending'&&f.from!=me.uid))}
 a.hidden=!o.av;a.innerHTML=o.av||'';$('comHd').classList.toggle('tap',!!o.tap)
}
function stopAll(){
 clearTimeout(tm);clearTimeout(st);cur=null;rpl=null;
 for(const i of ['cmSheet','cmMenu','cmPop']){const e=$(i);if(e)e.remove()}
}
function start(){
 stopAll();peer=null;grp=null;sub='';me=null;head({t:'Chats'});
 if(!N||!N.ready()){body().innerHTML=note(N?'Community isn\u2019t set up in this build.':'Community is available in the Android app.');return}
 if(!N.user()){body().innerHTML='<div class="com-sc"><div id="comAcc"></div></div>';ZenSync.open();return}
 me={uid:N.uid(),name:(N.name()||'Cuber').slice(0,30),ph:''};
 body().innerHTML=note('Connecting\u2026');
 loadMe().then(()=>show('g')).catch(fail)
}
function show(t){
 stopAll();peer=null;grp=null;sub='';gv++;
 if(t=='f')friends();else if(t=='p')profile();else groups().catch(fail);
 loop()
}
function loop(){
 clearTimeout(tm);if(!isOpen()||document.hidden||!me)return;
 tm=setTimeout(async()=>{if(busy()){loop();return}
  try{if(Date.now()-hb>6e4)await beat();if(cur)await pollMsgs();else if(sub=='fr')await loadFriends();if(cur&&++n%12==0)await prune()}catch(e){}
  loop()
 },cur?gap():8000)
}
function toast(t){const e=$('cmErr');if(!e)return;e.textContent=t;clearTimeout(errT);errT=setTimeout(()=>{e.textContent=''},4000)}
const say=(id,t)=>{const e=$(id);if(e)e.textContent=t};
const copy=(t,b)=>{try{ZenNative.copy(t)}catch(e){try{navigator.clipboard.writeText(t)}catch(_){}}if(b){const o=b.textContent;b.textContent='Copied';setTimeout(()=>{b.textContent=o},1400)}};

/* ---------- photos ---------- */
function pick(cb,err){
 let i=$('cmFile');if(!i){i=document.createElement('input');i.type='file';i.accept='image/*';i.id='cmFile';i.hidden=true;document.body.appendChild(i)}
 i.value='';i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return;shrink(f).then(cb).catch(e=>err&&err(e.message))};i.click()
}
const shrink=f=>new Promise((ok,no)=>{
 const u=URL.createObjectURL(f),im=new Image();
 im.onload=()=>{const s=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,128,128);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.72))};
 im.onerror=()=>no(new Error('Couldn\u2019t read that image.'));im.src=u
});

/* ---------- profile menu (top left) ---------- */
function pop(){
 if($('cmPop'))return $('cmPop').remove();
 const q=fr.filter(f=>f.s=='pending'&&f.from!=me.uid).length,el=document.createElement('div');
 el.id='cmPop';el.className='cm-bk';
 el.innerHTML='<div class="cm-pop"><div class="po-h">'+av(me.name,me.ph,me.uid,'lg')+'<div><b>'+esc(me.name)+'</b><small>'+esc(me.code)+'</small></div></div>'+
  '<button type="button" data-a="p">'+IC.usr+'<span>Customize profile</span></button>'+
  '<button type="button" data-a="f">'+IC.usrs+'<span>Friends</span>'+(q?'<i class="bd">'+q+'</i>':'')+'</button>'+
  '<button type="button" data-a="s">'+IC.sw+'<span>Switch account</span></button>'+
  '<button type="button" data-a="o" class="dg">'+IC.out+'<span>Sign out</span></button></div>';
 el.onclick=e=>{
  const b=e.target.closest('[data-a]');
  if(!b&&!e.target.closest('.cm-pop'))return el.remove();
  if(!b)return;el.remove();
  const a=b.dataset.a;
  if(a=='p'||a=='f')show(a);else{sw=a=='s';N.signOut()}
 };
 document.body.appendChild(el)
}

/* ---------- your profile ---------- */
const icBtn=(b,ic,txt)=>{const o=b.innerHTML;b.innerHTML=IC.ok;b.classList.add('done');setTimeout(()=>{if(b.isConnected){b.innerHTML=o;b.classList.remove('done')}},1400)};
function profile(){
 sub='p';head({t:'Your profile'});
 const on=ntOn(),np='Notification' in window?Notification.permission:'none';
 body().innerHTML='<div class="com-sc pf"><div class="pf-top"><button type="button" class="pf-av" id="pfPh" aria-label="Change photo">'+av(me.name,me.ph,me.uid,'xl')+'<i>'+IC.cam+'</i></button><b class="pf-nm">'+esc(me.name)+'</b>'+(me.ph?'<button type="button" class="lnk" id="pfRm">Remove photo</button>':'')+'</div>'+
  '<div class="id-card"><div class="id-r"><div class="id-l"><small>Username</small><input id="unIn" maxlength="30" autocomplete="off" style="text-transform:none" aria-label="Username"></div><button type="button" class="ic p" id="unGo" aria-label="Save username" hidden>'+IC.ok+'</button></div>'+
  '<div class="id-r"><div class="id-l"><small>User ID</small><code>'+esc(me.code)+'</code></div><button type="button" class="ic" id="fcCp" aria-label="Copy user ID">'+IC.cp+'</button></div></div><small class="gp-m" id="unMsg"></small>'+
  row('ntTg',on?IC.bell:IC.mu,'Message notifications','<i class="cm-sw'+(on?' on':'')+'"></i>')+
  '<small class="gp-m" id="ntMsg">'+(on?(np=='granted'?'Popups in the app and system notifications when the app is in the background.':np=='denied'?'System notifications are blocked in your browser settings. In-app popups still work.':np=='none'?'In-app popups only. System notifications aren\u2019t available in this build.':'In-app popups on. Turn the switch off and on again to allow system notifications.'):'Notifications are off.')+'</small></div>';
 const u=$('unIn');u.value=me.name;u.oninput=()=>{$('unGo').hidden=u.value.trim()==me.name||!u.value.trim()};u.onkeydown=e=>{if(e.key=='Enter')saveName()};
 $('unGo').onclick=saveName;$('fcCp').onclick=()=>{copy(me.code);icBtn($('fcCp'))};
 $('ntTg').onclick=async()=>{const v=await ntToggle();profile();if(v)ntLoop(1)};
 $('pfPh').onclick=()=>pick(async d=>{me.ph=d;try{await beat({ph:d})}catch(e){me.ph='';say('unMsg',e.message)}profile()},t=>say('unMsg',t));
 const r=$('pfRm');if(r)r.onclick=async()=>{me.ph='';try{await beat({ph:''})}catch(e){}profile()}
}
async function saveName(){
 const v=$('unIn').value.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,30),b=$('unGo');
 if(!v)return say('unMsg','Enter a username.');
 if(v==me.name)return;
 const old=me.name;me.name=v;b.disabled=true;
 try{await beat();say('unMsg','');profile()}catch(e){me.name=old;b.disabled=false;say('unMsg',e.message)}
}

/* ---------- chat ---------- */
const seenAt=p=>{try{return (JSON.parse(LS.getItem('zt-seen'))||{})[p]}catch(e){}};
const setSeen=(p,t)=>{let o={};try{o=JSON.parse(LS.getItem('zt-seen'))||{}}catch(e){}if((o[p]||0)>=t)return;o[p]=t;try{LS.setItem('zt-seen',JSON.stringify(o))}catch(e){}};
function chat(parent,g){
 cur={parent,g};since='';maxT=0;seen=new Set();rpl=null;
 body().innerHTML='<div class="cm-wrap"><div class="cm-list" id="cmList"></div><button class="cm-dn" id="cmDn" type="button" hidden aria-label="Latest messages">'+IC.dn+'</button></div><div class="cm-err" id="cmErr"></div><div class="cm-rp" id="cmRp" hidden></div>'+
  '<div class="cm-bar"><button class="ic" id="cmSv" type="button" aria-label="Share a solve">'+IC.sv+'</button><input id="cmIn" maxlength="1000" placeholder="Message" autocomplete="off"><button class="ic p off" id="cmGo" type="button" aria-label="Send">'+IC.go+'</button></div>';
 $('cmSv').onclick=sheet;
 const go=()=>{const i=$('cmIn'),v=i.value.trim();if(!v)return;i.value='';$('cmGo').classList.add('off');const m={k:'text',x:v};if(rpl){m.rp=rpl.t;setReply(null)}post(m)};
 $('cmGo').onclick=go;$('cmIn').onkeydown=e=>{if(e.key=='Enter')go()};$('cmIn').oninput=e=>$('cmGo').classList.toggle('off',!e.target.value.trim());
 const l=$('cmList');l.onscroll=()=>{$('cmDn').hidden=l.scrollHeight-l.scrollTop-l.clientHeight<200};$('cmDn').onclick=()=>l.scrollTo({top:l.scrollHeight,behavior:'smooth'});
 pollMsgs(1).catch(fail)
}
async function pollMsgs(first){
 const c=cur;if(!c)return;
 const q={from:[{collectionId:'msgs'}],orderBy:[{field:{fieldPath:'t'},direction:since?'ASCENDING':'DESCENDING'}],limit:since?50:40};
 if(since)q.where={fieldFilter:{field:{fieldPath:'t'},op:'GREATER_THAN',value:{timestampValue:since}}};
 const r=await query(c.parent,q);if(c!==cur)return;
 const a=r.map(x=>({id:idOf(x.document),ts:x.document.fields.t.timestampValue,...D(x.document.fields)}));
 addMsgs(since?a:a.reverse(),first)
}
function addMsgs(a,first){
 const l=$('cmList');if(!l)return;let near=first||l.scrollHeight-l.scrollTop-l.clientHeight<140;
 const hd=hid(cur?cur.parent:'');
 for(const m of a){if(seen.has(m.id))continue;seen.add(m.id);if(m.t>maxT){maxT=m.t;since=m.ts}if(hd.has(m.id))continue;if(m.u==me.uid)near=true;
  let rp=0;if(m.u==me.uid){const k=m.k+'|'+(m.x||m.tm||'');for(const x of l.querySelectorAll('.cm.tmp'))if(x.dataset.key==k){x.remove();rp=1;break}}
  const e=bub(m);if(!first&&!rp){e.classList.add('in');if(m.u!=me.uid)lastNew=Date.now()}l.appendChild(e)}
 if(first&&!a.length)l.innerHTML='<div class="cm-empty">'+(cur.g?av(cur.g.n,cur.g.ph,cur.g.id,'xl'):'')+'<b>No messages yet</b><span>Say hi, or share a solve.</span></div>';
 else{const e=l.querySelector('.cm-empty');if(e&&l.querySelector('.cm'))e.remove()}
 fixRuns();if(maxT&&cur){setSeen(cur.parent,maxT);ntSet(cur.parent,maxT)}
 if(near)l.scrollTop=l.scrollHeight
}
const dayLbl=t=>{const d=new Date(t),n=new Date(),y=new Date(Date.now()-864e5);return d.toDateString()==n.toDateString()?'Today':d.toDateString()==y.toDateString()?'Yesterday':d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})};
/* group neighbouring messages from one person into a run, and add date dividers */
function fixRuns(){
 const l=$('cmList');if(!l)return;
 l.querySelectorAll('.cm-day').forEach(x=>x.remove());
 let p=null;
 l.querySelectorAll('.cm').forEach(e=>{
  const t=+e.dataset.t,nd=!p||new Date(+p.dataset.t).toDateString()!=new Date(t).toDateString();
  if(nd){const s=document.createElement('div');s.className='cm-day';s.textContent=dayLbl(t);l.insertBefore(s,e)}
  const cont=p&&!nd&&p.dataset.u==e.dataset.u&&t-p.dataset.t<18e4;
  e.classList.toggle('start',!cont);if(p)p.classList.toggle('end',!cont);p=e
 });
 if(p)p.classList.add('end')
}
const nameOf=(u,f)=>pf[u]&&pf[u].n||f||'Cuber';
function bub(m){
 const mine=m.u==me.uid,d=document.createElement('div'),dt=new Date(m.t);
 d.className='cm'+(mine?' me':'');d.dataset.id=m.id;d.dataset.t=m.t;d.dataset.u=m.u;d._m=m;
 const nm=nameOf(m.u,m.n),ph=pf[m.u]&&pf[m.u].ph;
 let h=mine?'':'<span class="av sm" data-u="'+esc(m.u)+'" style="background:'+col(m.u)+'">'+avc(nm,ph)+'</span>';
 h+='<div class="cm-c">'+(mine||!(cur&&cur.g)?'':'<span class="cm-nm" data-u="'+esc(m.u)+'">'+esc(nm)+'</span>')+'<div class="bb"'+(mine?'':' style="--bc:'+col(m.u)+'"')+'>';
 if(m.rp)h+='<div class="rq">'+esc(m.rp)+'</div>';
 if(m.k=='solve')h+='<div class="cs"><div class="cs-h"><span>'+esc(m.pz)+'</span><b>'+esc(m.tm)+'</b></div>'+(m.sc?'<code>'+esc(m.sc)+'</code><button type="button" class="cs-c" data-sc="'+esc(m.sc)+'">Copy scramble</button>':'')+'</div>';
 else h+='<span class="cm-tx">'+esc(m.x).replace(/https?:\/\/[^\s<]+/g,u=>'<a href="'+u+'" target="_blank" rel="noopener">'+u+'</a>')+'</span>';
 h+='</div><div class="rx"></div></div><time>'+dt.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'</time>';
 d.innerHTML=h;paintRx(d);
 const cp=d.querySelector('.cs-c');if(cp)cp.onclick=()=>copy(cp.dataset.sc,cp);
 hold(d,()=>menu(d,m),'a,button');
 d.addEventListener('click',e=>{if(e.target.closest('a,button'))return;d.classList.toggle('shown')});
 return d
}
function paintRx(d){
 const m=d._m,c={},e=d.querySelector('.rx');if(!e)return;
 for(const r of m.rx||[]){const i=r.indexOf('|'),k=r.slice(i+1);(c[k]=c[k]||[]).push(r.slice(0,i))}
 e.innerHTML=Object.keys(c).map(k=>'<button type="button" class="rxc'+(c[k].includes(me.uid)?' on':'')+'" data-e="'+k+'">'+(RXI[k]||esc(k))+(c[k].length>1?'<b>'+c[k].length+'</b>':'')+'</button>').join('');
 e.querySelectorAll('.rxc').forEach(b=>b.onclick=()=>react(d,b.dataset.e))
}
async function react(d,e){
 const c=cur,m=d._m,v=me.uid+'|'+e,has=(m.rx||[]).includes(v);if(!c)return;
 try{
  await xform(c.parent+'/msgs/'+m.id,'rx',has?'removeAllFromArray':'appendMissingElements',v);
  m.rx=has?m.rx.filter(x=>x!=v):[...(m.rx||[]),v];paintRx(d)
 }catch(x){toast(x.code==403?'You can\u2019t react here.':x.message)}
}
function paintAv(){
 document.querySelectorAll('#cmList .av[data-u],#cmList .cm-nm[data-u]').forEach(e=>{const p=pf[e.dataset.u];if(!p)return;if(e.classList.contains('av'))e.innerHTML=avc(p.n,p.ph);else e.textContent=p.n||e.textContent})
}
function setReply(r){
 rpl=r;const e=$('cmRp');if(!e)return;e.hidden=!r;
 if(r){e.innerHTML=IC.rp+'<div><b>Replying to '+esc(r.n)+'</b><span>'+esc(r.s)+'</span></div><button type="button" class="ic" aria-label="Cancel reply">'+IC.no+'</button>';e.querySelector('button').onclick=()=>setReply(null);$('cmIn').focus()}
}
async function post(m){
 const c=cur;if(!c)return;
 const l=$('cmList'),tmp=bub({...m,id:'tmp'+Date.now(),u:me.uid,n:me.name,t:Date.now()});
 tmp.classList.add('in','tmp');tmp.dataset.key=m.k+'|'+(m.x||m.tm||'');
 if(l){const em=l.querySelector('.cm-empty');if(em)em.remove();l.appendChild(tmp);fixRuns();l.scrollTop=l.scrollHeight}
 lastNew=Date.now();
 try{
  await fs(':commit',{m:'POST',b:{writes:[{update:{name:RN+'/'+c.parent+'/msgs/'+Math.random().toString(36).slice(2,12)+Date.now().toString(36),fields:F({...m,u:me.uid,n:me.name})},updateTransforms:[{fieldPath:'t',setToServerValue:'REQUEST_TIME'}]}]}});
  await pollMsgs();return true
 }catch(e){tmp.remove();fixRuns();toast(e.message);return false}
}

/* ---------- share a solve ---------- */
function sheet(){
 try{Zen.flush()}catch(e){}
 let s;try{const d=JSON.parse(LS.getItem('zen'));s=d.S[d.c]}catch(e){}
 const t=s&&s.t||[];if(!t.length)return toast('No solves in the current session yet.');
 const el=document.createElement('div');el.id='cmSheet';el.className='cm-sh';
 el.innerHTML='<div><h2>Share a solve</h2><p>'+esc(s.p)+' \u00b7 '+esc(s.n)+'</p>'+t.slice(-15).reverse().map((r,i)=>'<button type="button" class="cs-r" data-i="'+(t.length-1-i)+'"><b>'+tmf(r)+'</b><small>'+esc(r.s||'No scramble saved')+'</small></button>').join('')+'<button type="button" class="com-btn" id="shX">Cancel</button></div>';
 el.onclick=e=>{
  if(e.target==el||e.target.id=='shX')return el.remove();
  const b=e.target.closest('.cs-r');if(!b)return;const r=t[+b.dataset.i];el.remove();
  post({k:'solve',pz:s.p,tm:tmf(r),sc:r.s||''})
 };
 document.body.appendChild(el)
}

/* ---------- friends ---------- */
function friends(){
 sub='fr';head({t:'Friends'});
 body().innerHTML='<div class="com-sc"><label class="cm-sr">'+IC.sr+'<input id="faIn" maxlength="30" placeholder="Search username or ID" autocomplete="off" autocapitalize="none" style="text-transform:none"></label><div id="faRes"></div><div id="frList"></div></div>';
 $('faIn').oninput=()=>{clearTimeout(st);st=setTimeout(search,300)};
 loadFriends().catch(fail)
}
async function search(){
 const q=$('faIn')&&$('faIn').value.trim(),e=$('faRes');if(!e)return;
 if(!q||q.length<2){e.innerHTML='';return}
 const v=++sv;let L=[];
 try{
  if(OKID.test(q)){
   const id=q.toLowerCase();let d;
   try{d=D((await fs('/uids/'+id)).fields)}catch(x){if(x.code!=404&&x.code!=403)throw x}
   if(d){const p=await fs('/profiles/'+d.u).then(r=>D(r.fields),()=>null);if(p&&p.code==id)L=[{u:d.u,...p}]}
  }else{
   const k=q.toLowerCase(),r=await query('',{from:[{collectionId:'profiles'}],where:{compositeFilter:{op:'AND',filters:[{fieldFilter:{field:{fieldPath:'nl'},op:'GREATER_THAN_OR_EQUAL',value:{stringValue:k}}},{fieldFilter:{field:{fieldPath:'nl'},op:'LESS_THAN_OR_EQUAL',value:{stringValue:k+'\uf8ff'}}}]}},limit:15});
   L=r.map(x=>({u:idOf(x.document),...D(x.document.fields)}))
  }
 }catch(x){if(v==sv)e.innerHTML='<div class="ct-card"><small style="margin:0">'+esc(x.message)+'</small></div>';return}
 if(v!=sv)return;L=L.filter(p=>p.u!=me.uid);
 L.forEach(p=>{pf[p.u]=p});
 e.innerHTML='<h2 class="com-g">Results</h2>'+(L.length?L.map(p=>{
  const f=fr.find(x=>x.o==p.u),b=!f?'<button type="button" class="com-btn p" data-add="'+esc(p.u)+'">Add</button>':f.s=='ok'?'<small>Friends</small>':f.from==me.uid?'<small>Pending</small>':'<button type="button" class="com-btn p" data-acc="'+esc(f.p)+'">Accept</button>';
  return '<div class="fr">'+av(p.n,p.ph,p.u)+'<div class="fr-m"><b>'+esc(p.n)+'</b><small>'+esc(p.code)+'</small></div>'+b+'</div>'}).join(''):'<div class="ct-card"><small style="margin:0">No one found. Try the exact user ID.</small></div>')
}
async function loadFriends(){
 const r=await query('',{from:[{collectionId:'friendships'}],where:{fieldFilter:{field:{fieldPath:'m'},op:'ARRAY_CONTAINS',value:{stringValue:me.uid}}}});
 fr=r.map(x=>{const d=D(x.document.fields);return{p:idOf(x.document),o:d.m.find(i=>i!=me.uid),from:d.from,s:d.s}});
 if(fr.length){const g=await fs(':batchGet',{m:'POST',b:{documents:fr.map(f=>RN+'/profiles/'+f.o)}});for(const x of g)if(x.found)pf[idOf(x.found)]=D(x.found.fields)}
 drawFriends();const m=$('comMe');if(m)m.classList.toggle('rq',fr.some(f=>f.s=='pending'&&f.from!=me.uid))
}
function drawFriends(){
 const e=$('frList');if(!e||sub!='fr'||peer)return;
 const nm=f=>esc(pf[f.o]?pf[f.o].n:'Cuber'),A=f=>av(pf[f.o]&&pf[f.o].n,pf[f.o]&&pf[f.o].ph,f.o),inc=fr.filter(f=>f.s=='pending'&&f.from!=me.uid),snt=fr.filter(f=>f.s=='pending'&&f.from==me.uid),
  ok=fr.filter(f=>f.s=='ok').sort((a,b)=>online(pf[b.o])-online(pf[a.o])||nm(a).localeCompare(nm(b)));
 let h='';
 if(inc.length)h+='<h2 class="com-g">Requests</h2>'+inc.map(f=>'<div class="fr">'+A(f)+'<div class="fr-m"><b>'+nm(f)+'</b></div><span><button type="button" class="ic p" data-a="acc" data-p="'+f.p+'" aria-label="Accept">'+IC.ok+'</button><button type="button" class="ic" data-a="del" data-p="'+f.p+'" aria-label="Decline">'+IC.no+'</button></span></div>').join('');
 h+='<h2 class="com-g">Friends</h2>'+(ok.length?ok.map(f=>'<div class="fr go" data-a="dm" data-p="'+f.p+'"><span class="avw">'+A(f)+'<i class="dot'+(online(pf[f.o])?' on':'')+'"></i></span><div class="fr-m"><b>'+nm(f)+'</b><small>'+(online(pf[f.o])?'Active now':'Offline')+'</small></div><button type="button" class="ic" data-a="rm" data-p="'+f.p+'" aria-label="Remove friend">'+IC.no+'</button></div>').join(''):'<div class="ct-card"><small style="margin:0">No friends yet. Search a username or user ID above.</small></div>');
 if(snt.length)h+='<h2 class="com-g">Sent</h2>'+snt.map(f=>'<div class="fr">'+A(f)+'<div class="fr-m"><b>'+nm(f)+'</b></div><span><small>Pending</small><button type="button" class="ic" data-a="del" data-p="'+f.p+'" aria-label="Cancel request">'+IC.no+'</button></span></div>').join('');
 e.innerHTML=h
}
document.addEventListener('click',async e=>{
 const ad=e.target.closest('#faRes [data-add],#faRes [data-acc]');
 if(ad){
  ad.disabled=true;
  try{
   if(ad.dataset.acc)await upd('friendships/'+ad.dataset.acc,{s:'ok'},['s']);
   else{const m=[me.uid,ad.dataset.add].sort();await fs('/friendships?documentId='+m.join('_'),{m:'POST',b:{fields:F({m,from:me.uid,s:'pending'})}})}
   ad.textContent=ad.dataset.acc?'Friends':'Requested'
  }catch(x){ad.textContent=x.code==409?'Pending':'Failed'}
  loadFriends().catch(()=>{});return
 }
 const b=e.target.closest('#frList [data-a]');if(!b)return;
 const a=b.dataset.a,f=fr.find(x=>x.p==b.dataset.p);if(!f)return;
 if(a=='dm'&&!e.target.closest('button')){openDM(f);return}
 try{
  if(a=='acc')await upd('friendships/'+f.p,{s:'ok'},['s']);
  else if(a=='del'||(a=='rm'&&confirm('Remove '+(pf[f.o]?pf[f.o].n:'this friend')+'?')))await fs('/friendships/'+f.p,{m:'DELETE'});
  else return;
  loadFriends()
 }catch(x){}
});
function openDM(f){
 stopAll();peer=f;const p=pf[f.o]||{};
 head({t:p.n||'Chat',s:online(p)?'Active now':'Offline',av:av(p.n,p.ph,f.o)});
 chat('chats/'+f.p,0);loop()
}

/* ---------- long-press (messages, members) ---------- */
function hid(p){try{return new Set((JSON.parse(LS.getItem('zt-hide'))||{})[p]||[])}catch(e){return new Set()}}
function hide(p,id){let o={};try{o=JSON.parse(LS.getItem('zt-hide'))||{}}catch(e){}const a=(o[p]||[]).filter(x=>x!=id);a.push(id);o[p]=a.slice(-300);try{LS.setItem('zt-hide',JSON.stringify(o))}catch(e){}}
function hold(d,fn,skip){
 let t=0,x=0,y=0;const c=()=>{clearTimeout(t);t=0},go=()=>{d._lp=1;setTimeout(()=>{d._lp=0},800);fn()};
 d.addEventListener('touchstart',e=>{if(skip&&e.target.closest(skip))return;const q=e.touches[0];x=q.clientX;y=q.clientY;t=setTimeout(()=>{t=0;go()},450)},{passive:true});
 d.addEventListener('touchmove',e=>{const q=e.touches[0];if(Math.abs(q.clientX-x)>10||Math.abs(q.clientY-y)>10)c()},{passive:true});
 d.addEventListener('touchend',c);d.addEventListener('touchcancel',c);
 d.addEventListener('contextmenu',e=>{if(skip&&e.target.closest(skip))return;e.preventDefault();c();go()});
 d.addEventListener('click',e=>{if(d._lp){e.stopPropagation();e.preventDefault();d._lp=0}},true)
}
function menu(d,m){
 if(!cur||$('cmMenu'))return;
 const c=cur,can=m.u==me.uid||(!!grp&&grp.ad.includes(me.uid)),el=document.createElement('div');
 el.id='cmMenu';el.className='cm-sh';
 const mine=new Set((m.rx||[]).filter(r=>r.startsWith(me.uid+'|')).map(r=>r.slice(me.uid.length+1)));
 el.innerHTML='<div><div class="rxp">'+EMO.map(e=>'<button type="button" data-r="'+e+'" aria-label="'+e+'"'+(mine.has(e)?' class="on"':'')+'>'+RXI[e]+'</button>').join('')+'</div>'+
  '<button type="button" class="cs-r mn" data-a="rp"><b>Reply</b></button>'+(m.k=='text'?'<button type="button" class="cs-r mn" data-a="cp"><b>Copy text</b></button>':'')+
  (can?'<button type="button" class="cs-r mn dg" data-a="all"><b>Remove for everyone</b><small>Deletes it for all members</small></button>':'')+
  '<button type="button" class="cs-r mn" data-a="me"><b>Remove for you</b><small>Hides it on this device only</small></button><button type="button" class="com-btn" data-a="x">Cancel</button></div>';
 el.onclick=e=>{
  const r=e.target.closest('[data-r]');if(r){el.remove();return react(d,r.dataset.r)}
  const b=e.target.closest('[data-a]');
  if(e.target==el||(b&&b.dataset.a=='x'))return el.remove();
  if(!b)return;el.remove();const a=b.dataset.a;
  if(a=='rp')return setReply({n:nameOf(m.u,m.n),s:(m.k=='solve'?'Solve '+m.tm:m.x).slice(0,80),t:(nameOf(m.u,m.n)+': '+(m.k=='solve'?'Solve '+m.tm:m.x)).slice(0,120)});
  if(a=='cp')return copy(m.x);
  if(a=='me'){hide(c.parent,m.id);d.remove();fixRuns();return}
  fs('/'+c.parent+'/msgs/'+m.id,{m:'DELETE'}).then(()=>{d.remove();fixRuns()}).catch(x=>toast(x.code==403?'You can only remove your own messages for everyone.':x.message))
 };
 document.body.appendChild(el)
}
/* drop messages that other people deleted, and refresh reactions */
async function prune(){
 const c=cur;if(!c)return;
 const r=await query(c.parent,{from:[{collectionId:'msgs'}],orderBy:[{field:{fieldPath:'t'},direction:'DESCENDING'}],limit:40});
 if(c!==cur)return;
 const by=new Map(r.map(x=>[idOf(x.document),D(x.document.fields)])),lo=r.length<40?0:Math.min(...r.map(x=>Date.parse(x.document.fields.t.timestampValue)));
 document.querySelectorAll('#cmList .cm').forEach(e=>{
  const o=by.get(e.dataset.id);
  if(!o){if(+e.dataset.t>=lo)e.remove();return}
  const a=o.rx||[];if(e._m&&a.join()!=(e._m.rx||[]).join()){e._m.rx=a;paintRx(e)}
 });
 fixRuns()
}

/* ---------- groups ---------- */
const gdoc=x=>{const d=x.document||x,o=D(d.fields);o.id=idOf(d);o.mem=o.mem||[];o.ad=o.ad||[];return o};
const rcode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
const nMem=g=>g.mem.length+(g.mem.length==1?' member':' members');
const muted=p=>{try{return !!(JSON.parse(LS.getItem('zt-mute'))||{})[p]}catch(e){return false}};
const setMute=(p,v)=>{let o={};try{o=JSON.parse(LS.getItem('zt-mute'))||{}}catch(e){}if(v)o[p]=1;else delete o[p];try{LS.setItem('zt-mute',JSON.stringify(o))}catch(e){}};
const gbtns=()=>'<button type="button" class="com-btn p wide" data-go="join">Join a group</button><button type="button" class="com-btn wide" data-go="new">Create a group</button>';
const wireBtns=()=>body().querySelectorAll('[data-go]').forEach(e=>e.onclick=()=>e.dataset.go=='join'?joinList().catch(fail):createForm());
const gAdd=(id,uid)=>({update:{name:RN+'/groups/'+id,fields:{}},updateMask:{fieldPaths:[]},updateTransforms:[{fieldPath:'mem',appendMissingElements:{values:[{stringValue:uid}]}}],currentDocument:{exists:true}});
const gDel=(id,uid)=>({update:{name:RN+'/groups/'+id,fields:{}},updateMask:{fieldPaths:[]},updateTransforms:[{fieldPath:'mem',removeAllFromArray:{values:[{stringValue:uid}]}}],currentDocument:{exists:true}});
async function groups(){
 const v=++gv,b=body();head({t:'Chats',root:1});b.innerHTML=note('Loading\u2026');
 const r=await query('',{from:[{collectionId:'groups'}],where:{fieldFilter:{field:{fieldPath:'mem'},op:'ARRAY_CONTAINS',value:{stringValue:me.uid}}},limit:100});
 if(v!=gv)return;
 const L=r.map(gdoc).sort((a,b)=>String(a.n).localeCompare(String(b.n)));
 loadFriends().catch(()=>{});
 if(!L.length){b.innerHTML='<div class="com-sc"><div class="gp-e"><p>No chats yet. Join a group or start your own.</p>'+gbtns()+'</div></div>';wireBtns();return}
 b.innerHTML='<div class="com-sc"><label class="cm-sr">'+IC.sr+'<input id="gsIn" placeholder="Search chats" autocomplete="off" style="text-transform:none"></label><div id="gList">'+L.map(g=>'<div class="ch" data-g="'+esc(g.id)+'">'+av(g.n,g.ph,g.id,'lg')+'<div class="ch-m"><b>'+esc(g.n)+'</b><small id="gp'+esc(g.id)+'">'+nMem(g)+(g.v=='private'?' \u00b7 Private':'')+'</small></div><small class="rq" id="gq'+esc(g.id)+'"></small>'+(muted('groups/'+g.id)?'<span class="mu">'+IC.mu+'</span>':'')+'<i class="ud"></i></div>').join('')+'</div></div><div class="gp-b fix">'+gbtns()+'</div>';
 b.querySelectorAll('[data-g]').forEach(e=>e.onclick=()=>openGroup(L.find(g=>g.id==e.dataset.g)));wireBtns();
 $('gsIn').oninput=e=>{const q=e.target.value.trim().toLowerCase();b.querySelectorAll('[data-g]').forEach(x=>{x.hidden=!!q&&!x.querySelector('b').textContent.toLowerCase().includes(q)})};
 L.slice(0,20).forEach(g=>{
  const p='groups/'+g.id;
  query(p,{from:[{collectionId:'msgs'}],orderBy:[{field:{fieldPath:'t'},direction:'DESCENDING'}],limit:1}).then(q=>{
   const e=$('gp'+g.id);if(v!=gv||!q.length||!e)return;const o=D(q[0].document.fields);
   e.textContent=(o.u==me.uid?'You: ':String(o.n||'').split(' ')[0]+': ')+(o.k=='solve'?'Solve '+o.tm:o.x);
   const s=seenAt(p);if(s!=null&&o.t>s&&o.u!=me.uid&&!muted(p))e.closest('.ch').classList.add('un')
  }).catch(()=>{});
  if(g.v=='private'&&g.ad.includes(me.uid))query(p,{from:[{collectionId:'reqs'}],limit:30}).then(q=>{if(v==gv&&q.length)say('gq'+g.id,q.length+(q.length==1?' request':' requests'))}).catch(()=>{})
 })
}
function openGroup(g){
 stopAll();grp=g;sub='';peer=null;
 head({t:g.n,s:nMem(g)+(g.v=='private'?' \u00b7 Private':''),av:av(g.n,g.ph,g.id),tap:1});
 chat('groups/'+g.id,g);loop();
 members(g).then(paintAv).catch(()=>{})
}
async function members(g){
 const ids=g.mem.filter(u=>!pf[u]||u==me.uid).slice(0,100);
 if(ids.length){const r=await fs(':batchGet',{m:'POST',b:{documents:ids.map(u=>RN+'/profiles/'+u)}});for(const x of r)if(x.found)pf[idOf(x.found)]=D(x.found.fields)}
}

/* join list: public groups only */
async function joinList(){
 stopAll();sub='join';head({t:'Join a group'});const v=++gv,b=body();
 b.innerHTML='<div class="com-sc"><h2 class="com-g" style="margin-top:4px">Public groups</h2><div id="jList"><div class="ct-card"><small style="margin:0">Loading\u2026</small></div></div><small class="gp-m" id="jErr"></small>'+
  '<div class="ct-card"><b>Have a private group code?</b><div class="fa"><input id="jcIn" maxlength="8" placeholder="Code" autocapitalize="characters" autocomplete="off"><button type="button" class="com-btn p" id="jcGo">Request</button></div><small id="jcMsg">Private groups aren\u2019t listed. The admin has to accept your request.</small></div></div>';
 $('jcGo').onclick=reqCode;
 const r=await query('',{from:[{collectionId:'groups'}],where:{fieldFilter:{field:{fieldPath:'v'},op:'EQUAL',value:{stringValue:'public'}}},limit:50});
 if(v!=gv)return;
 const L=r.map(gdoc).filter(g=>!g.mem.includes(me.uid)).sort((a,b)=>b.mem.length-a.mem.length),e=$('jList');
 e.innerHTML=L.length?L.map(g=>'<div class="fr">'+av(g.n,g.ph,g.id)+'<div class="fr-m"><b>'+esc(g.n)+'</b><small>'+nMem(g)+'</small></div><button type="button" class="com-btn p" data-j="'+esc(g.id)+'">Join</button></div>').join(''):'<div class="ct-card"><small style="margin:0">No public groups to join right now.</small></div>';
 e.querySelectorAll('[data-j]').forEach(x=>x.onclick=()=>joinPub(L.find(g=>g.id==x.dataset.j),x))
}
async function joinPub(g,btn){
 btn.disabled=true;say('jErr','');
 try{await fs(':commit',{m:'POST',b:{writes:[gAdd(g.id,me.uid)]}});g.mem=[...g.mem,me.uid];openGroup(g)}
 catch(e){btn.disabled=false;say('jErr',e.code==403?'You can\u2019t join this group.':e.message)}
}
async function reqCode(){
 const c=$('jcIn').value.trim().toUpperCase();if(!c)return;say('jcMsg','Looking\u2026');
 try{
  let d;try{d=D((await fs('/gcodes/'+encodeURIComponent(c))).fields)}catch(e){if(e.code==404||e.code==403)return say('jcMsg','No group has that code.');throw e}
  try{await fs('/groups/'+d.g+'/reqs?documentId='+me.uid,{m:'POST',b:{fields:F({u:me.uid,n:me.name})}});say('jcMsg','Request sent to the admin of '+d.n+'. It shows under your chats once accepted.');$('jcIn').value=''}
  catch(e){say('jcMsg',e.code==409?'You already asked to join. Wait for the admin.':e.code==403?'You are already in that group.':e.message)}
 }catch(e){say('jcMsg',e.message)}
}

/* create a group */
function createForm(){
 stopAll();sub='new';head({t:'Create a group'});let vis='public',ph='';
 const T={public:'Public: anyone can find the group in the join list and join right away.',private:'Private: hidden from the join list. People join with your group code and you accept or reject each request.'};
 body().innerHTML='<div class="com-sc"><div class="pf-top"><button type="button" class="pf-av" id="gnPh" aria-label="Group photo"><span id="gnAv">'+av('G','','new','xl')+'</span><i>'+IC.cam+'</i></button></div><div class="ct-card"><b>Group name</b><div class="fa"><input id="gnIn" maxlength="40" placeholder="Group name" autocomplete="off" style="text-transform:none"></div></div>'+
  '<div class="ct-card"><b>Who can join?</b><div class="gv"><button type="button" class="on" data-v="public">Public</button><button type="button" data-v="private">Private</button></div><small id="gvD">'+T.public+'</small></div>'+
  '<button type="button" class="com-btn p wide" id="gnGo">Create group</button><small class="gp-m" id="gnMsg"></small></div>';
 $('gnPh').onclick=()=>pick(d=>{ph=d;$('gnAv').innerHTML=av('G',d,'new','xl')},t=>say('gnMsg',t));
 $('gnIn').oninput=()=>{if(!ph)$('gnAv').innerHTML=av($('gnIn').value||'G','','new','xl')};
 body().querySelectorAll('.gv button').forEach(b=>b.onclick=()=>{vis=b.dataset.v;body().querySelectorAll('.gv button').forEach(x=>x.classList.toggle('on',x==b));say('gvD',T[vis])});
 $('gnGo').onclick=async()=>{
  const n=$('gnIn').value.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,40);if(!n)return say('gnMsg','Enter a group name.');
  $('gnGo').disabled=true;say('gnMsg','Creating\u2026');
  const id=Math.random().toString(36).slice(2,12)+Date.now().toString(36),code=vis=='private'?rcode():'';
  try{
   await fs('/groups?documentId='+id,{m:'POST',b:{fields:F({n,v:vis,own:me.uid,ad:[me.uid],mem:[me.uid],code,ph})}});
   if(code){try{await fs('/gcodes?documentId='+code,{m:'POST',b:{fields:F({g:id,n})}})}catch(e){await fs('/groups/'+id,{m:'DELETE'}).catch(()=>{});throw e}}
   openGroup({id,n,v:vis,own:me.uid,ad:[me.uid],mem:[me.uid],code,ph})
  }catch(e){$('gnGo').disabled=false;say('gnMsg',e.code==409?'Something went wrong. Try again.':e.message)}
 }
}

/* ---------- group info ---------- */
const row=(id,ic,t,x,c)=>'<button type="button" class="cm-row'+(c?' '+c:'')+'" id="'+id+'">'+ic+'<span>'+t+'</span>'+(x||'')+'</button>';
const sval=u=>({stringValue:u}),tAdd=(f,u)=>({fieldPath:f,appendMissingElements:{values:[sval(u)]}}),tDel=(f,u)=>({fieldPath:f,removeAllFromArray:{values:[sval(u)]}});
const gT=(id,ts)=>({update:{name:RN+'/groups/'+id,fields:{}},updateMask:{fieldPaths:[]},updateTransforms:ts,currentDocument:{exists:true}});
const gOwn=(id,u)=>({update:{name:RN+'/groups/'+id,fields:{own:sval(u)}},updateMask:{fieldPaths:['own']},updateTransforms:[tAdd('ad',u)],currentDocument:{exists:true}});
const commit=w=>fs(':commit',{m:'POST',b:{writes:w}});
function sheetOf(title,desc,items,pickIt){
 if($('cmMenu'))return;
 const el=document.createElement('div');el.id='cmMenu';el.className='cm-sh';
 el.innerHTML='<div><h2>'+esc(title)+'</h2>'+(desc?'<p>'+esc(desc)+'</p>':'')+items.map((x,i)=>'<button type="button" class="cs-r mn'+(x.dg?' dg':'')+'" data-i="'+i+'">'+(x.av?'<span class="cs-a">'+x.av+'</span>':'')+'<span class="cs-t"><b>'+esc(x.t)+'</b>'+(x.s?'<small>'+esc(x.s)+'</small>':'')+'</span></button>').join('')+'<button type="button" class="com-btn wide" data-a="x">Cancel</button></div>';
 el.onclick=e=>{const b=e.target.closest('[data-i],[data-a]');if(e.target==el||(b&&b.dataset.a=='x'))return el.remove();if(!b)return;el.remove();pickIt(items[+b.dataset.i])};
 document.body.appendChild(el)
}
const others=g=>g.mem.filter(u=>u!=me.uid).map(u=>({u,t:nameOf(u),av:av(nameOf(u),pf[u]&&pf[u].ph,u,'sm')}));
async function ginfo(g){
 stopAll();sub='info';head({t:'Group info'});const v=++gv,b=body();b.innerHTML=note('Loading\u2026');
 try{Object.assign(g,gdoc(await fs('/groups/'+g.id)));grp=g;await members(g)}catch(e){if(e.code==403||e.code==404)return show('g');return fail(e)}
 const adm=g.ad.includes(me.uid),priv=g.v=='private',p='groups/'+g.id,own=g.own==me.uid,solo=g.mem.length==1;let rq=[];
 if(adm&&priv)rq=(await query(p,{from:[{collectionId:'reqs'}],limit:50}).catch(()=>[])).map(x=>({u:idOf(x.document),...D(x.document.fields)}));
 if(v!=gv)return;
 b.innerHTML='<div class="com-sc"><div class="gi-top"><button type="button" class="pf-av" id="giPh" aria-label="Change group photo">'+av(g.n,g.ph,g.id,'xl')+'<i>'+IC.cam+'</i></button>'+
  '<label class="gi-nm"><input id="gnIn" maxlength="40" autocomplete="off" aria-label="Group name" style="text-transform:none"><i>'+IC.ed+'</i></label><small>'+nMem(g)+' \u00b7 '+(priv?'Private':'Public')+'</small><small class="gp-m" id="giMsg"></small></div>'+
  '<h2 class="com-g">Members<small>'+g.mem.length+'</small></h2>'+g.mem.slice().sort((a,c)=>(g.ad.includes(c)-g.ad.includes(a))||nameOf(a).localeCompare(nameOf(c))).map(u=>{
   const isA=g.ad.includes(u);
   return '<div class="fr mb" data-u="'+esc(u)+'">'+av(nameOf(u),pf[u]&&pf[u].ph,u)+'<div class="fr-m"><b>'+esc(nameOf(u))+(u==me.uid?' (you)':'')+'</b></div>'+(isA?'<small class="bdg">'+IC.crn+(u==g.own?'Owner':'Admin')+'</small>':'')+(adm&&u!=me.uid&&!isA?'<button type="button" class="ic" data-mm aria-label="Manage member">'+IC.mo+'</button>':'')+'</div>'}).join('')+
  (adm||!priv?row('giAdd',IC.plus,'Add members'):'')+
  row('giMu',muted(p)?IC.mu:IC.bell,'Mute group','<i class="cm-sw'+(muted(p)?' on':'')+'"></i>')+
  (own&&!solo?row('giTr',IC.sw,'Transfer admin'):'')+
  row('giOut',IC.out,own&&solo?'Delete group':'Leave group','','dg')+
  (own&&!solo?row('giDel',IC.tr,'Delete group','','dg'):'')+
  (adm&&priv?'<h2 class="com-g">Admin approval<small>'+rq.length+'</small></h2>'+(g.code?'<div class="ct-card"><b>Group code</b><div class="fc"><code>'+esc(g.code)+'</code><button type="button" class="ic" id="giCp" aria-label="Copy group code">'+IC.cp+'</button></div></div>':'')+
   (rq.length?rq.map(r=>'<div class="fr">'+av(r.n,'',r.u)+'<div class="fr-m"><b>'+esc(r.n||'Cuber')+'</b></div><span><button type="button" class="ic p" data-a="ok" data-u="'+esc(r.u)+'" aria-label="Accept">'+IC.ok+'</button><button type="button" class="ic" data-a="no" data-u="'+esc(r.u)+'" aria-label="Reject">'+IC.no+'</button></span></div>').join(''):'<div class="ct-card"><small style="margin:0">No join requests right now.</small></div>'):'')+'</div>';
 const gn=$('gnIn');gn.value=g.n;
 const setPh=()=>pick(async d=>{try{await upd(p,{n:g.n,ph:d},['n','ph']);g.ph=d;ginfo(g)}catch(e){say('giMsg',e.message)}},t=>say('giMsg',t));
 $('giPh').onclick=setPh;
 const saveN=async()=>{
  const n=gn.value.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,40);
  if(!n||n==g.n){gn.value=g.n;return}
  try{await upd(p,{n,ph:g.ph},['n','ph']);g.n=n;gn.value=n;say('giMsg','')}catch(e){gn.value=g.n;say('giMsg',e.message)}
 };
 gn.onblur=saveN;gn.onkeydown=e=>{if(e.key=='Enter')gn.blur();else if(e.key=='Escape'){gn.value=g.n;gn.blur()}};
 const ad=$('giAdd');if(ad)ad.onclick=()=>addMembers(g);
 $('giMu').onclick=()=>{const m=!muted(p);setMute(p,m);$('giMu').querySelector('.cm-sw').classList.toggle('on',m);$('giMu').querySelector('svg').outerHTML=m?IC.mu:IC.bell};
 const cp=$('giCp');if(cp)cp.onclick=()=>{copy(g.code);icBtn(cp)};
 b.querySelectorAll('[data-mm]').forEach(x=>x.onclick=()=>memberSheet(g,x.closest('.mb').dataset.u));
 b.querySelectorAll('[data-a]').forEach(x=>x.onclick=async()=>{
  x.disabled=true;
  try{
   if(x.dataset.a=='ok')await commit([gAdd(g.id,x.dataset.u),{delete:RN+'/groups/'+g.id+'/reqs/'+x.dataset.u}]);
   else await fs('/groups/'+g.id+'/reqs/'+x.dataset.u,{m:'DELETE'});
   ginfo(g)
  }catch(e){x.disabled=false;say('giMsg',e.message)}
 });
 const act=async(fn,done)=>{try{await fn();done()}catch(e){say('giMsg',e.code==403?'You don\u2019t have permission. If you just updated the app, publish the latest Firestore rules.':e.message)}};
 const hand=(title,desc,leave)=>sheetOf(title,desc,others(g),x=>act(async()=>{await commit([gOwn(g.id,x.u)]);if(leave)await commit([gT(g.id,[tDel('mem',me.uid),tDel('ad',me.uid)])])},()=>leave?show('g'):ginfo(g)));
 const tr=$('giTr');if(tr)tr.onclick=()=>hand('Transfer admin','Pick who becomes the group owner. You stay an admin.',false);
 $('giOut').onclick=()=>{
  if(own&&solo){if(!confirm('Delete this group for everyone?'))return;return act(async()=>{if(g.code)await fs('/gcodes/'+g.code,{m:'DELETE'}).catch(()=>{});await fs('/groups/'+g.id,{m:'DELETE'})},()=>show('g'))}
  if(own)return hand('Choose a new admin','You\u2019re the owner. Pick who takes over before you leave.',true);
  if(!confirm('Leave this group?'))return;
  act(()=>commit([adm?gT(g.id,[tDel('mem',me.uid),tDel('ad',me.uid)]):gDel(g.id,me.uid)]),()=>show('g'))
 };
 const dl=$('giDel');if(dl)dl.onclick=()=>{if(!confirm('Delete this group for everyone?'))return;act(async()=>{if(g.code)await fs('/gcodes/'+g.code,{m:'DELETE'}).catch(()=>{});await fs('/groups/'+g.id,{m:'DELETE'})},()=>show('g'))}
}
function memberSheet(g,u){
 sheetOf(nameOf(u),'Manage this member.',[{t:'Make admin',s:'They can add and remove members',k:'adm'},{t:'Remove from group',s:'They can rejoin only if the group lets them',dg:1,k:'rm'}],x=>{
  commit([x.k=='adm'?gT(g.id,[tAdd('ad',u)]):gDel(g.id,u)]).then(()=>ginfo(g)).catch(e=>say('giMsg',e.code==403?'You don\u2019t have permission. If you just updated the app, publish the latest Firestore rules.':e.message))
 })
}
async function addMembers(g){
 stopAll();sub='madd';head({t:'Add members'});const v=++gv,b=body();b.innerHTML=note('Loading\u2026');
 try{await loadFriends()}catch(e){return fail(e)}
 if(v!=gv)return;
 const L=fr.filter(f=>f.s=='ok').sort((a,c)=>nameOf(a.o).localeCompare(nameOf(c.o)));
 b.innerHTML='<div class="com-sc">'+(L.length?L.map(f=>{const p=pf[f.o]||{},inG=g.mem.includes(f.o);return '<div class="fr">'+av(p.n,p.ph,f.o)+'<div class="fr-m"><b>'+esc(p.n||'Cuber')+'</b></div>'+(inG?'<span class="added" aria-disabled="true">Added</span>':'<button type="button" class="com-btn p" data-f="'+esc(f.o)+'">Add</button>')+'</div>'}).join(''):'<div class="ct-card"><small style="margin:0">You have no friends yet. Add some from Friends.</small></div>')+'<small class="gp-m" id="giMsg"></small></div>';
 b.querySelectorAll('[data-f]').forEach(x=>x.onclick=async()=>{
  x.disabled=true;
  try{await commit([gAdd(g.id,x.dataset.f)]);g.mem=[...g.mem,x.dataset.f];x.outerHTML='<span class="added" aria-disabled="true">Added</span>'}
  catch(e){x.disabled=false;say('giMsg',e.code==403?'You can\u2019t add people to this group.':e.message)}
 })
}

/* ---------- message notifications ----------
   While the app is open on any tab it checks your chats every 10 s. It never runs during inspection or a solve.
   Foreground: a small popup slides in from the top for NT_MS. Background: a system notification through the service worker. */
const NT_MS=500,NT_IN=200;
let nt={w:[],at:0,t:0,q:null,l:0};
const ntOn=()=>{try{return LS.getItem('zt-ntf')!=='0'}catch(e){return true}};
const ntBase=()=>{try{return JSON.parse(LS.getItem('zt-ntb'))||{}}catch(e){return{}}};
function ntSet(p,v){const o=ntBase();if((o[p]||0)>=v)return;o[p]=v;try{LS.setItem('zt-ntb',JSON.stringify(o))}catch(e){}}
async function ntToggle(){
 if(ntOn()){try{LS.setItem('zt-ntf','0')}catch(e){}return 0}
 try{LS.setItem('zt-ntf','1')}catch(e){}
 if('Notification' in window&&Notification.permission=='default'){try{await Notification.requestPermission()}catch(e){}}
 return 1
}
async function ntList(){
 const u=N.uid(),mf={fieldFilter:{field:{fieldPath:'m'},op:'ARRAY_CONTAINS',value:{stringValue:u}}};
 const [g,f]=await Promise.all([query('',{from:[{collectionId:'groups'}],where:{fieldFilter:{field:{fieldPath:'mem'},op:'ARRAY_CONTAINS',value:{stringValue:u}}},limit:30}),query('',{from:[{collectionId:'friendships'}],where:mf})]);
 nt.w=[...g.map(x=>{const d=gdoc(x);return{p:'groups/'+d.id,n:d.n}}),...f.filter(x=>D(x.document.fields).s=='ok').map(x=>({p:'chats/'+idOf(x.document)}))];
 nt.at=Date.now()
}
async function ntPoll(){
 if(!ntOn()||busy()||!N||!N.ready()||!N.user())return;
 if(nt.q){const m=nt.q;nt.q=null;ntShow(m)}
 if(Date.now()-nt.at>9e4)await ntList();
 const base=ntBase(),u=N.uid();
 for(const w of nt.w){
  if(busy())return;
  if(muted(w.p)||(cur&&cur.parent==w.p&&isOpen()&&!document.hidden))continue;
  const r=await query(w.p,{from:[{collectionId:'msgs'}],orderBy:[{field:{fieldPath:'t'},direction:'DESCENDING'}],limit:1});
  if(!r.length)continue;
  const o=D(r[0].document.fields);
  if(base[w.p]==null){ntSet(w.p,o.t);continue}
  if(o.t>base[w.p]){
   ntSet(w.p,o.t);
   if(o.u!=u)ntShow({title:w.n||o.n||'New message',body:(w.n?String(o.n||'').split(' ')[0]+': ':'')+(o.k=='solve'?'Solve '+o.tm:o.x||''),p:w.p})
  }
 }
}
function ntShow(m){
 if(document.hidden||!document.hasFocus())return sysNotify(m);
 if(busy()){nt.q=m;return}
 ntPop(m)
}
function ntPop(m){
 nt.pq=nt.pq||[];nt.pq.push(m);if(nt.pq.length>3)nt.pq.shift();
 if(!nt.pb)ntNext()
}
function ntNext(){
 const m=busy()?null:nt.pq.shift();
 if(!m){nt.pq=[];nt.pb=0;return}
 nt.pb=1;
 let e=$('ntPop');
 if(!e){e=document.createElement('div');e.id='ntPop';e.setAttribute('role','status');document.body.appendChild(e)}
 e.innerHTML='<span class="av sm" style="background:'+col(m.title)+'">'+avc(m.title)+'</span><div><b>'+esc(m.title)+'</b><span>'+esc(String(m.body).slice(0,70))+'</span></div>';
 requestAnimationFrame(()=>{e.classList.add('on');nt.t=setTimeout(()=>{e.classList.remove('on');nt.t=setTimeout(ntNext,NT_IN+60)},NT_IN+NT_MS)})
}
async function sysNotify(m){
 if(!('Notification' in window)||Notification.permission!='granted')return;
 try{
  const o={body:m.body,tag:m.p,renotify:true,icon:'icon.svg',badge:'icon.svg',data:{p:m.p}},r=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
  if(r)r.showNotification(m.title,o);else new Notification(m.title,o)
 }catch(e){}
}
function ntLoop(now){
 clearTimeout(nt.l);
 if(!ntOn()||!N||!N.ready()||!N.user())return;
 nt.l=setTimeout(async()=>{try{await ntPoll()}catch(e){}ntLoop()},now?300:document.hidden?30000:10000)
}

/* ---------- wiring ---------- */
window.ZenCom={
 tok(t){const w=tkW;tkW=[];if(t){tk=t;tkAt=Date.now()}w.forEach(x=>t?x.ok(t):x.no(new Error('Sign in again.')))},
 auth(){tk='';me=null;if(isOpen()){start();if(sw&&N&&!N.user()){sw=0;N.signIn()}}}
};
$('comMe').onclick=pop;
$('comHd').onclick=()=>{if(grp&&!sub&&cur)ginfo(grp)};
$('comHome').onclick=()=>{
 if(peer)show('f');
 else if(sub=='madd'&&grp)ginfo(grp);
 else if(sub=='info'&&grp)openGroup(grp);
 else if(sub||grp)show('g');
 else history.back()
};
new MutationObserver(()=>{if(isOpen())start();else{clearTimeout(tm);stopAll()}}).observe(document.body,{attributes:true,attributeFilter:['data-v']});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)loop();ntLoop(1)});
setTimeout(()=>ntLoop(1),4000);
})();

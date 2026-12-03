/* Community: group chat, friends and private chats over the Firestore and Storage REST APIs.
   Android app only: it reuses the Google sign-in from sync.js and gets its ID token from SaturnCloud.token(). */
(()=>{
const N=window.SaturnCloud,$=i=>document.getElementById(i),LS=localStorage;
LS.removeItem('saturn-ach');LS.removeItem('saturn-ach-new');
const PRJ='zentimerr',RN='projects/'+PRJ+'/databases/(default)/documents',API='https://firestore.googleapis.com/v1/'+RN;
const SB='https://firebasestorage.googleapis.com/v0/b/'+PRJ+'.firebasestorage.app/o',MAXV=30e6,MAXA=120;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>';
const IC={ph:svg('M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4'),mic:svg('M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4'),
 sv:svg('M12 8v5l3 2M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M9 2h6'),go:svg('M3 11l18-8-8 18-2-8z'),no:svg('M6 6l12 12M18 6L6 18'),ok:svg('M5 12l5 5 9-10')};
const okUrl=u=>typeof u=='string'&&u.startsWith('https://firebasestorage.googleapis.com/');
/* Firestore value <-> plain object */
const V=v=>typeof v=='number'?{integerValue:String(Math.round(v))}:Array.isArray(v)?{arrayValue:{values:v.map(V)}}:{stringValue:String(v)};
const F=o=>{const f={};for(const k in o)if(o[k]!=null&&o[k]!=='')f[k]=V(o[k]);return f};
const D=f=>{const o={};for(const k in f){const v=f[k];o[k]=v.stringValue!=null?v.stringValue:v.integerValue!=null?+v.integerValue:v.timestampValue?Date.parse(v.timestampValue):v.arrayValue?(v.arrayValue.values||[]).map(x=>x.stringValue):null}return o};
const fm=ms=>{const s=ms/1000;return s>=60?Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0'):s.toFixed(2)};
const tmf=r=>r.p==3?'DNF':fm(r.t+(r.p==2?2000:0))+(r.p==2?'+2':'');
const isOpen=()=>document.body.dataset.v=='com';
let tk='',tkAt=0,tkW=[],me=null,tab='g',peer=null,fr=[],pf={},cur=null,since='',maxT=0,seen=new Set(),tm=0,hb=0,rec=null,n=0,errT=0;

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
async function upload(blob,type){
 const t=await token(),ext={'image/jpeg':'jpg','video/mp4':'mp4','audio/webm':'webm','audio/mp4':'m4a'}[type]||type.split('/')[1],
  name='com/'+me.uid+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.'+ext,B='x9'+Math.random().toString(36).slice(2),
  body=new Blob(['--'+B+'\r\nContent-Type: application/json; charset=utf-8\r\n\r\n'+JSON.stringify({name,contentType:type})+'\r\n--'+B+'\r\nContent-Type: '+type+'\r\n\r\n',blob,'\r\n--'+B+'--']),
  r=await fetch(SB+'?name='+encodeURIComponent(name),{method:'POST',headers:{Authorization:'Firebase '+t,'X-Goog-Upload-Protocol':'multipart','Content-Type':'multipart/related; boundary='+B},body}),
  j=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(j.error&&j.error.message||'Upload failed ('+r.status+')');e.code=r.status;throw e}
 return SB+'/'+encodeURIComponent(j.name)+'?alt=media&token='+String(j.downloadTokens).split(',')[0]
}

/* ---------- profile and presence ---------- */
const beat=code=>{hb=Date.now();return fs('/profiles/'+me.uid+'?updateMask.fieldPaths=n&updateMask.fieldPaths=seen'+(code?'&updateMask.fieldPaths=code':''),{m:'PATCH',b:{fields:F({n:me.name,seen:Date.now(),code})}})};
async function profile(){
 let p;try{p=D((await fs('/profiles/'+me.uid)).fields)}catch(e){if(e.code!=404)throw e}
 me.code=p&&p.code||Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
 await beat(p&&p.code?'':me.code)
}
const online=u=>!!u&&Date.now()-u.seen<15e4;

/* ---------- screens ---------- */
const body=()=>$('comBody');
const note=t=>'<div class="com-sc"><div class="ct-card"><small style="margin:0">'+t+'</small></div></div>';
function fail(e){
 body().innerHTML=note(e.code==403?'Community isn\u2019t set up on the server yet. Publish the Firestore and Storage rules from the firebase folder.':esc(e.message))+'<div class="com-sc" style="flex:none;padding-top:0"><button class="com-btn p" id="comRetry">Try again</button></div>';
 $('comRetry').onclick=start
}
function tabs(on){
 const e=$('comTabs');e.innerHTML=on?[['g','Group'],['f','Friends'],['a','Account']].map(t=>'<button type="button" data-t="'+t[0]+'"'+(tab==t[0]&&!peer?' class="on"':'')+'>'+t[1]+'</button>').join(''):'';
 e.querySelectorAll('button').forEach(b=>b.onclick=()=>{peer=null;show(b.dataset.t)})
}
function stopAll(){
 clearTimeout(tm);cur=null;
 if(rec){rec.go=false;try{rec.r.stop()}catch(e){}}
 const s=$('cmSheet'),l=$('cmLb');if(s)s.remove();if(l)l.remove()
}
function start(){
 stopAll();$('comTitle').textContent='Community';peer=null;
 if(!N||!N.ready()){tabs(0);body().innerHTML=note(N?'Community isn\u2019t set up in this build.':'Community is available in the Android app.');return}
 if(!N.user()){tabs(0);body().innerHTML='<div class="com-sc"><div id="comAcc"></div></div>';SaturnSync.open();return}
 me={uid:N.uid(),name:(N.name()||'Cuber').slice(0,30)};
 tabs(0);body().innerHTML=note('Connecting\u2026');
 profile().then(()=>show(tab)).catch(fail)
}
function show(t){
 stopAll();tab=t;peer=null;$('comTitle').textContent='Community';tabs(1);
 if(t=='a'){body().innerHTML='<div class="com-sc"><div id="comAcc"></div></div>';SaturnSync.open()}
 else if(t=='f')friends();
 else chat('rooms/community',1);
 loop()
}
function loop(){
 clearTimeout(tm);if(!isOpen()||document.hidden||!me)return;
 tm=setTimeout(async()=>{
  try{if(Date.now()-hb>6e4)await beat('');if(cur)await pollMsgs();else if(tab=='f')await loadFriends();if(cur&&tab=='g'&&++n%5==0)await countOn()}catch(e){}
  loop()
 },cur?3500:8000)
}

/* ---------- chat ---------- */
function chat(parent,grp){
 cur={parent};since='';maxT=0;seen=new Set();
 body().innerHTML=(grp?'<div class="cm-on" id="cmOn"></div>':'')+'<div class="cm-list" id="cmList"></div><div class="cm-err" id="cmErr"></div>'+
  '<div class="cm-bar" id="cmBar"><div class="cb-n"><input type="file" id="cmFile" accept="image/*,video/*" hidden><button class="ic" id="cmPh" type="button" aria-label="Photo or video">'+IC.ph+'</button><button class="ic" id="cmMic" type="button" aria-label="Voice clip">'+IC.mic+'</button><button class="ic" id="cmSv" type="button" aria-label="Share a solve">'+IC.sv+'</button><input id="cmIn" maxlength="1000" placeholder="Message" autocomplete="off"><button class="ic p" id="cmGo" type="button" aria-label="Send">'+IC.go+'</button></div>'+
  '<div class="cb-r"><button class="ic" id="cmRx" type="button" aria-label="Cancel">'+IC.no+'</button><span id="cmRt">0:00</span><button class="ic p" id="cmRs" type="button" aria-label="Send voice clip">'+IC.go+'</button></div></div>';
 $('cmPh').onclick=()=>$('cmFile').click();
 $('cmFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)sendFile(f)};
 $('cmMic').onclick=micStart;$('cmSv').onclick=sheet;
 $('cmRx').onclick=()=>{rec.go=false;rec.r.stop()};$('cmRs').onclick=()=>rec.r.stop();
 const go=()=>{const i=$('cmIn'),v=i.value.trim();if(!v)return;i.value='';post({k:'text',x:v})};
 $('cmGo').onclick=go;$('cmIn').onkeydown=e=>{if(e.key=='Enter')go()};
 pollMsgs(1).catch(fail);if(grp)countOn().catch(()=>{})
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
 const l=$('cmList');if(!l)return;const near=first||l.scrollHeight-l.scrollTop-l.clientHeight<140;
 for(const m of a){if(seen.has(m.id))continue;seen.add(m.id);if(m.t>maxT){maxT=m.t;since=m.ts}l.appendChild(bub(m))}
 if(first&&!a.length)l.innerHTML='<div class="cm-empty">No messages yet. Say hi!</div>';
 else{const e=l.querySelector('.cm-empty');if(e&&a.length)e.remove()}
 if(near)l.scrollTop=l.scrollHeight
}
function bub(m){
 const mine=m.u==me.uid,d=document.createElement('div'),dt=new Date(m.t),today=dt.toDateString()==new Date().toDateString();
 d.className='cm'+(mine?' me':'');d.dataset.id=m.id;
 let h=mine?'':'<span class="cm-nm">'+esc(m.n)+'</span>';
 if(m.k=='solve')h+='<div class="cs"><div class="cs-h"><span>'+esc(m.pz)+'</span><b>'+esc(m.tm)+'</b></div>'+(m.sc?'<code>'+esc(m.sc)+'</code><button type="button" class="cs-c" data-sc="'+esc(m.sc)+'">Copy scramble</button>':'')+'</div>';
 else if(m.k=='img'&&okUrl(m.m))h+='<img src="'+esc(m.m)+'" loading="lazy" alt="Photo">';
 else if(m.k=='vid'&&okUrl(m.m))h+='<video src="'+esc(m.m)+'" controls playsinline preload="metadata"></video>';
 else if(m.k=='aud'&&okUrl(m.m))h+='<audio src="'+esc(m.m)+'" controls preload="none"></audio>';
 else h+='<span class="cm-tx">'+esc(m.x).replace(/https?:\/\/[^\s<]+/g,u=>'<a href="'+u+'" target="_blank" rel="noopener">'+u+'</a>')+'</span>';
 h+='<time>'+dt.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+(today?'':' \u00b7 '+dt.toLocaleDateString([],{month:'short',day:'numeric'}))+'</time>'+(mine?'<button type="button" class="cm-x" aria-label="Delete message">'+IC.no+'</button>':'');
 d.innerHTML=h;
 const im=d.querySelector('img');if(im)im.onclick=()=>{const l=document.createElement('div');l.id='cmLb';l.className='cm-lb';l.innerHTML='<img src="'+esc(m.m)+'" alt="">';l.onclick=()=>l.remove();document.body.appendChild(l)};
 const cp=d.querySelector('.cs-c');if(cp)cp.onclick=()=>{try{SaturnNative.copy(cp.dataset.sc)}catch(e){try{navigator.clipboard.writeText(cp.dataset.sc)}catch(_){}}cp.textContent='Copied'};
 const x=d.querySelector('.cm-x');if(x)x.onclick=()=>{if(!confirm('Delete this message?'))return;const p=cur&&cur.parent;fs('/'+p+'/msgs/'+m.id,{m:'DELETE'}).then(()=>d.remove()).catch(e=>toast(e.message))};
 return d
}
function toast(t){const e=$('cmErr');if(!e)return;e.textContent=t;clearTimeout(errT);errT=setTimeout(()=>{e.textContent=''},4000)}
async function post(m){
 const c=cur;if(!c)return;
 try{
  await fs(':commit',{m:'POST',b:{writes:[{update:{name:RN+'/'+c.parent+'/msgs/'+Math.random().toString(36).slice(2,12)+Date.now().toString(36),fields:F({...m,u:me.uid,n:me.name})},updateTransforms:[{fieldPath:'t',setToServerRequestTime:'REQUEST_TIME'}]}]}});
  await pollMsgs()
 }catch(e){toast(e.message)}
}
async function countOn(){
 const r=await query('',{from:[{collectionId:'profiles'}],where:{fieldFilter:{field:{fieldPath:'seen'},op:'GREATER_THAN',value:{integerValue:String(Date.now()-15e4)}}},limit:100}),e=$('cmOn');
 if(e)e.textContent=r.length+' online now'
}

/* ---------- media, voice, solves ---------- */
async function shrink(f){
 const b=await createImageBitmap(f),s=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');
 c.width=Math.round(b.width*s);c.height=Math.round(b.height*s);c.getContext('2d').drawImage(b,0,0,c.width,c.height);
 return new Promise((ok,no)=>c.toBlob(x=>x?ok(x):no(new Error('Image failed')),'image/jpeg',.82))
}
async function sendFile(f){
 const ty=f.type||'',img=ty.startsWith('image/'),vid=ty.startsWith('video/'),aud=ty.startsWith('audio/');
 if(!img&&!vid&&!aud)return toast('Only photos, videos and voice clips can be sent.');
 let b=f;
 if(img&&ty!='image/gif'){try{b=await shrink(f)}catch(e){}}
 if(b.size>MAXV)return toast('That file is too large (max 30 MB).');
 toast('Sending\u2026');
 try{
  const t=b.type.split(';')[0],u=await upload(b,t);
  await post({k:img?'img':vid?'vid':'aud',m:u});
  if($('cmErr'))$('cmErr').textContent=''
 }catch(e){toast(e.code==403?'Upload was refused. Check the Storage rules.':e.message)}
}
const fmt2=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
async function micStart(){
 if(rec)return;
 if(!navigator.mediaDevices||!window.MediaRecorder)return toast('Voice clips aren\u2019t supported here.');
 try{
  const st=await navigator.mediaDevices.getUserMedia({audio:true}),mt=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'',r=new MediaRecorder(st,mt?{mimeType:mt}:undefined),ch=[];
  const x=rec={r,go:true,t0:Date.now()};
  r.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
  r.onstop=()=>{st.getTracks().forEach(t=>t.stop());clearInterval(x.iv);rec=null;const b=$('cmBar');if(b)b.classList.remove('rec');if(x.go&&ch.length)sendFile(new Blob(ch,{type:r.mimeType||mt||'audio/webm'}))};
  r.start();$('cmBar').classList.add('rec');$('cmRt').textContent='0:00';
  x.iv=setInterval(()=>{const s=Math.floor((Date.now()-x.t0)/1000);$('cmRt').textContent=fmt2(s);if(s>=MAXA)r.stop()},250)
 }catch(e){toast('Microphone unavailable. Allow it when asked.')}
}
function sheet(){
 try{Saturn.flush()}catch(e){}
 let s;try{const d=JSON.parse(LS.getItem('saturn'));s=d.S[d.c]}catch(e){}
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
 body().innerHTML='<div class="com-sc"><div class="ct-card"><b>Your friend code</b><div class="fc"><code>'+esc(me.code)+'</code><button type="button" class="com-btn" id="fcCp">Copy</button></div><small>Share it so a friend can add you.</small></div>'+
  '<div class="ct-card"><b>Add a friend</b><div class="fa"><input id="faIn" maxlength="8" placeholder="Friend code" autocapitalize="characters" autocomplete="off"><button type="button" class="com-btn p" id="faGo">Add</button></div><small id="faMsg"></small></div><div id="frList"></div></div>';
 $('fcCp').onclick=()=>{try{SaturnNative.copy(me.code)}catch(e){try{navigator.clipboard.writeText(me.code)}catch(_){}}$('fcCp').textContent='Copied'};
 $('faGo').onclick=addFriend;
 loadFriends().catch(fail)
}
const fmsg=t=>{const e=$('faMsg');if(e)e.textContent=t};
async function addFriend(){
 const c=$('faIn').value.trim().toUpperCase();if(!c)return;fmsg('Looking\u2026');
 try{
  const r=await query('',{from:[{collectionId:'profiles'}],where:{fieldFilter:{field:{fieldPath:'code'},op:'EQUAL',value:{stringValue:c}}},limit:1});
  if(!r.length)return fmsg('No one has that code.');
  const o=idOf(r[0].document);if(o==me.uid)return fmsg('That is your own code.');
  const m=[me.uid,o].sort();
  try{await fs('/friendships?documentId='+m.join('_'),{m:'POST',b:{fields:F({m,from:me.uid,s:'pending'})}});fmsg('Request sent.');$('faIn').value=''}
  catch(e){fmsg(e.code==409?'Already requested or friends. Check the list below.':e.message)}
  loadFriends()
 }catch(e){fmsg(e.message)}
}
async function loadFriends(){
 const r=await query('',{from:[{collectionId:'friendships'}],where:{fieldFilter:{field:{fieldPath:'m'},op:'ARRAY_CONTAINS',value:{stringValue:me.uid}}}});
 fr=r.map(x=>{const d=D(x.document.fields);return{p:idOf(x.document),o:d.m.find(i=>i!=me.uid),from:d.from,s:d.s}});
 if(fr.length){const g=await fs(':batchGet',{m:'POST',b:{documents:fr.map(f=>RN+'/profiles/'+f.o)}});for(const x of g)if(x.found)pf[idOf(x.found)]=D(x.found.fields)}
 drawFriends()
}
function drawFriends(){
 const e=$('frList');if(!e||tab!='f'||peer)return;
 const nm=f=>esc(pf[f.o]?pf[f.o].n:'Cuber'),inc=fr.filter(f=>f.s=='pending'&&f.from!=me.uid),snt=fr.filter(f=>f.s=='pending'&&f.from==me.uid),
  ok=fr.filter(f=>f.s=='ok').sort((a,b)=>online(pf[b.o])-online(pf[a.o])||nm(a).localeCompare(nm(b)));
 let h='';
 if(inc.length)h+='<h2 class="com-g">Requests</h2>'+inc.map(f=>'<div class="fr"><b>'+nm(f)+'</b><span><button type="button" class="ic p" data-a="acc" data-p="'+f.p+'" aria-label="Accept">'+IC.ok+'</button><button type="button" class="ic" data-a="del" data-p="'+f.p+'" aria-label="Decline">'+IC.no+'</button></span></div>').join('');
 h+='<h2 class="com-g">Friends</h2>'+(ok.length?ok.map(f=>'<div class="fr go" data-a="dm" data-p="'+f.p+'"><i class="dot'+(online(pf[f.o])?' on':'')+'"></i><b>'+nm(f)+'</b><small>'+(online(pf[f.o])?'Online':'Offline')+'</small><button type="button" class="ic" data-a="rm" data-p="'+f.p+'" aria-label="Remove friend">'+IC.no+'</button></div>').join(''):'<div class="ct-card"><small style="margin:0">No friends yet. Add someone with their code.</small></div>');
 if(snt.length)h+='<h2 class="com-g">Sent</h2>'+snt.map(f=>'<div class="fr"><b>'+nm(f)+'</b><span><small>Pending</small><button type="button" class="ic" data-a="del" data-p="'+f.p+'" aria-label="Cancel request">'+IC.no+'</button></span></div>').join('');
 e.innerHTML=h
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('#frList [data-a]');if(!b)return;
 const a=b.dataset.a,f=fr.find(x=>x.p==b.dataset.p);if(!f)return;
 if(a=='dm'&&!e.target.closest('button')){openDM(f);return}
 try{
  if(a=='acc')await fs('/friendships/'+f.p+'?updateMask.fieldPaths=s',{m:'PATCH',b:{fields:F({s:'ok'})}});
  else if(a=='del'||(a=='rm'&&confirm('Remove '+(pf[f.o]?pf[f.o].n:'this friend')+'?')))await fs('/friendships/'+f.p,{m:'DELETE'});
  else return;
  loadFriends()
 }catch(x){fmsg(x.message)}
});
function openDM(f){
 stopAll();peer=f;tabs(1);$('comTitle').textContent=pf[f.o]?pf[f.o].n:'Chat';
 chat('chats/'+f.p,0);loop()
}

/* ---------- wiring ---------- */
window.SaturnCom={
 tok(t){const w=tkW;tkW=[];if(t){tk=t;tkAt=Date.now()}w.forEach(x=>t?x.ok(t):x.no(new Error('Sign in again.')))},
 auth(){tk='';me=null;if(isOpen())start()}
};
$('comHome').onclick=()=>{if(peer)show('f');else history.back()};
new MutationObserver(()=>{if(isOpen())start();else{clearTimeout(tm);stopAll()}}).observe(document.body,{attributes:true,attributeFilter:['data-v']});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)loop()});
})();

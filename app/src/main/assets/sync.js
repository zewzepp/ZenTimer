/* Google sign-in and cloud sync (Android app only). Local and cloud solves are merged, so neither side loses anything.
   A solve deleted on one device stays deleted: anything that was in the last synced state and is now missing on a side was deleted there. */
(()=>{
const N=window.SaturnCloud,$=i=>document.getElementById(i),LS=localStorage;
if(!N)return;
const rd=k=>{try{return JSON.parse(LS.getItem(k))}catch(e){return null}};
const BK='saturn-base',TK='saturn-sync-t';
let busy=0,msg='',last=0;
const key=(s,r)=>s.n+'/'+s.p+'|'+(r.d||'')+':'+r.t+':'+r.p;
const flat=S=>{const m=new Map();for(const s of S)for(const r of s.t)m.set(key(s,r),[s,r]);return m};
const ma=(a,b)=>{const o={...a};for(const k in b)o[k]=o[k]?Math.min(o[k],b[k]):b[k];return o};
function merge(L,R){
 const base=new Set(rd(BK)||[]),fl=flat(L.S),fr=flat(R.S),ses=new Map(),keep=new Set();
 for(const s of [...L.S,...R.S]){const k=s.n+'/'+s.p;if(!ses.has(k))ses.set(k,{n:s.n,p:s.p,t:[]})}
 for(const [k,[s,r]] of [...fl,...fr]){
  if(keep.has(k))continue;
  if((fl.has(k)&&fr.has(k))||!base.has(k)){keep.add(k);ses.get(s.n+'/'+s.p).t.push(r)}
 }
 const S=[...ses.values()];for(const s of S)s.t.sort((x,y)=>(x.d||0)-(y.d||0));
 const c=L.S[L.c]?L.S[L.c].n+'/'+L.S[L.c].p:'';
 return{S,c:Math.max(0,S.findIndex(s=>s.n+'/'+s.p==c)),keep}
}
function render(){
 const e=$('achAcc');if(!e)return;
 const u=N.ready()?N.user():null;
 if(!N.ready())e.innerHTML='<div class="ct-card"><b>Cloud sync</b><small>Sync isn\u2019t set up in this build.</small></div>';
 else if(!u)e.innerHTML='<div class="ct-card"><b>Sync across devices</b><small>Sign in with Google to back up your solves and achievements.</small><button class="ach-btn p" id="accIn">Sign in with Google</button>'+(msg?'<small>'+msg+'</small>':'')+'</div>';
 else{const t=+LS.getItem(TK);e.innerHTML='<div class="ct-card"><b>'+u.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';')+'</b><small>'+(msg||(t?'Last synced '+new Date(t).toLocaleString():'Not synced yet'))+'</small><button class="ach-btn p" id="accSync">Sync now</button><button class="ach-btn" id="accOut">Sign out</button></div>'}
 const i=$('accIn'),s=$('accSync'),o=$('accOut');
 if(i)i.onclick=()=>{msg='';N.signIn()};
 if(s)s.onclick=()=>sync(1);
 if(o)o.onclick=()=>N.signOut();
}
function sync(force){
 if(busy||!N.ready()||!N.user())return;
 if(!force&&Date.now()-last<6e4)return;
 busy=1;last=Date.now();msg='Syncing\u2026';render();N.pull()
}
function pulled(data){
 try{
  Saturn.flush();
  const Ld=rd('saturn')||{S:[],c:0},R=data?JSON.parse(data):{S:[],ach:{}},M=merge(Ld,R);
  if(JSON.stringify(M.S)!=JSON.stringify(Ld.S)&&!Saturn.apply(M.S,M.c)){busy=0;msg='Finish your solve, then sync again.';render();return}
  const ach=ma(rd('saturn-ach'),R.ach),out=JSON.stringify({S:M.S,ach});
  LS.setItem('saturn-ach',JSON.stringify(ach));LS.setItem(BK,JSON.stringify([...M.keep]));
  if(out!=data)N.push(out);else done()
 }catch(e){busy=0;msg='Sync failed: '+e.message;render()}
}
function done(){busy=0;msg='';LS.setItem(TK,Date.now());render()}
window.SaturnSync={
 open(){render();sync(0)},
 cb(t,d){
  if(t=='in'){LS.removeItem(BK);render();sync(1)}
  else if(t=='out'){LS.removeItem(BK);LS.removeItem(TK);busy=0;msg='';render()}
  else if(t=='pulled')pulled(d);
  else if(t=='pushed')done();
  else{busy=0;msg=d||'Something went wrong.';render()}
 }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)sync(0)});
setTimeout(()=>sync(0),2500);
})();

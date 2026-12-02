/* Achievements: worked out from the saved solves. Unlock dates are stored, so deleting solves never removes an achievement. */
(()=>{
const $=i=>document.getElementById(i),AK='saturn-ach',NK='saturn-ach-new';
const rd=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const val=r=>r.p==3?Infinity:r.t+(r.p==2?2000:0);
const dn=t=>{const x=new Date(t);return Math.round(new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime()/864e5)};
const sec=ms=>(ms/1000).toFixed(2)+' s',PZ=['2x2','3x3','4x4','5x5'];
function stats(){
 try{Saturn.flush()}catch(e){}
 const S=(rd('saturn')||{}).S||[],o={n:0,best:{},ao5:{},day:{},pz:new Set(),ses:0};
 for(const s of S){
  if(!s.t.length)continue;
  o.ses++;o.pz.add(s.p);o.n+=s.t.length;
  const v=s.t.map(val),f=v.filter(isFinite);
  for(const r of s.t)if(r.d){const k=dn(r.d);o.day[k]=(o.day[k]||0)+1}
  if(f.length)o.best[s.p]=Math.min(o.best[s.p]??Infinity,f.reduce((a,b)=>a<b?a:b));
  for(let i=4;i<v.length;i++){const w=v.slice(i-4,i+1).sort((a,b)=>a-b);if(!isFinite(w[3]))continue;const a=(w[1]+w[2]+w[3])/3;if(a<(o.ao5[s.p]??Infinity))o.ao5[s.p]=a}
 }
 let run=0,p=-9;o.streak=0;
 for(const d of Object.keys(o.day).map(Number).sort((a,b)=>a-b)){run=d==p+1?run+1:1;if(run>o.streak)o.streak=run;p=d}
 o.maxDay=Math.max(0,...Object.values(o.day));
 return o
}
const B3=s=>s.best['3x3']??Infinity,A3=s=>s.ao5['3x3']??Infinity;
const cnt=(id,name,n)=>({id,g:'Solves',name,d:n+' solve'+(n>1?'s':''),ok:s=>s.n>=n,p:s=>[Math.min(s.n,n),n]});
const sgl=(id,name,t)=>({id,g:'Speed',name,d:'3x3 single under '+t+' s',ok:s=>B3(s)<t*1000,h:s=>isFinite(B3(s))?'Best '+sec(B3(s)):'No 3x3 yet'});
const avg=(id,name,t)=>({id,g:'Averages',name,d:'3x3 average of 5 under '+t+' s',ok:s=>A3(s)<t*1000,h:s=>isFinite(A3(s))?'Best '+sec(A3(s)):'Needs 5 solves'});
const stk=(id,name,n)=>({id,g:'Habits',name,d:'Solve '+n+' days in a row',ok:s=>s.streak>=n,p:s=>[Math.min(s.streak,n),n]});
const A=[
 cnt('n1','First Solve',1),cnt('n10','Warming Up',10),cnt('n100','Centurion',100),cnt('n500','Dedicated',500),cnt('n1k','Thousand Club',1000),cnt('n5k','Cubing Machine',5000),
 sgl('s60','Under a Minute',60),sgl('s30','Half a Minute',30),sgl('s20','Twenty',20),sgl('s15','Fifteen',15),sgl('s12','Dozen',12),sgl('s10','Sub-10',10),
 avg('a30','Steady',30),avg('a20','Consistent',20),avg('a15','Sharp',15),avg('a12','Precise',12),
 stk('k3','Three in a Row',3),stk('k7','Week Streak',7),stk('k30','Monthly Habit',30),
 {id:'day50',g:'Habits',name:'Marathon',d:'50 solves in one day',ok:s=>s.maxDay>=50,p:s=>[Math.min(s.maxDay,50),50]},
 {id:'all',g:'Variety',name:'All-Rounder',d:'Solve 2x2, 3x3, 4x4 and 5x5',ok:s=>PZ.every(p=>s.pz.has(p)),p:s=>[PZ.filter(p=>s.pz.has(p)).length,4]},
 {id:'ses3',g:'Variety',name:'Organizer',d:'Solve in 3 different sessions',ok:s=>s.ses>=3,p:s=>[Math.min(s.ses,3),3]}
];
function check(){
 const s=stats(),m=rd(AK)||{},nw=rd(NK)||[];let ch=0;
 for(const a of A)if(!m[a.id]&&a.ok(s)){m[a.id]=Date.now();nw.push(a.id);ch=1}
 if(ch){localStorage.setItem(AK,JSON.stringify(m));localStorage.setItem(NK,JSON.stringify(nw))}
 return{s,m,nw}
}
function sub(){const{m,nw}=check(),n=A.filter(a=>m[a.id]).length,e=$('achSub');if(e)e.textContent=n+' of '+A.length+' unlocked'+(nw.length?' · '+nw.length+' new':'')}
function draw(){
 const{s,m,nw}=check();let h='',g='';
 for(const a of A){
  if(a.g!=g){g=a.g;h+=`<h2 class="ach-g">${g}</h2>`}
  const u=!!m[a.id],pr=a.p&&a.p(s),t=u?new Date(m[a.id]).toLocaleDateString():a.h?a.h(s):pr[0]+' / '+pr[1];
  h+=`<div class="ach${u?' on':''}"><i>${u?'✓':''}</i><div><b>${a.name}${nw.includes(a.id)?'<em>New</em>':''}</b><small>${a.d}</small>${!u&&pr?`<span class="bar"><s style="width:${pr[0]/pr[1]*100}%"></s></span>`:''}</div><span class="v">${t}</span></div>`
 }
 $('achBody').innerHTML=h;localStorage.removeItem(NK);
 if(window.SaturnSync)SaturnSync.open()
}
new MutationObserver(()=>{const v=document.body.dataset.v;if(v=='ach')draw();else if(v=='home')sub()}).observe(document.body,{attributes:true,attributeFilter:['data-v']});
$('achHome').onclick=()=>history.back();
sub();
})();

(()=>{
const $=i=>document.getElementById(i),P=(n)=>{try{SFX.play(n)}catch(e){}},G={U:0,D:0,R:1,L:1,F:2,B:2},PZ={'2x2':['URF',11],'3x3':['URFDLB',20],'4x4':['URFDLB',40],'5x5':['URFDLB',60]},
DEF={insp:0,ilen:15,alert:0,hold:300,live:0,dec:3,mph:1,keep:0,ssz:2,two:0,bgdim:35,bgblur:0,sfx:0,ui:1,vol:100,dark:1},esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let D={set:{...DEF},S:[{n:'Session 1',p:'3x3',t:[]}],c:0},wl=null,scr='',st='idle',pv='idle',t0=0,hT=0,iI=0,iT=0,pen=0,raf=0,sp=[],al=[0,0],ac=null,np='3x3',blk=0,shown=false,sel=new Set(),lp=0,lpd=0,ex=-1;const pr={L:0,R:0};
try{const x=JSON.parse(localStorage.getItem('saturn'));if(x&&x.S&&x.S.length)D={S:x.S,c:Math.min(x.c|0,x.S.length-1),set:{...DEF,...x.set}};['vib','hide','diff','side'].forEach(k=>delete D.set[k]);if(D.set.two>1)D.set.two=1}catch(e){}
try{localStorage.removeItem('saturnw')}catch(e){}
let sv=0,LT=0,lim=150;const flush=()=>{clearTimeout(sv);sv=0;try{localStorage.setItem('saturn',JSON.stringify(D))}catch(e){}},save=()=>{if(!sv)sv=setTimeout(flush,350)},ses=()=>D.S[D.c],V=$('vtimer'),IN=()=>D.set.insp;
// views
async function wake(){try{const w=D.set.keep&&document.body.dataset.v=='timer'&&!document.hidden;try{window.SaturnNative&&SaturnNative.keepOn&&SaturnNative.keepOn(!!w)}catch(_){}if(w&&!wl&&navigator.wakeLock){wl=await navigator.wakeLock.request('screen');wl.onrelease=()=>wl=null}else if(!w&&wl)wl.release()}catch(e){}}
function orient(){try{if(window.SaturnNative&&SaturnNative.timerOrientation)SaturnNative.timerOrientation(!!D.set.two&&document.body.dataset.v=='timer')}catch(e){}}
const HM=$('vhome').firstElementChild,RM=matchMedia('(prefers-reduced-motion: reduce)').matches;let navBusy=0;
/* screen changes: the new screen rises 12 px and fades in (back to home: settles from 98.5%), the old one fades out; Saturn eases to the new screen's pose in CSS */
function viewSwap(v){
 const all=[...document.querySelectorAll('.view')],prev=all.find(e=>e.classList.contains('on')),nx=document.getElementById('v'+v);
 if(!nx||prev===nx||matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('lite')){all.forEach(e=>{e.classList.remove('out');e.classList.toggle('on',e===nx)});return}
 all.forEach(e=>e.classList.remove('out'));
 if(prev){prev.classList.remove('on');prev.classList.add('out');clearTimeout(prev._o);prev._o=setTimeout(()=>prev.classList.remove('out'),240)}
 document.body.dataset.dir=v=='home'?'back':'fwd';
 void nx.offsetWidth;nx.classList.add('on');
}
const setV=v=>{if(v=='home')homeReset();document.body.dataset.v=v;orient();viewSwap(v);wake()};
history.replaceState({v:'home'},'');setV('home');setTimeout(homeStats,0);
setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>SaturnC.init()),3800);
addEventListener('popstate',e=>setV(e.state&&e.state.v||'home'));document.addEventListener('visibilitychange',wake);
function homeStats(){const e=$('heroSt');if(!e)return;try{const a=D.S.filter(x=>x.p=='3x3').reduce((r,x)=>r.concat(x.t),[]),v=a.map(val).filter(isFinite),s=D.S[D.c]||D.S[0],r=s.t;
 if(!v.length){e.innerHTML='<span class="n">No solves yet</span>';return}
 const b=Math.min(...v),a5=ao(r,5);e.innerHTML='<span>Best '+fmt(b)+'</span>'+(a5!=null?'<span>Ao5 '+fmt(a5)+'</span>':'')+'<span class="n">'+a.length+' solve'+(a.length==1?'':'s')+'</span>'}catch(x){e.innerHTML=''}}
function homeReset(){homeStats();navBusy=0;HM.classList.remove('go');HM.querySelectorAll('.sel,.away').forEach(e=>e.classList.remove('sel','away'))}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=e=>{if(navBusy)return;
 const v=b.dataset.go,go=()=>{history.pushState({v},'');setV(v)};
 if(RM){go();return}
 navBusy=1;const r=b.getBoundingClientRect(),x=e.clientX||r.left+r.width/2,y=e.clientY||r.top+r.height/2,W=innerWidth,H=innerHeight,
  far=Math.max(Math.hypot(x,y),Math.hypot(W-x,y),Math.hypot(x,H-y),Math.hypot(W-x,H-y));
 b.style.setProperty('--mx',((x-r.left)/r.width*100).toFixed(0)+'%');b.style.setProperty('--my',((y-r.top)/r.height*100).toFixed(0)+'%');
 HM.classList.add('go');b.classList.add('sel');let k=0;HM.querySelectorAll('.big').forEach(o=>{if(o!=b){o.classList.add('away');o.style.setProperty('--k',k++)}});
 setTimeout(go,LT?140:200)});
$('xHome').onclick=()=>history.back();
// scramble

function gen(){const pz=ses().p,[m,n]=PZ[pz],c3=pz=='3x3',w=/[45]/.test(pz[0]);
 const mk=()=>{const o=[];let l='',p='';while(o.length<n){const f=m[SaturnC.rnd()*m.length|0];if(f==l||(G[f]==G[l]&&G[p]==G[l]))continue;o.push(f+(w&&SaturnC.rnd()<.35?'w':'')+['',"'",'2'][SaturnC.rnd()*3|0]);p=l;l=f}return o.join(' ')};
 scr=c3&&rs3()||mk();hint(0);$('xScr').textContent=scr;drawNet()}
// 3x3 scrambles: random-state, same method as csTimer (min2phase.js is csTimer's own solver: random cube state -> solve it -> scramble = the solution backwards).
// Its tables take a moment to build, so they are warmed up once after the intro; until then the old random-move scramble is used.
let m2p=0;
function rs3(){if(!m2p||!window.min2phase)return'';try{const m=min2phase,r=new m.Search().solution(m.randomCube(),21,1e9,50,m.INVERSE_SOLUTION).trim().split(/\s+/).join(' ');return/^[URFDLB][2']?( [URFDLB][2']?)*$/.test(r)?r:''}catch(e){return''}}
function warm(){if(m2p||!window.min2phase)return;try{min2phase.solve(min2phase.randomCube());m2p=1;if(st=='idle'&&ses().p=='3x3'&&!shown){gen();}}catch(e){}}
// cross hint (light bulb under the eye): optimal white cross for the current 3x3 scramble
function hint(on){const e=$('xHint');e.hidden=!on;$('xHintB').classList.toggle('on',!!on);if(on){const h=SaturnC.crossHint(scr);const x=h||'Already solved';e.style.setProperty('--n',Math.max(x.length,18));e.innerHTML='<small>White cross · z2 first</small><b>'+x.replace(/^z2 /,'<i>z2</i> ')+'</b>'}}
$('xHintB').onclick=()=>{if(st!='idle'&&st!='insp')return;hint($('xHint').hidden?1:0)};
// scrambled cube layout (net) shown at the bottom middle
const SCH={U:'#f5f5f5',D:'#ffd23f',F:'#25c26e',B:'#2f7bff',R:'#ef4444',L:'#ff8a1f'};let netN=0,netR=[];
function drawNet(){const N=+ses().p[0],g=$('xNetS');
 if(N!=netN){const L=SaturnC.netLayout(N);netN=N;g.setAttribute('viewBox',`-.1 -.1 ${(L.w+.2).toFixed(2)} ${(L.h+.2).toFixed(2)}`);
  g.innerHTML=L.cells.map(c=>`<rect x="${c.x.toFixed(2)}" y="${c.y.toFixed(2)}" width="1" height="1" rx=".1"/>`).join('');netR=[...g.querySelectorAll('rect')]}
 const c=SaturnC.net(N,scr),k=SCH;netR.forEach((r,i)=>r.setAttribute('fill',k[c[i]]))}
// maths
const val=r=>r.p==3?Infinity:r.t+(r.p==2?2000:0);
function fmt(ms){const d=D.set.dec;if(ms==null)return'--';if(!isFinite(ms))return'DNF';const s=ms/1000,m=s/60|0,x=(s-m*60).toFixed(d);return m?m+':'+(x.length<d+3?'0':'')+x:x}
const lab=r=>fmt(val(r))+(r.p==2?'+':''),secs=t=>{const s=t/1000|0;return s>=60?(s/60|0)+':'+('0'+s%60).slice(-2):''+s};
const phs=a=>a.map((t,i)=>`P${i+1} ${fmt(t-(a[i-1]||0))}`).join('  '),phTxt=r=>r.ph&&r.ph.length?phs([...r.ph,r.t]):'';
function ao(a,n){if(a.length<n)return null;const v=a.slice(-n).map(val).sort((x,y)=>x-y),k=Math.ceil(n*.05),m=v.slice(k,n-k);return m.includes(Infinity)?Infinity:m.reduce((x,y)=>x+y)/m.length}
const sub=t=>Math.floor(t/1000)+1;
function stats(){const a=ses().t,v=a.map(val).filter(isFinite),mean=v.length?v.reduce((x,y)=>x+y)/v.length:null,best=v.length?Math.min(...v):null,
 sd=v.length?Math.sqrt(v.reduce((s,x)=>s+(x-mean)**2,0)/v.length):null,c=(k,x)=>`<div><small>${k}</small><b>${x}</b></div>`;
 $('xL').innerHTML=c('Best',fmt(best))+c('Mean',fmt(mean))+c('Deviation',fmt(sd))+c('Count',a.length);
 $('xAo').innerHTML=[5,12,50,100,1000].map(n=>`<div><small>Ao${n}</small><b>${fmt(ao(a,n))}</b></div>`).join('');
 // times solved: the oldest of the last five sits at the bottom, new solves stack on top; the label is the sub-N of the average of every solve of this puzzle (all sessions); recent times in that same sub-N are lit
 const r=a.slice(-5),al=D.S.filter(s=>s.p==ses().p).flatMap(s=>s.t).map(val).filter(isFinite),sb=al.length?sub(al.reduce((x,y)=>x+y)/al.length):0;
 $('xRec').innerHTML=r.length?'<div class="rl">'+r.map((x,i)=>{const y=val(x);return`<span${isFinite(y)&&sub(y)==sb?' class="hl"':''}>${lab(x)}</span>`}).join('')+'</div><em>'+(sb?'Sub '+sb+' avg':'Times solved')+'</em>':'<em>Times solved</em>'}
// timer
const cls=c=>{$('xTime').className=c;V.dataset.c=c};
/* time display auto-fits: 59.999 -> 1:14.679 -> 1:02:14.679 never overflows */
let fitN=-1,fitW=0;
function fit(force){const e=$('xTime'),s=e.textContent,n=s.length,w=e.clientWidth;if(!force&&n===fitN&&w===fitW)return;fitN=n;fitW=w;
 e.style.setProperty('--k',1);const f=e.firstChild;if(!f||!w){fitN=-1;return}const r=document.createRange();r.selectNodeContents(e);const tw=r.getBoundingClientRect().width;
 if(tw>w-24)e.style.setProperty('--k',Math.max(.2,(w-24)/tw).toFixed(3))}
const disp=t=>{$('xTime').textContent=t;fit()};
addEventListener('resize',()=>fit(1));
function showLast(){const r=shown?ses().t.slice(-1)[0]:null;disp(r?lab(r):fmt(0));$('xPh').textContent=r?phTxt(r):'';$('xAct').style.visibility=r?'visible':'hidden';if(r){const q=$('xAct').querySelectorAll('button');q[0].disabled=r.p>=2;q[1].disabled=r.p==3;q[2].disabled=!(r.u&&r.u.length)}}
function beep(f){try{ac=ac||new AudioContext();if(ac.state=='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6,t+.01);g.gain.setValueAtTime(.6,t+.2);g.gain.exponentialRampToValueAtTime(.0001,t+.32);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.34)}catch(e){}}
function say(s){if(D.set.alert==1){try{SFX.play(s>8?'al2':'al1',true)}catch(e){}}else if(D.set.alert==2&&window.AndroidTTS){try{AndroidTTS.speak(s+' seconds')}catch(e){}}else if(D.set.alert==2&&window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(s+' seconds'))}}
function showI(){const L=D.set.ilen,e=(performance.now()-iT)/1000;disp(e<=L?String(Math.max(0,L-Math.floor(e))):e<L+2?'+2':'DNF');[8,12].forEach((a,n)=>{if(e>=a&&e<L&&!al[n]){al[n]=1;say(a)}})}
function insp(){st='insp';al=[0,0];iT=performance.now();cls('insp');try{if(D.set.alert==1){ac=ac||new AudioContext();ac.resume()}}catch(e){}showI();iI=setInterval(showI,25);$('xAct').style.visibility='hidden';$('xPh').textContent=''}
let lt=0,ltx='';function loop(){if(st!='run')return;const n=performance.now(),t=n-t0;if(!LT||n-lt>=33){lt=n;const s=D.set.live==0?fmt(t):D.set.live==1?secs(t):'• • •';if(s!==ltx){ltx=s;disp(s)}}raf=requestAnimationFrame(loop)}
function start(){clearInterval(iI);const L=D.set.ilen,e=pv=='insp'?(performance.now()-iT)/1000:0;pen=pv=='insp'?(e>=L+2?3:e>L?2:0):0;
 st='run';ltx='';sp=[];t0=performance.now();cls('');$('xAct').style.visibility='hidden';$('xPh').textContent='';V.classList.add('solving');hint(0);P('start');loop()}
function stop(){const t=performance.now()-t0;cancelAnimationFrame(raf);st='idle';shown=true;V.classList.remove('solving');
 const prev=ses().t.map(val).filter(isFinite),nv=pen==3?Infinity:Math.round(t)+(pen==2?2000:0);P(prev.length&&nv<prev.reduce((a,b)=>a<b?a:b)?'pb':'stop');ses().t.push({t:Math.round(t),p:pen,s:scr,d:Date.now(),...(sp.length?{ph:sp.slice()}:{})});save();render();opts();setTimeout(gen,30)}
function runTap(){if(D.set.mph>1&&sp.length<D.set.mph-1){sp.push(Math.round(performance.now()-t0));P('split');$('xPh').textContent=phs(sp);return 0}stop();return 1}
function down(){if(st=='run'){runTap();return}
 if(st=='idle'&&IN()){st='tap';return}
 if(st!='idle'&&st!='insp')return;
 pv=st;st='hold';cls('red');P('hold');hT=setTimeout(()=>{if(st=='hold'){st='ready';cls('green');P('ready')}},D.set.hold)}
function up(){clearTimeout(hT);if(st=='tap')return insp();if(st=='ready')return start();if(st=='hold'){st=pv;cls(pv=='insp'?'insp':'');P('cancel')}}
// one-hand: whole screen is the touch area
$('xTab0').addEventListener('pointerdown',e=>{if(!D.set.two&&(st=='run'||!e.target.closest('button')))down()});
$('xTab0').addEventListener('pointerup',()=>{if(!D.set.two)up()});
function cancelHold(){clearTimeout(hT);if(st=='tap')st='idle';else if(st=='hold'||st=='ready'){st=pv;cls(pv=='insp'?'insp':'');P('cancel')}}
$('xTab0').addEventListener('pointercancel',()=>{if(!D.set.two)cancelHold()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!D.set.two)cancelHold()});
// two-hand: both pads held = ready, release both = start, both again = stop
function pd(s){pr[s]=1;$('p'+s).classList.add('d');if(blk)return;if(st=='run'){if(pr.L&&pr.R){blk=1;runTap()}return}if(pr.L&&pr.R)down()}
function pu(s){if(!pr[s])return;pr[s]=0;$('p'+s).classList.remove('d');if(!pr.L&&!pr.R)blk=0;if(blk)return;if(st=='hold'||!pr.L&&!pr.R)up()}
for(const s of['L','R']){const el=$('p'+s),rel=()=>pu(s);
 el.addEventListener('pointerdown',()=>pd(s));el.addEventListener('pointerup',rel);el.addEventListener('pointercancel',rel)}
addEventListener('keydown',e=>{if(document.body.dataset.v!='timer'||e.code!='Space'||e.repeat||document.querySelector('.dlg.on')||/INPUT|SELECT|BUTTON/.test(e.target.tagName)||!$('xTab0').classList.contains('on')||$('xS').classList.contains('on'))return;e.preventDefault();down()});
addEventListener('keyup',e=>{if(e.code=='Space'&&document.body.dataset.v=='timer')up()});
$('xNew').onclick=()=>{if(st=='insp'){clearInterval(iI);st='idle';cls('');showLast()}gen()};
$('xBulb').onclick=()=>{D.set.insp^=1;apply('insp');P(D.set.insp?'on':'off')};
// own confirm dialog (lives inside the timer, so it turns with the two-hand layout; settings use the upright one)
function ask(el,title,txt,ok,one){return new Promise(res=>{el.querySelector('b').textContent=title;el.querySelector('p').textContent=txt;el.querySelector('.ok').textContent=ok;el.querySelector('[data-d="0"]').style.display=one?'none':'';el.classList.add('on');P('pop');
 el.onclick=e=>{const b=e.target.closest('[data-d]');if(!b&&e.target!==el)return;el.classList.remove('on');el.onclick=null;res(!!b&&b.dataset.d=='1')}})}
// results
function act(a){const t=ses().t,r=t[t.length-1];if(!shown||!r)return;
 if(a=='x'){ask($('dT'),'Remove this solve?','This time will be deleted and the timer goes back to 0.000.','Remove').then(y=>{if(y&&shown&&t[t.length-1]===r){P('del');t.pop();shown=false;save();render();opts()}});return}
 else if(a=='u'){if(!(r.u&&r.u.length))return;r.p=r.u.pop();if(!r.u.length)delete r.u;P('undo')}
 else if(a=='2'&&r.p==0||a=='3'&&r.p<3){(r.u=r.u||[]).push(r.p);r.p=a=='2'?2:3;P(a=='2'?'plus2':'dnf')}
 else return;save();render();opts()}
$('xAct').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)act(b.dataset.a)};
function pick(i){sel.has(i)?sel.delete(i):sel.add(i);list()}
const DF=new Intl.DateTimeFormat();
function list(){const a=ses().t;$('xTrash').disabled=!sel.size;$('xAll').disabled=!a.length;$('xAll').textContent=a.length&&sel.size==a.length?'Deselect all':'Select all';let h='';
 if(!a.length)h='<p class="m">No solves yet</p>';
 else{h='<p class="m hint">Tap a time for its scramble · hold to select</p>';const lo=Math.max(0,a.length-lim);
  for(let i=a.length-1;i>=lo;i--){const r=a[i],p=phTxt(r);h+=`<div class="rw${sel.has(i)?' sel':''}" data-i="${i}"><span>${i+1}</span><b>${lab(r)}</b><span>${DF.format(new Date(r.d))}</span>${p?`<div class="pl">${p}</div>`:''}${ex==i?`<div class="sc">${r.s?esc(r.s):'No scramble saved for this solve'}</div>`:''}</div>`}
  if(lo>0)h+=`<button class="pill more" id="xMore" type="button">Show older (${lo})</button>`}
 $('xList').innerHTML=h}
const lpx=()=>{clearTimeout(lp);setTimeout(()=>lpd=0,80)};
$('xList').addEventListener('pointerdown',e=>{const r=e.target.closest('.rw');if(!r)return;lpd=0;clearTimeout(lp);lp=setTimeout(()=>{lpd=1;P('pick');pick(+r.dataset.i)},450)});
['pointerup','pointercancel','pointerleave'].forEach(n=>$('xList').addEventListener(n,lpx));
$('xList').addEventListener('click',e=>{if(e.target.closest('#xMore')){lim+=150;list();return}const r=e.target.closest('.rw');if(!r)return;if(lpd)return;const i=+r.dataset.i;if(sel.size)pick(i);else{ex=ex==i?-1:i;list()}});
$('xList').oncontextmenu=e=>e.preventDefault();
$('xAll').onclick=()=>{const a=ses().t;if(!a.length)return;if(sel.size==a.length)sel.clear();else{sel.clear();a.forEach((_,i)=>sel.add(i))}ex=-1;list()};
$('xTrash').onclick=()=>{const n=sel.size;if(n)ask($('dT'),n>1?'Delete '+n+' solves?':'Delete this solve?','They will be removed from this session.','Delete').then(y=>{if(y){P('del');ses().t=ses().t.filter((_,i)=>!sel.has(i));sel.clear();ex=-1;shown=false;save();render();opts()}})};
function graph(){const a=ses().t.slice(-50),v=a.map(val),f=v.filter(isFinite),g=$('xGraph');
 if(f.length<2){g.innerHTML='<text x="160" y="46" text-anchor="middle" fill="currentColor" opacity=".55" font-size="11">Need at least 2 solves</text>';return}
 const mx=Math.max(...f),mn=Math.min(...f),n=v.length,x=i=>10+i*300/(n-1),y=t=>74-(t-mn)/(mx-mn||1)*60,
 L=(p,c,w,o)=>`<polyline points="${p.map(s=>s.join()).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" opacity="${o}"/>`,
 p=v.map((t,i)=>isFinite(t)&&[x(i).toFixed(1),y(t).toFixed(1)]).filter(Boolean),q=a.map((_,i)=>{if(i<4)return 0;const m=ao(a.slice(0,i+1),5);return isFinite(m)&&[x(i).toFixed(1),y(m).toFixed(1)]}).filter(Boolean);
 g.innerHTML=L(p,'currentColor',1.3,.45)+p.map(s=>`<circle cx="${s[0]}" cy="${s[1]}" r="1.8" fill="currentColor" opacity=".55"/>`).join('')+L(q,'var(--acc3)',2.2,1)+`<text x="10" y="10" fill="currentColor" opacity=".6" font-size="8">${fmt(mx)}</text><text x="10" y="82" fill="currentColor" opacity=".6" font-size="8">${fmt(mn)}</text><text x="310" y="10" text-anchor="end" fill="var(--acc3)" font-size="8">Ao5</text>`}
let tabN=0;function tab(n){V.dataset.td=n>tabN?'r':'l';tabN=n;sel.clear();ex=-1;document.querySelectorAll('.tab').forEach((e,i)=>e.classList.toggle('on',i==n));document.querySelectorAll('.xnav button').forEach((e,i)=>e.classList.toggle('on',i==n));if(n==1){lim=150;list()}}
document.querySelectorAll('.xnav button').forEach((b,i)=>b.onclick=()=>tab(i));
// session dropdown
const pop=$('xSP'),popOpen=o=>{pop.classList.toggle('on',o);$('xSel').setAttribute('aria-expanded',o);if(!o)$('xNI').classList.remove('on')};
function opts(){$('xSL').innerHTML=D.S.map((x,i)=>`<button class="si${i==D.c?' on':''}" data-i="${i}"><span>${esc(x.n)}<small>${x.p} · ${x.t.length} solves</small></span></button>`).join('')}
$('xSel').onclick=()=>popOpen(!pop.classList.contains('on'));
V.addEventListener('pointerdown',e=>{if(pop.classList.contains('on')&&!e.target.closest('#xSP,#xSel')){popOpen(0);e.stopPropagation()}},true);
pop.onclick=e=>{const si=e.target.closest('.si'),pc=e.target.closest('[data-p]');
 if(si&&si.id=='xAdd')$('xNI').classList.toggle('on');
 else if(si){D.c=+si.dataset.i;sel.clear();ex=-1;shown=false;save();popOpen(0);opts();gen();render()}
 else if(pc){np=pc.dataset.p;pop.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',b==pc))}
 else if(e.target.id=='xMk'){const n=$('xNn').value.trim().slice(0,24)||'Session '+(D.S.length+1);D.S.push({n,p:np,t:[]});D.c=D.S.length-1;sel.clear();ex=-1;shown=false;$('xNn').value='';save();popOpen(0);opts();gen();render()}};
function render(){$('xHintB').style.display=ses().p=='3x3'?'':'none';$('xPz').textContent=ses().p+' Cube';$('xSn').textContent=ses().n;stats();graph();if(st=='idle')showLast();if($('xTab1').classList.contains('on'))list()}
// settings
const SP=[['Timer'],['two','Timer Style','d',[[0,'Off'],[1,'1 phone']]],['hold','Hold time','d',[[0,'None'],[300,'0.3 s'],[550,'0.55 s'],[1000,'1 s']]],['mph','Multiphase','d',[[1,'Off'],[2,'2 phases'],[3,'3 phases'],[4,'4 phases'],[5,'5 phases']]],['live','While solving','d',[[0,'Show decimals'],[1,'Seconds only'],[2,"Don't show time"]]],
['Inspection'],['ilen','Inspection length','d',[[5,'5 s'],[10,'10 s'],[15,'15 s (WCA)'],[20,'20 s'],[30,'30 s']]],['alert','Inspection alert (8 s / 12 s)','d',[[0,'Off'],[1,'Beep'],[2,'Voice']]],
['Display'],['dec','Decimals','d',[[2,'2'],[3,'3']]],['ssz','Scramble size','d',[[1,'Small'],[2,'Medium'],[3,'Large']]],
['Appearance'],['dark','Dark mode','t'],['bg','Background image / video','b'],['bgdim','Background dim','d',[[0,'None'],[20,'20%'],[35,'35%'],[50,'50%'],[70,'70%']]],['bgblur','Background blur','d',[[0,'Off'],[4,'Light'],[10,'Medium'],[20,'Strong']]],
['Sound and feel'],['ui','Sound effects','t'],['vol','Volume','d',[[100,'Loud'],[70,'Medium'],[40,'Quiet']]],
['General'],['keep','Keep screen on','t']],txt=(o,v)=>(o.find(x=>x[0]==v)||o[0])[1];
function buildS(){$('xBody').innerHTML=SP.map(s=>s.length==1?`<div class="sg">${s[0]}</div>`:s[2]=='b'?`<div class="sr bgr"><span class="bgp" id="bgPv"></span><span class="bgt">${s[1]}<small id="bgSt">${bgHas()?(document.body.classList.contains('hasvid')?'Custom video':'Custom image'):'None'}</small></span><span class="bgb"><button class="pill tiny" id="bgPick">Choose</button><button class="pill tiny" id="bgClr"${bgHas()?'':' disabled'}>Remove</button></span></div>`:s[2]=='t'?`<div class="sr"><span>${s[1]}</span><button class="sw${D.set[s[0]]?' on':''}" data-k="${s[0]}" role="switch" aria-checked="${!!D.set[s[0]]}" aria-label="${s[1]}"><i></i></button></div>`:
 `<div class="sr dd" data-k="${s[0]}"><button class="ddb"><span>${s[1]}</span><b>${txt(s[3],D.set[s[0]])}</b><i class="chev"></i></button><div class="ddm"><div><div class="ddl">${s[3].map(([v,t])=>`<button class="ddi${D.set[s[0]]==v?' on':''}" data-v="${v}">${t}</button>`).join('')}</div></div></div></div>`).join('')+
 '<div class="sbtn"><button class="pill" id="xCp">Copy times</button><button class="pill" id="xRn">Rename session</button><button class="pill" id="xClr">Clear session</button><button class="pill" id="xDel">Delete session</button></div>'}
// dark/light: one GPU crossfade of the whole screen (instant where the WebView has no view transitions)
let themed=null;
function theme(){const d=!!D.set.dark,go=()=>{document.documentElement.classList.toggle('light',!d);const t=$('tc');if(t)t.content=d?'#05070D':'#EEF1F6';themeBtn();try{window.SaturnNative&&SaturnNative.theme&&SaturnNative.theme(d)}catch(_){}};
 const fade=themed!==null&&themed!==d&&document.startViewTransition&&!RM;themed=d;fade?document.startViewTransition(go):go()}
function lay(){bgApply();theme();try{SFX.cfg({ui:D.set.ui,vol:D.set.vol})}catch(e){}V.classList.toggle('two',!!D.set.two);document.body.dataset.two=D.set.two?'1':'0';$('xScr').dataset.z=D.set.ssz;$('xBulb').classList.toggle('on',!!D.set.insp);$('xBulb').setAttribute('aria-pressed',!!D.set.insp)}
function apply(k){save();lay();if(k=='vol')setTimeout(()=>P('pick'),0);if(k=='ui'&&D.set.ui)setTimeout(()=>P('on'),0);if(k=='keep')wake();if(k=='two'){orient();tab(0);buildS()}render()}
$('xSet').onclick=()=>{buildS();$('xS').classList.add('on')};
$('xS').onclick=e=>{if(e.target.id=='xS'||e.target.closest('#xX'))$('xS').classList.remove('on')};
$('xBody').onclick=e=>{const t=e.target,sw=t.closest('.sw'),b=t.closest('.ddb'),it=t.closest('.ddi');
 if(sw){const k=sw.dataset.k;D.set[k]=D.set[k]?0:1;sw.classList.toggle('on');sw.setAttribute('aria-checked',!!D.set[k]);apply(k)}
 else if(b){const d=b.parentNode,o=d.classList.contains('open');$('xBody').querySelectorAll('.dd.open').forEach(x=>x.classList.remove('open'));d.classList.toggle('open',!o)}
 else if(it){const d=it.closest('.dd'),k=d.dataset.k;D.set[k]=+it.dataset.v;d.querySelectorAll('.ddi').forEach(x=>x.classList.toggle('on',x==it));d.querySelector('.ddb b').textContent=it.textContent;d.classList.remove('open');apply(k)}
 else if(t.id=='bgPick')$('bgFile').click();
 else if(t.id=='bgClr'){bgSet(null);vidClear();$('bgSt').textContent='None';t.disabled=true}
 else if(t.id=='xCp'){const tx=ses().t.map((r,i)=>(i+1)+'. '+lab(r)+'  '+r.s).join('\n');if(window.SaturnNative&&SaturnNative.copy){SaturnNative.copy(tx);t.textContent='Copied ✓'}else if(navigator.clipboard)navigator.clipboard.writeText(tx).then(()=>t.textContent='Copied ✓')}
 else if(t.id=='xRn'){const n=(prompt('Session name',ses().n)||'').trim().slice(0,24);if(n){ses().n=n;save();opts();render()}}
 else if(t.id=='xClr')ask($('dS'),'Clear this session?','All times in it will be deleted.','Clear').then(y=>{if(y){P('del');ses().t=[];sel.clear();ex=-1;shown=false;save();render();opts()}})
 else if(t.id=='xDel'){if(D.S.length<2)ask($('dS'),'Can\u2019t delete','You need at least one session.','OK',1);else ask($('dS'),'Delete this session?','The session and all its times will be deleted.','Delete').then(y=>{if(y){D.S.splice(D.c,1);D.c=0;sel.clear();ex=-1;shown=false;save();opts();gen();render();$('xS').classList.remove('on')}})}};
// background image (kept on the device, shrunk first so it fits in storage)
const BGK='saturnbg',root=document.documentElement;
function bgHas(){return document.body.classList.contains('hasbg')}
function bgSet(u){try{if(u)localStorage.setItem(BGK,u);else localStorage.removeItem(BGK)}catch(e){return false}
 if(u)root.style.setProperty('--bgimg','url("'+u+'")');else root.style.removeProperty('--bgimg');document.body.classList.toggle('hasbg',!!u);return true}
function bgApply(){root.style.setProperty('--bgdim',D.set.bgdim/100);root.style.setProperty('--bgblur',D.set.bgblur+'px')}
function shrink(f,max,q){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*k));c.height=Math.max(1,Math.round(i.height*k));c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};i.onerror=()=>{URL.revokeObjectURL(u);no()};i.src=u})}
$('bgFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const st=()=>$('bgSt'),say=t=>{if(st())st().textContent=t};say('Loading…');
 if(f.type.startsWith('video/')||/\.(mp4|webm|mov|m4v|mkv)$/i.test(f.name)){
  if(f.size>200*1048576){say('Video too large (max 200 MB)');return}
  try{const th=await vidThumb(f);await IDB.set('bg',f);if(!bgSet(th)){await IDB.set('bg',null);say('Could not save');return}vidShow(f);P('save');say('Custom video');const c=$('bgClr');if(c)c.disabled=false}catch(_){say('Could not read that video')}
  return}
 try{vidClear();let done=false;for(const [m,q] of [[1600,.82],[1200,.74],[900,.66]]){if(bgSet(await shrink(f,m,q))){done=true;break}}
  if(done){P('save');say('Custom image');const c=$('bgClr');if(c)c.disabled=false}else say('Image too large to save')}catch(_){say('Could not read that image')}};
try{const u=localStorage.getItem(BGK);if(u){root.style.setProperty('--bgimg','url("'+u+'")');document.body.classList.add('hasbg')}}catch(e){}
// background video: the file lives in IndexedDB (too big for localStorage); a still frame is kept as the image fallback
const IDB={db(){return new Promise((ok,no)=>{const r=indexedDB.open('saturn',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})},
 async get(k){const d=await this.db();return new Promise((ok,no)=>{const q=d.transaction('f').objectStore('f').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})},
 async set(k,v){const d=await this.db();return new Promise((ok,no)=>{const t=d.transaction('f','readwrite'),o=t.objectStore('f');v==null?o.delete(k):o.put(v,k);t.oncomplete=()=>ok(true);t.onerror=()=>no(t.error)})}};
let vUrl=null;
function vidSync(){if(!document.body.classList.contains('hasvid'))return;if(LT)vidStop();else IDB.get('bg').then(b=>b&&vidShow(b)).catch(()=>{})}
function vidStop(){const v=$('bgv');v.pause();v.removeAttribute('src');v.load();if(vUrl){URL.revokeObjectURL(vUrl);vUrl=null}}
function vidShow(b){const v=$('bgv');if(LT){document.body.classList.add('hasvid','hasbg');vidStop();return}if(vUrl)URL.revokeObjectURL(vUrl);vUrl=URL.createObjectURL(b);v.src=vUrl;document.body.classList.add('hasvid','hasbg');v.play().catch(()=>{})}
function vidClear(){const v=$('bgv');document.body.classList.remove('hasvid');v.pause();v.removeAttribute('src');v.load();if(vUrl){URL.revokeObjectURL(vUrl);vUrl=null}IDB.set('bg',null).catch(()=>{})}
function vidThumb(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
 const bad=()=>{URL.revokeObjectURL(u);no()};v.onerror=bad;
 v.onloadeddata=()=>{v.currentTime=Math.min(.1,(v.duration||1)/2)};
 v.onseeked=()=>{try{const k=Math.min(1,720/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(v.videoWidth*k));c.height=Math.max(1,Math.round(v.videoHeight*k));c.getContext('2d').drawImage(v,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',.7);URL.revokeObjectURL(u);ok(d)}catch(e){bad()}};
 v.src=u});}
IDB.get('bg').then(b=>{if(b&&document.body.classList.contains('hasbg'))vidShow(b)}).catch(()=>{});
document.addEventListener('visibilitychange',()=>{const v=$('bgv');if(document.hidden&&sv)flush();if(!document.body.classList.contains('hasvid')||LT)return;if(document.hidden)v.pause();else v.play().catch(()=>{})});
function themeBtn(){const b=$('hmTheme');if(b){b.classList.toggle('on',!!D.set.dark);b.setAttribute('aria-pressed',!!D.set.dark)}}
$('hmTheme')&&($('hmTheme').onclick=()=>{D.set.dark^=1;save();lay();P(D.set.dark?'themeDark':'themeLight')});
function hmSnd(){const b=$('hmSnd');if(!b)return;b.classList.toggle('on',!!D.set.ui);b.setAttribute('aria-pressed',!!D.set.ui)}


// tap the cube layout to enlarge it in the middle; tap anywhere to send it back
(()=>{const n=$('xNet'),z=$('netZ'),zs=$('netZS');let op=0,an=null;
 const geo=()=>{const a=n.getBoundingClientRect(),b=zs.getBoundingClientRect();return{dx:a.left+a.width/2-(b.left+b.width/2),dy:a.top+a.height/2-(b.top+b.height/2),s:a.width/b.width}};
 const fly=(r,rev)=>{const f=[{transform:`translate(${r.dx}px,${r.dy}px) scale(${r.s})`},{transform:'none'}];if(rev)f.reverse();if(an)an.cancel();an=zs.animate(f,{duration:rev?240:320,easing:'cubic-bezier(.2,.9,.25,1)',fill:'both'});return an.finished.catch(()=>{})};
 function open(){if(op||st!='idle')return;op=1;const g=$('xNetS');zs.setAttribute('viewBox',g.getAttribute('viewBox'));zs.innerHTML=g.innerHTML;
  z.classList.add('on');n.style.visibility='hidden';fly(geo(),0);P('flip')}
 function close(){if(!op)return;op=0;z.classList.remove('shown');z.classList.add('out');fly(geo(),1).then(()=>{if(op)return;z.classList.remove('on','out');n.style.visibility='';if(an)an.cancel()})}
 n.onclick=open;z.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();close()});
 addEventListener('popstate',()=>{if(op){op=0;z.classList.remove('on','out');n.style.visibility='';if(an)an.cancel()}});
 addEventListener('keydown',e=>{if(op&&(e.key=='Escape'||e.code=='Space')){e.preventDefault();e.stopPropagation();close()}},true)})();
addEventListener('pagehide',flush);
// automatic performance + battery saving (no setting): slow phones, data saver, battery saver or a low battery switch the light mode on by themselves
const RT=document.documentElement;let bat=null;
function autoPerf(){const n=navigator,c=n.connection,low=bat&&!bat.charging&&bat.level<=.2,
  on=(window.SaturnNative&&SaturnNative.lite())||(!/iPhone|iPad/.test(n.userAgent)&&(n.hardwareConcurrency||8)<=4)||(n.deviceMemory||8)<=3||(c&&c.saveData)||low||matchMedia('(prefers-reduced-data: reduce)').matches?1:0;
 if(on===LT&&RT.classList.contains('lite')==!!on)return;LT=on;RT.classList.toggle('lite',!!on);vidSync()}
try{navigator.getBattery&&navigator.getBattery().then(b=>{bat=b;['levelchange','chargingchange'].forEach(n=>b.addEventListener(n,autoPerf));autoPerf()}).catch(()=>{})}catch(e){}
// nothing animates while the app is in the background, and the home glow stops after a few idle seconds
const calmT=()=>{clearTimeout(window._cl);HM.classList.remove('calm');if(document.body.dataset.v=='home')window._cl=setTimeout(()=>HM.classList.add('calm'),8000)};
document.addEventListener('visibilitychange',()=>{RT.classList.toggle('bgd',document.hidden);if(!document.hidden)calmT()});
new MutationObserver(calmT).observe($('vhome'),{attributes:true,attributeFilter:['class']});
HM.addEventListener('pointerdown',calmT,{passive:true});
autoPerf();calmT();
window.Saturn={ask,flush,apply(S,c){if(st!='idle')return false;D.S=S;D.c=Math.min(c,S.length-1);sel.clear();ex=-1;shown=false;flush();render();opts();homeStats();return true}};
setTimeout(()=>(window.requestIdleCallback||setTimeout)(warm),7500);
setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>{try{SaturnC.init()}catch(e){}}),4200);
lay();opts();gen();render();
})();


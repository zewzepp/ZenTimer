/* Saturn Timer startup screen: logo tiles fly together, the dial sweeps, the title rises in. */
(()=>{
const el=document.getElementById('intro');if(!el)return;
const $=i=>document.getElementById(i),tick=$('inTick');
let sound=true;try{const s=JSON.parse(localStorage.getItem('saturn'));if(s&&s.set&&+s.set.ui===0)sound=false}catch(e){}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let ac=null,finished=false,introOn=false,tmr=[];
const later=(f,ms)=>tmr.push(setTimeout(f,ms));let exited=false;


// ---- sound: uses the shared engine in sfx.js (louder, new sounds) ----
function chain(){ac=SFX.ac();if(!ac)throw 0}
const fullSfx=t=>SFX.run('intro',t),leaveSfx=t=>SFX.run('exit',t);

// ---- stopwatch ticker ----
let tk=0;
function startTicker(){const t0=performance.now();tk=setInterval(()=>{tick.textContent=((performance.now()-t0)/1000).toFixed(3)},37)}

function leave(){if(finished)return;finished=true;clearInterval(tk);tmr.forEach(clearTimeout);
 if(introOn)SFX.fadeIntro(260);else if(!exited&&ac&&ac.state=='running'&&sound){exited=true;leaveSfx(ac.currentTime+.02)}
 el.classList.remove('wait');document.documentElement.classList.remove('boot','sat-in');el.classList.add('out');setTimeout(()=>el.remove(),700)}
function ready(){clearInterval(tk);tick.textContent='Ready';tick.classList.add('rdy')}

// The intro is deliberately non-interactive: taps cannot dismiss or interrupt it.

(async()=>{
 let live=false;
 if(sound&&!calm){try{chain();if(ac.state!='running')await Promise.race([ac.resume().catch(()=>0),new Promise(r=>setTimeout(r,140))]);live=ac.state=='running'}catch(e){ac=null}}
 if(live)await Promise.race([SFX.ready('intro'),new Promise(r=>setTimeout(r,350))]);
 el.classList.add('go');document.documentElement.classList.add('sat-in');
 if(calm){ready();later(leave,1500);return}
 startTicker();
 if(live){introOn=true;fullSfx(ac.currentTime+.03)}
 later(ready,1900);
 later(()=>{if(finished)return;ready()},2100);
 later(leave,4800);
})();
// never leave the app stuck behind the splash
setTimeout(()=>{if(!finished)leave()},6500);
})();

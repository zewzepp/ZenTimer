/* Saturn Timer startup screen: sunrise on the planet, the rings sweep in,
   a light crosses the title while cube moves resolve into its letters. */
(()=>{
const el=document.getElementById('intro');if(!el)return;
let sound=true;try{const s=JSON.parse(localStorage.getItem('saturn'));if(s&&s.set&&+s.set.ui===0)sound=false}catch(e){}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let ac=null,finished=false,introOn=false,tmr=[];
const later=(f,ms)=>tmr.push(setTimeout(f,ms));let exited=false;


// ---- sound: uses the shared engine in sfx.js (louder, new sounds) ----
function chain(){ac=SFX.ac();if(!ac)throw 0}
const fullSfx=t=>SFX.run('intro',t),leaveSfx=t=>SFX.run('exit',t);

function leave(){if(finished)return;finished=true;tmr.forEach(clearTimeout);
 if(introOn)SFX.fadeIntro(260);else if(!exited&&ac&&ac.state=='running'&&sound){exited=true;leaveSfx(ac.currentTime+.02)}
 const root=document.documentElement.classList;
 document.querySelectorAll('#vhome .hm-top,#vhome .big').forEach((o,i)=>o.style.setProperty('--in',i));
 root.add('enter');root.remove('boot','sat-in');el.classList.add('out');
 setTimeout(()=>el.remove(),700);setTimeout(()=>root.remove('enter'),1400)}

// The intro is deliberately non-interactive: taps cannot dismiss or interrupt it.

(async()=>{
 let live=false;
 if(sound&&!calm){try{chain();if(ac.state!='running')await Promise.race([ac.resume().catch(()=>0),new Promise(r=>setTimeout(r,140))]);live=ac.state=='running'}catch(e){ac=null}}
 if(live)await Promise.race([SFX.ready('intro'),new Promise(r=>setTimeout(r,350))]);
 const sky=window.SaturnSky;
 if(sky)await Promise.race([sky.ready,new Promise(r=>setTimeout(r,900))]);
 el.classList.add('go');document.documentElement.classList.add('sat-in');
 if(calm){later(leave,1500);return}
 if(sky)sky.intro();
 if(live){introOn=true;fullSfx(ac.currentTime+.03)}
 later(leave,3800);
})();
// never leave the app stuck behind the splash
setTimeout(()=>{if(!finished)leave()},6500);
})();


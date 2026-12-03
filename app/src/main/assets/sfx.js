/* ZenTimer sound, all synthesised (no sample files).
   Palette: glass and orbit. Every sound is a stack of thin layers a few ms apart:
     tick  (4 ms noise burst, 3-7 kHz)        the click
     glass (three inharmonic sine partials)    the body, pitched like a struck bell
     sub   (sine with a pitch drop, 50-120 Hz) weight on big events
     air   (band-passed noise sweep)           motion, up = leaving / down = arriving
     tail  (procedural 0.8 s room, 20% wet)    keeps edges soft
   Per hit: pitch within about 2 semitones (never the same variant twice in a row), gain +-1 dB, filters +-10%, pan +-0.2.
   Every sound is trimmed to a peak between -6 and -3 dBFS before the master limiter.
   window.SFX.play(name,force) ; SFX.cfg({ui,vol}) ; SFX.run(name,time) ; SFX.ac() */
(()=>{
let ac=null,out=null,dest=null,send=null,introG=null,ir=null,cfg={ui:1,vol:100},last={},act=0,nb=null,vl={};
const AC=window.AudioContext||window.webkitAudioContext;
function ctx(){
  if(!AC)return null;
  if(!ac){
    try{
      try{ac=new AC({latencyHint:'interactive'})}catch(_){ac=new AC()}
      out=ac.createGain();
      const lim=ac.createDynamicsCompressor();               /* safety limiter, not a squasher */
      lim.threshold.value=-2;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;
      out.connect(lim);lim.connect(ac.destination);dest=out;
      /* tail: 0.8 s stereo noise room, softened by a one-pole low-pass */
      const n=Math.floor(ac.sampleRate*.8);ir=ac.createBuffer(2,n,ac.sampleRate);
      for(let c=0;c<2;c++){const d=ir.getChannelData(c);let y=0;for(let i=0;i<n;i++){y+=((Math.random()*2-1)*Math.pow(1-i/n,3.2)-y)*.35;d[i]=y}}
      send=mkSend(out);lvl();
    }catch(e){ac=null;return null}
  }
  if(ac.state=='suspended')ac.resume().catch(()=>{});
  return ac;
}
function mkSend(to){const s=ac.createGain(),cv=ac.createConvolver(),w=ac.createGain();s.gain.value=.2;cv.buffer=ir;s.connect(cv);cv.connect(w);w.connect(to);return s}
function lvl(){if(out)out.gain.value=Math.pow(Math.max(0,Math.min(100,cfg.vol))/100,1.3)}
const done=n=>{act++;n.onended=()=>{act--}};
const rn=(a,b)=>a+Math.random()*(b-a);
const st=n=>392*Math.pow(2,n/12);                           /* semitones above G4 */
const VAR=[-1.8,-.6,.6,1.8];                                /* four pitch variants per sound */
const TRIM={"hold":1.241,"ready":1.116,"start":1.561,"stop":0.653,"pb":1.174,"split":2.403,"cancel":2.333,"al1":1.111,"al2":1.156,"pick":2.238,"pop":2.47,"on":1.55,"themeDark":1.394,"themeLight":2.01,"del":1.001,"undo":1.855,"save":1.735,"flip":2.192,"cat":1.027,"correct":1.466,"wrong":1.206,"intro":0.589,"exit":2.065};                                              /* per-recipe peak trim, measured offline (tools/sfx-check.py) */

/* ---- one "hit" = one randomised instance of a sound ---- */
function hit(name){
  let k;do{k=Math.random()*4|0}while(k===vl[name]);vl[name]=k;
  const g=ac.createGain(),pn=ac.createStereoPanner?ac.createStereoPanner():null;
  if(pn){pn.pan.value=rn(-.2,.2);g.connect(pn);pn.connect(dest);pn.connect(send)}else{g.connect(dest);g.connect(send)}
  return{b:g,p:Math.pow(2,(VAR[k]+rn(-.3,.3))/12),g:Math.pow(10,rn(-1,1)/20)*(TRIM[name]||1),c:rn(.9,1.1)};
}
/* ---- layers ---- */
function env(g,t,v,a,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d)}
function osc(h,t,f,f2,d,v,a,type){
  const o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);
  env(g,t,v*h.g,a,d);o.connect(g);g.connect(h.b);o.start(t);o.stop(t+d+.03);done(o);
}
function glass(h,t,f,d,v){f*=h.p;[[1,1,1],[2.76,.34,.6],[5.4,.12,.3]].forEach(([r,m,l])=>{if(f*r<14000)osc(h,t,f*r,0,d*l,v*m,.002)})}
function noise(h,t,d,f0,f1,v,q,type){
  if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=type||'bandpass';f.Q.value=q||.8;
  f.frequency.setValueAtTime(f0*h.c,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1*h.c,t+d);
  env(g,t,v*h.g,Math.min(.03,d/3),d);s.connect(f);f.connect(g);g.connect(h.b);s.start(t,Math.random()*.5);s.stop(t+d+.03);done(s);
}
const tick=(h,t,v,f)=>noise(h,t,.004,(f||5200)*h.p,0,v,.7,'highpass');
const sub=(h,t,f,d,v)=>osc(h,t,f*h.p,f*h.p*.55,d,v,.005);
const air=(h,t,d,f0,f1,v)=>noise(h,t,d,f0,f1,v,.9,'bandpass');
const glide=(h,t,f0,f1,d,v)=>osc(h,t,f0*h.p,f1*h.p,d,v,.004);
const jt=()=>rn(0,.012);                                     /* start offset for secondary layers */

/* ---- recipes: (start time) ---- */
const FX={
  /* timer */
  hold:t=>{const h=hit('hold');tick(h,t,.2,3600);glass(h,t+jt(),st(-12),.16,.5);sub(h,t+.006,90,.14,.3)},
  ready:t=>{const h=hit('ready');tick(h,t,.25);glass(h,t+jt(),st(0),.3,.45);glass(h,t+.07,st(7),.4,.45);air(h,t,.14,1800,5200,.08)},
  start:t=>{const h=hit('start');tick(h,t,.45,6200);glass(h,t+jt(),st(12),.14,.32);air(h,t,.09,1400,5800,.12);sub(h,t+.004,140,.09,.2)},
  stop:t=>{const h=hit('stop');tick(h,t,.5,4200);sub(h,t+.004,112,.34,.85);glass(h,t+jt(),st(-5),.38,.5);glass(h,t+.02+jt(),st(2),.26,.22);air(h,t,.2,3400,700,.1)},
  pb:t=>{const h=hit('pb');tick(h,t,.4);sub(h,t+.004,100,.4,.6);[0,4,7,11,14,19].forEach((s,i)=>{glass(h,t+.1+i*.085+jt(),st(s+7),.7,.32);if(i>2)tick(h,t+.1+i*.085,.08,7000)});air(h,t+.08,.5,900,7000,.07)},
  split:t=>{const h=hit('split');tick(h,t,.3,6000);glass(h,t+jt(),st(14),.12,.26)},
  cancel:t=>{const h=hit('cancel');tick(h,t,.15,2600);glide(h,t+jt(),st(0),st(-6),.2,.35);air(h,t,.12,2400,500,.07)},
  /* inspection alerts (8 s, 12 s) */
  al1:t=>{const h=hit('al1');tick(h,t,.2);glass(h,t+jt(),st(2),.34,.55)},
  al2:t=>{const h=hit('al2');tick(h,t,.2);glass(h,t+jt(),st(9),.22,.5);tick(h,t+.16,.2);glass(h,t+.16+jt(),st(9),.34,.5)},
  /* general UI */
  pick:t=>{const h=hit('pick');tick(h,t,.25,4800);glass(h,t+jt(),st(3),.09,.3)},
  pop:t=>{const h=hit('pop');tick(h,t,.2,5400);glide(h,t+jt(),st(5),st(12),.07,.3);glass(h,t+.01,st(12),.08,.14)},
  on:t=>{const h=hit('on');tick(h,t,.2);glass(h,t+jt(),st(0),.14,.4);glass(h,t+.06+jt(),st(7),.2,.4)},
  themeDark:t=>{const h=hit('themeDark');air(h,t,.3,5200,700,.16);glass(h,t+.04,st(-7),.34,.34);sub(h,t+.04,80,.22,.25)},
  themeLight:t=>{const h=hit('themeLight');air(h,t,.3,700,5600,.16);glass(h,t+.05,st(12),.34,.3);tick(h,t+.05,.12,6400)},
  del:t=>{const h=hit('del');air(h,t,.22,4200,500,.2);tick(h,t+.02,.3,3400);sub(h,t+.02,95,.22,.6);glass(h,t+.03,st(-9),.2,.3)},
  undo:t=>{const h=hit('undo');tick(h,t,.18);glass(h,t+jt(),st(7),.1,.34);glass(h,t+.06+jt(),st(0),.16,.34)},
  save:t=>{const h=hit('save');tick(h,t,.2);[0,4,9].forEach((s,i)=>glass(h,t+i*.065+jt(),st(s+3),.3,.3))},
  flip:t=>{const h=hit('flip');tick(h,t,.28,4400);glass(h,t+jt(),st(-2),.1,.32);air(h,t,.06,3400,1400,.05)},
  cat:t=>{const h=hit('cat');tick(h,t,.3,3800);glass(h,t+jt(),st(-5),.28,.42);sub(h,t+.004,100,.18,.4);air(h,t,.22,600,3600,.1)},
  correct:t=>{const h=hit('correct');tick(h,t,.2);glass(h,t+jt(),st(2),.16,.38);glass(h,t+.07+jt(),st(9),.3,.4)},
  wrong:t=>{const h=hit('wrong');tick(h,t,.15,2400);glass(h,t+jt(),st(-8),.3,.34);glass(h,t+.01+jt(),st(-7),.3,.26);sub(h,t,70,.22,.3)},
  /* startup: a calm tone accompanies the ZenTimer mark */
  intro:t=>{
    introG=ac.createGain();introG.gain.value=1;introG.connect(out);const keepD=dest,keepS=send;dest=introG;send=mkSend(introG);
    const h=hit('intro');
    sub(h,t,58,1.5,.5);osc(h,t,50,92,1.7,.2,.5);                                       /* low swell: the planet rising */
    air(h,t+.1,1.3,500,5200,.1);                                                        /* the ring plane catching light */
    [0,7,12,16,19,24].forEach((s,i)=>glass(h,t+.5+i*.26+jt(),st(s+12),.9,.1+i*.015));   /* ring shimmer, quiet and arriving */
    tick(h,t+2.85,.4,3800);glass(h,t+2.85,st(-5),1.1,.5);glass(h,t+2.85,st(2),1.1,.36);glass(h,t+2.85,st(7),1.2,.3);sub(h,t+2.85,100,.5,.5);   /* the name lands */
    dest=keepD;send=keepS;
  },
  exit:t=>{const h=hit('exit');air(h,t,.22,4400,700,.14);glass(h,t+.02,st(-5),.22,.3);tick(h,t,.2,3600)}
};

const GAP={pb:600,stop:120,exit:300,intro:1000};
const KEY={exit:1,pb:1,stop:1};
function play(n,force,gm){
  const f=FX[n];if(!f)return;
  const now=performance.now();if(now-(last[n]||0)<(GAP[n]||40))return;last[n]=now;
  if(!force&&!cfg.ui)return;
  const a=ctx();if(!a||a.state!='running')return;
  if(act>60&&!KEY[n])return;
  try{f(a.currentTime+.005,gm)}catch(e){}
}
/* tapping a mode tile on the home screen is the only click that makes a sound by itself */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.closest('.big'))setTimeout(()=>play('cat'),0);
},true);
const unlock=()=>ctx();
['pointerdown','touchend','keydown'].forEach(n=>addEventListener(n,unlock,{passive:true,capture:true}));
window.SFX={
  play,
  cfg(o){if(o){if(o.ui!=null)cfg.ui=+o.ui?1:0;if(o.vol!=null)cfg.vol=+o.vol;lvl()}return cfg},
  unlock,
  ready:()=>Promise.resolve(null),
  fadeIntro(ms){if(!introG||!ac)return;const t=ac.currentTime,g=introG.gain;introG=null;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+ms/1000)},
  ac:ctx,
  run(n,t){const a=ctx();if(a&&FX[n])try{FX[n](t==null?a.currentTime+.005:t)}catch(e){}},
  names:Object.keys(FX),
  trim:TRIM
};
})();

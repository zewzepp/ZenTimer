/* Saturn last-layer cases for the Algorithms screen: the 57 OLLs and a small top-down picture of an OLL or PLL case. */
(function(root){
'use strict';
var C=root.PLLC;
if(!C)return;

// ---- OLL 1-57 (one common algorithm each; edit here if you prefer another) ----
var OLL=[
"R U2 R2 F R F' U2 R' F R F'","r U r' U2 r U2 R' U2 R U' r'","r' R2 U R' U r U2 r' U M'","M U' r U2 r' U' R U' R' M'",
"r' U2 R U R' U r","r U2 R' U' R U' r'","r U R' U R U2 r'","r' U' R U' R' U2 r",
"R U R' U' R' F R2 U R' U' F'","R U R' U R' F R F' R U2 R'","r U R' U R' F R F' R U2 r'","M' R' U' R U' R' U2 R U' M",
"F U R U2 R' U' R U R' F'","R' F R U R' F' R F U' F'","r' U' r R' U' R U r' U r","r U r' R U R' U' r U' r'",
"R U R' U R' F R F' U2 R' F R F'","r U R' U R U2 r2 U' R U' R' U2 r","r' R U R U R' U' M' R' F R F'","r U R' U' M2 U R U' R' U' M'",
"R U2 R' U' R U R' U' R U' R'","R U2 R2 U' R2 U' R2 U2 R","R2 D R' U2 R D' R' U2 R'","r U R' U' r' F R F'",
"F' r U R' U' r' F R","R U2 R' U' R U' R'","R U R' U R U2 R'","r U R' U' r' R U R U' R'",
"R U R' U' R U' R' F' U' F R U R'","F R' F R2 U' R' U' R U R' F2","R' U' F U R U' R' F' R","L U F' U' L' U L F L'",
"R U R' U' R' F R F'","R U R2 U' R' F R U R U' F'","R U2 R2 F R F' R U2 R'","R' U' R U' R' U R U R B' R' B",
"F R' F' R U R U' R'","R U R' U R U' R' U' R' F R F'","R U R' F' U' F U R U2 R'","R' F R U R' U' F' U R",
"R U R' U R U2 R' F R U R' U' F'","R' U' R U' R' U2 R F R U R' U' F'","R' U' F' U F R","F U R U' R' F'",
"F R U R' U' F'","R' U' R' F R F' U R","F' L' U' L U L' U' L U F","F R U R' U' R U R' U' F'",
"r U' r2 U r2 U r2 U' r","r' U r2 U' r2 U' r2 U r'","F U R U' R' U R U' R' F'","R U R' U R U' B U' B' R'",
"r' U' R U' R' U R U' R' U2 r","r U R' U R U' R' U R U2 r'","R U2 R2 U' R U' R' U2 F R F'","r U r' U R U' R' U R U' R' r U' r'",
"R U R' U' M' U R U' r'"];

function list(sub){return sub=='oll'?OLL.map(function(a,i){return{k:'OLL '+(i+1),alg:a}}):C.CASES.map(function(c){return{k:c.name,alg:c.alg}})}

// ---- tiny top-down picture of a case ----
function mini(sub,i){var c=list(sub)[i],s=C.solved(),sc=C.scheme('white'),h='',oll=sub=='oll',r,q,x,y,w,hh,f,col;
 C.apply(s,C.inverse(c.alg));s=C.fixOrient(s);
 for(r=0;r<3;r++)for(var k=0;k<3;k++)h+='<rect x="'+(15+k*10)+'" y="'+(15+r*10)+'" width="10" height="10" fill="#555"/>';
 for(q=0;q<s.length;q++){var t=s[q];if(t.p[1]!=1)continue;f=t.f;
  col=oll?(f=='U'?sc.U:'#555'):sc[f];
  if(t.n[1]==1){if(oll&&f=='U')h+='<rect x="'+(15+(t.p[0]+1)*10)+'" y="'+(15+(t.p[2]+1)*10)+'" width="10" height="10" fill="'+sc.U+'"/>';else if(!oll)h+='<rect x="'+(15+(t.p[0]+1)*10)+'" y="'+(15+(t.p[2]+1)*10)+'" width="10" height="10" fill="'+sc.U+'"/>';continue}
  w=10;hh=5;
  if(t.n[2]==1){x=15+(t.p[0]+1)*10;y=46}else if(t.n[2]==-1){x=15+(t.p[0]+1)*10;y=9}
  else if(t.n[0]==1){x=46;y=15+(t.p[2]+1)*10;w=5;hh=10}else{x=9;y=15+(t.p[2]+1)*10;w=5;hh=10}
  h+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="1" fill="'+col+'"/>'}
 return'<svg viewBox="0 0 60 60" aria-hidden="true">'+h+'</svg>'}

root.LL={list:list,mini:mini};
})(window);

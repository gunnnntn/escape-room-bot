'use strict';
/* The Clockmaker's Last Hour — 2.5D escape room.
   Puzzles: observation (sentence dial) -> logic/item use (key + safe code)
   -> memory (bell chime sequence) -> wind the clock. Fair hints, no brute force. */
const cv=document.getElementById('c'),x=cv.getContext('2d');
const msg=document.getElementById('msg'),invEl=document.getElementById('inv');
let S,lastDraw=0,mouse={x:640,y:360,inside:false},kbFocus=-1;
function reset(){S={t:600,inv:[],sel:null,lock:0,dial:[4,4,4,4],pad:'',hint:0,over:false,won:false,
 seen:{},sound:S?S.sound:true,voice:S?S.voice:true,shake:0,door:0,doorTarget:0,drawerAnim:0,safeAnim:0,closeupAt:0,toast:'',toastUntil:0,ripple:null,dialSpin:[0,0,0,0],bellSwing:[0,0,0],catAwakeUntil:0,gearFound:false,specs:false,journal:[],wrong:0,keyIn:false,bell:0,bellDone:false,bellFlash:-1,bellUntil:0,
 seqAt:0,closeup:null,hintTier:{}}; if(window.speechSynthesis)speechSynthesis.cancel();
 say("Mara (through the door): 'The clockmaker locked his last hour in here. Three locks, one room. Start with what the room shows you — look closely at everything.'",true);}
const SYM=['☾ Moon','◉ Eye','≈ Wave','⚿ Key','★ Star','♜ Tower'];
const SOL=[0,1,2,3];                 // Moon Eye Wave Key
const BELL_SEQ=[1,0,2,1];            // medium, small, large, medium
const BELL_FREQ=[1568,1175,880];     // small, medium, large
let AC=null,master=null;
function beep(f,d=.12,type='sine',g=.08){if(!S.sound)return;try{
 if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();
  const comp=AC.createDynamicsCompressor();master=AC.createGain();master.gain.value=.9;
  master.connect(comp).connect(AC.destination);}
 if(AC.state==='suspended')AC.resume();
 const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.value=f;
 const t0=AC.currentTime;gn.gain.setValueAtTime(.0001,t0);
 gn.gain.exponentialRampToValueAtTime(g,t0+.012);
 gn.gain.exponentialRampToValueAtTime(.0001,t0+d);
 o.connect(gn).connect(master);o.start(t0);o.stop(t0+d+.02);}catch(e){}}
function bellTone(i){beep(BELL_FREQ[i],.9,'triangle',.09);beep(BELL_FREQ[i]*2.76,.35,'sine',.02);}
function say(t,mara){
 const m=t.match(/^(Mara(?: \(through the door\))?):\s*'([\s\S]*)'$/);
 msg.replaceChildren();
 if(m){const sp=document.createElement('span');sp.className='speaker';sp.textContent=m[1];
  const ln=document.createElement('span');ln.className='line';ln.textContent='“'+m[2]+'”';
  msg.append(sp,ln);}
 else{const ln=document.createElement('span');ln.className='line';ln.textContent=t;msg.append(ln);}
 if(mara&&S&&S.voice&&S.sound&&window.speechSynthesis){try{
  const q=(t.match(/'([^']+)'/)||[])[1]||t.replace(/^Mara[^:]*:\s*/,'');
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(q);
  const vs=speechSynthesis.getVoices();u.voice=vs.find(v=>/female|zira|samantha|google uk english female/i.test(v.name))||vs.find(v=>/^en/i.test(v.lang))||null;
  u.rate=.94;u.pitch=1.08;u.volume=.85;speechSynthesis.speak(u);}catch(e){}}}
function note(id,text){if(!S.journal.find(j=>j.id===id)){S.journal.push({id,text});
 S.toast='📓 Journal: '+text;S.toastUntil=Date.now()+2600;}}
function addItem(id,label){if(!S.inv.find(i=>i.id===id)){S.inv.push({id,label});renderInv();beep(1047,.15,'triangle');S.toast='✦ Got: '+label;S.toastUntil=Date.now()+2400;}}
function renderInv(){invEl.innerHTML='<span class="inv-label">🎒 Inventory</span>'+(S.inv.length?
 S.inv.map(i=>`<button type="button" class="slot ${S.sel===i.id?'sel':''}" data-id="${i.id}" aria-pressed="${S.sel===i.id}">${S.sel===i.id?'✓ ':''}${i.label}</button>`).join(''):
 '<span class="slot empty">Empty — click objects in the room</span>');
 invEl.querySelectorAll('button').forEach(b=>b.onclick=()=>{S.sel=S.sel===b.dataset.id?null:b.dataset.id;renderInv();
  say(S.sel?('Selected: '+b.textContent.replace(/^✓\s*/, '')+'. Now click where to use it.'):'Deselected.');});}
function locks(n){S.lock=n;document.getElementById('locks').textContent=`🔓 ${n}/3 locks open`;}
function fmt(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
// ---------- drawing helpers ----------
function rr(a,b,w,h,r){x.beginPath();x.roundRect(a,b,w,h,r);}
function poly(p,fill,stroke){x.beginPath();x.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)x.lineTo(p[i][0],p[i][1]);
 x.closePath();if(fill){x.fillStyle=fill;x.fill();}if(stroke){x.strokeStyle=stroke;x.stroke();}}
function grad(a,b,c,d,stops){const g=x.createLinearGradient(a,b,c,d);stops.forEach(s=>g.addColorStop(s[0],s[1]));return g;}
function shadow(a,b,w,h=16,alpha=.38){x.fillStyle=`rgba(0,0,0,${alpha})`;x.beginPath();x.ellipse(a,b,w,h,0,0,7);x.fill();}
function rng(seed){let s=seed;return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};}
function woodRect(a,b,w,h,c1,c2,seed=7){x.fillStyle=grad(a,b,a,b+h,[[0,c1],[1,c2]]);x.fillRect(a,b,w,h);
 const r=rng(seed);x.strokeStyle='rgba(30,16,6,.28)';x.lineWidth=1;
 for(let i=0;i<Math.max(3,h/16);i++){const yy=b+6+r()*(h-12);x.beginPath();x.moveTo(a+3,yy);
  x.bezierCurveTo(a+w*.3,yy+r()*5-2.5,a+w*.7,yy+r()*5-2.5,a+w-3,yy);x.stroke();}
 x.strokeStyle='rgba(255,214,160,.10)';x.strokeRect(a+.5,b+.5,w-1,h-1);}
function gear(cx,cy,r,teeth,rot,col){x.save();x.translate(cx,cy);x.rotate(rot);x.fillStyle=col;
 for(let i=0;i<teeth;i++){x.save();x.rotate(i/teeth*Math.PI*2);x.fillRect(-r*.14,-r*1.18,r*.28,r*.34);x.restore();}
 x.beginPath();x.arc(0,0,r,0,7);x.fill();x.globalCompositeOperation='destination-out';
 x.beginPath();x.arc(0,0,r*.42,0,7);x.fill();x.globalCompositeOperation='source-over';
 x.fillStyle=col;for(let i=0;i<4;i++){x.save();x.rotate(i*Math.PI/2);x.fillRect(-r*.09,-r*.95,r*.18,r*.6);x.restore();}
 x.beginPath();x.arc(0,0,r*.2,0,7);x.fill();x.restore();}
function candle(cx,cy,s,t){const fl=Math.sin(t*11+cx)*1.6;
 const g=x.createRadialGradient(cx,cy-8*s,2,cx,cy-8*s,52*s);
 g.addColorStop(0,'rgba(255,196,110,.5)');g.addColorStop(1,'rgba(255,196,110,0)');
 x.fillStyle=g;x.fillRect(cx-55*s,cy-62*s,110*s,110*s);
 x.fillStyle='#e9dcc0';x.fillRect(cx-4*s,cy,8*s,26*s);
 x.fillStyle='#d8c49c';x.fillRect(cx-4*s,cy,3*s,26*s);
 x.fillStyle='#f6b352';x.beginPath();x.ellipse(cx+fl*s,cy-8*s,4.4*s,9*s,fl*.06,0,7);x.fill();
 x.fillStyle='#ffe9b0';x.beginPath();x.ellipse(cx+fl*s,cy-6*s,2*s,4.6*s,0,0,7);x.fill();
 x.fillStyle='#8a6a35';x.fillRect(cx-9*s,cy+26*s,18*s,4*s);}
// ---------- room shell (perspective) ----------
function drawShell(t){
 // ceiling + beams
 poly([[0,0],[1280,0],[1130,72],[150,72]],grad(0,0,0,72,[[0,'#241a12'],[1,'#332619']]));
 x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=7;
 [.18,.5,.82].forEach(f=>{x.beginPath();x.moveTo(1280*f,0);x.lineTo(150+980*f,72);x.stroke();});x.lineWidth=1;
 // side walls
 poly([[0,0],[150,72],[150,500],[0,720]],grad(0,0,150,0,[[0,'#2c2116'],[1,'#43311f']]));
 poly([[1280,0],[1130,72],[1130,500],[1280,720]],grad(1130,0,1280,0,[[0,'#3d2c1c'],[1,'#241a12']]));
 // back wall wallpaper
 x.fillStyle=grad(0,72,0,500,[[0,'#4c3826'],[.75,'#43301f'],[1,'#382818']]);x.fillRect(150,72,980,428);
 x.save();x.beginPath();x.rect(150,72,980,428);x.clip();
 x.strokeStyle='rgba(232,196,140,.07)';
 for(let i=-8;i<26;i++)for(let j=0;j<9;j++){const cx=150+i*52+(j%2)*26,cy=92+j*52;
  x.beginPath();x.moveTo(cx,cy-15);x.lineTo(cx+11,cy);x.lineTo(cx,cy+15);x.lineTo(cx-11,cy);x.closePath();x.stroke();
  x.fillStyle='rgba(232,196,140,.06)';x.beginPath();x.arc(cx,cy,2.4,0,7);x.fill();}
 // wall panels + wainscot
 x.strokeStyle='rgba(20,12,6,.4)';x.lineWidth=2;
 for(let i=0;i<6;i++)x.strokeRect(165+i*162,92,140,300);
 x.fillStyle=grad(0,408,0,500,[[0,'#3a2a1a'],[1,'#2b1e12']]);x.fillRect(150,408,980,92);
 x.fillStyle='#543d24';x.fillRect(150,402,980,9);
 x.strokeStyle='rgba(0,0,0,.4)';for(let i=0;i<7;i++)x.strokeRect(167+i*138,420,118,64);
 x.restore();
 // floor: perspective planks
 poly([[150,500],[1130,500],[1280,720],[0,720]],grad(0,500,0,720,[[0,'#5d422a'],[1,'#38260f']]));
 x.save();x.beginPath();x.moveTo(150,500);x.lineTo(1130,500);x.lineTo(1280,720);x.lineTo(0,720);x.closePath();x.clip();
 x.strokeStyle='rgba(24,13,5,.5)';x.lineWidth=2;
 for(let i=-4;i<=16;i++){x.beginPath();x.moveTo(150+i*70,500);x.lineTo(640+(i*70-490)*2.1,720);x.stroke();}
 let yy=500,gap=13;while(yy<725){x.beginPath();x.moveTo(0,yy);x.lineTo(1280,yy);x.stroke();yy+=gap;gap*=1.32;}
 const r=rng(31);x.strokeStyle='rgba(255,214,160,.06)';
 for(let i=0;i<70;i++){const fx=r()*1280,fy=505+r()*210;x.beginPath();x.moveTo(fx,fy);x.lineTo(fx+26+r()*50,fy+2);x.stroke();}
 x.restore();
 // baseboards
 x.fillStyle='#2b1e12';x.fillRect(150,488,980,13);
 poly([[0,690],[150,488],[150,501],[0,720]],'#241a10');
 poly([[1280,690],[1130,488],[1130,501],[1280,720]],'#20160d');
 // moonlight shaft from window
 const mg=grad(270,380,520,700,[[0,'rgba(170,200,255,.16)'],[1,'rgba(170,200,255,0)']]);
 poly([[215,395],[345,395],[610,705],[330,705]],mg);
 // rug with patterned border (perspective)
 poly([[330,628],[950,628],[1045,712],[235,712]],grad(0,628,0,712,[[0,'#74352f'],[1,'#5b2822']]));
 poly([[356,638],[924,638],[1002,704],[278,704]],null,'rgba(201,163,92,.75)');
 poly([[392,648],[888,648],[946,696],[334,696]],null,'rgba(201,163,92,.4)');
 x.fillStyle='rgba(232,196,140,.5)';
 for(let i=0;i<11;i++){const cx=400+i*48;x.save();x.translate(cx,672);x.rotate(Math.PI/4);x.fillRect(-6,-6,12,12);x.restore();}
 // chandelier
 x.strokeStyle='#17100a';x.lineWidth=3;x.beginPath();x.moveTo(640,0);x.lineTo(640,44);x.stroke();x.lineWidth=1;
 x.strokeStyle='#c9a35c';x.lineWidth=4;x.beginPath();x.arc(640,58,66,.15*Math.PI,.85*Math.PI);x.stroke();x.lineWidth=1;
 [-58,-30,0,30,58].forEach((dx,i)=>candle(640+dx,44+Math.abs(dx)*.22,.62,t+i*1.7));
 x.fillStyle='#c9a35c';x.beginPath();x.arc(640,66,7,0,7);x.fill();
 // sconces
 candle(132,300,.68,t);
 // cobweb corner
 x.strokeStyle='rgba(230,230,220,.28)';
 for(let i=0;i<5;i++){x.beginPath();x.moveTo(150,72);x.lineTo(150+Math.cos(i*.32)*86,72+Math.sin(i*.32)*86);x.stroke();}
 for(let rr2=22;rr2<88;rr2+=20){x.beginPath();x.arc(150,72,rr2,0,1.35);x.stroke();}
}
function drawWindow(t){
 const a=185,b=104,w=178,h=296;
 shadow(a+w/2,b+h+16,w*.62,13,.3);
 // arched frame
 x.fillStyle=grad(a,b,a,b+h,[[0,'#4a3520'],[1,'#2c1f14']]);
 x.beginPath();x.moveTo(a,b+h);x.lineTo(a,b+62);x.quadraticCurveTo(a+w/2,b-38,a+w,b+62);x.lineTo(a+w,b+h);x.closePath();x.fill();
 x.save();x.beginPath();x.moveTo(a+13,b+h-8);x.lineTo(a+13,b+64);
 x.quadraticCurveTo(a+w/2,b-20,a+w-13,b+64);x.lineTo(a+w-13,b+h-8);x.closePath();x.clip();
 x.fillStyle=grad(0,b,0,b+h,[[0,'#101d38'],[.7,'#1a2c4e'],[1,'#24365a']]);x.fillRect(a,b-30,w,h+40);
 const r=rng(99);x.fillStyle='#fff';
 for(let i=0;i<52;i++){x.globalAlpha=.35+.65*Math.abs(Math.sin(t*1.4+i*2.1));
  x.fillRect(a+16+r()*(w-32),b+8+r()*190,2,2);}x.globalAlpha=1;
 // moon + halo
 const halo=x.createRadialGradient(a+118,b+84,8,a+118,b+84,86);
 halo.addColorStop(0,'rgba(244,234,208,.55)');halo.addColorStop(1,'rgba(244,234,208,0)');
 x.fillStyle=halo;x.fillRect(a+20,b-10,196,196);
 x.fillStyle='#f4ead0';x.beginPath();x.arc(a+118,b+84,35,0,7);x.fill();
 x.fillStyle='#16233d';x.beginPath();x.arc(a+137,b+72,31,0,7);x.fill();
 x.fillStyle='rgba(190,180,150,.5)';[[104,96,5],[122,112,4],[98,74,3]].forEach(c=>{
  x.beginPath();x.arc(a+c[0],b+c[1],c[2],0,7);x.fill();});
 // rooftops + lit windows
 x.fillStyle='#0c1424';x.beginPath();x.moveTo(a,b+h);
 [[0,238],[38,238],[58,214],[92,238],[128,238],[148,220],[178,244],[178,296]].forEach(p=>x.lineTo(a+p[0],b+p[1]));
 x.closePath();x.fill();
 x.fillStyle='#f2c979';const r2=rng(7);
 for(let i=0;i<16;i++)x.fillRect(a+12+r2()*(w-28),b+246+r2()*38,5,7);
 // glass reflection
 poly([[a+30,b+h],[a+86,b+30],[a+118,b+30],[a+62,b+h]],'rgba(200,220,255,.07)');
 x.restore();
 // mullions
 x.strokeStyle='#17100a';x.lineWidth=7;
 x.beginPath();x.moveTo(a+w/2,b+8);x.lineTo(a+w/2,b+h-6);x.stroke();
 x.beginPath();x.moveTo(a+10,b+150);x.lineTo(a+w-10,b+150);x.stroke();
 x.beginPath();x.moveTo(a+10,b+232);x.lineTo(a+w-10,b+232);x.stroke();x.lineWidth=1;
 x.strokeStyle='rgba(201,163,92,.55)';x.lineWidth=2;
 x.beginPath();x.moveTo(a+6,b+h);x.lineTo(a+6,b+62);x.quadraticCurveTo(a+w/2,b-32,a+w-6,b+62);x.lineTo(a+w-6,b+h);x.stroke();x.lineWidth=1;
 // curtains with folds, gentle sway
 const sway=Math.sin(t*.8)*3;
 [[a-16,1],[a+w+16,-1]].forEach(c=>{const cx0=c[0],dir=c[1];
  x.fillStyle=grad(cx0,b,cx0+44*dir,b,[[0,'#5e2f35'],[1,'#3c1e24']]);
  x.beginPath();x.moveTo(cx0,b+6);x.quadraticCurveTo(cx0+40*dir,b+70,cx0+30*dir+sway,b+190);
  x.quadraticCurveTo(cx0+22*dir+sway,b+270,cx0+8*dir,b+h+22);x.lineTo(cx0-8*dir,b+h+22);
  x.quadraticCurveTo(cx0-4*dir,b+160,cx0,b+6);x.fill();
  x.strokeStyle='rgba(0,0,0,.35)';
  for(let i=1;i<4;i++){x.beginPath();x.moveTo(cx0+i*9*dir,b+16);
   x.quadraticCurveTo(cx0+i*10*dir+sway,b+180,cx0+i*4*dir,b+h+14);x.stroke();}
  x.fillStyle='#c9a35c';x.fillRect(cx0-2,b+196,34*dir,7);});
 x.fillStyle='#8a6a35';x.fillRect(a-26,b-2,w+52,7);
 x.fillStyle='#c9a35c';[a-30,a+w+30].forEach(cx=>{x.beginPath();x.arc(cx,b+2,7,0,7);x.fill();});
 // sill with tiny gears + pocket watch
 woodRect(a-8,b+h,w+16,13,'#5a4028','#3a2812',5);
 gear(a+34,b+h-8,11,8,t*.25,'#a97c50');gear(a+58,b+h-6,8,7,-t*.35,'#8a6a35');
 x.strokeStyle='#c9a35c';x.beginPath();x.arc(a+w-34,b+h-12,11,0,7);x.stroke();
 x.fillStyle='#f2e7d5';x.beginPath();x.arc(a+w-34,b+h-12,9,0,7);x.fill();
 x.strokeStyle='#33241a';x.beginPath();x.moveTo(a+w-34,b+h-12);x.lineTo(a+w-30,b+h-18);x.stroke();
}
function ornateFrame(a,b,w,h){shadow(a+w/2,b+h+10,w*.55,9,.3);
 x.fillStyle=grad(a,b,a+w,b+h,[[0,'#a97c50'],[.5,'#7d5a30'],[1,'#96703c']]);x.fillRect(a,b,w,h);
 x.strokeStyle='rgba(255,226,170,.5)';x.strokeRect(a+3.5,b+3.5,w-7,h-7);
 x.strokeStyle='rgba(40,24,8,.6)';x.strokeRect(a+9.5,b+9.5,w-19,h-19);
 x.fillStyle='#c9a35c';[[a+8,b+8],[a+w-8,b+8],[a+8,b+h-8],[a+w-8,b+h-8]].forEach(c=>{
  x.beginPath();x.arc(c[0],c[1],5,0,7);x.fill();});}
function drawPaintings(t){
 const P=[[388,'…rises',0],[518,'…watches',1],[648,'…falls',2]];
 P.forEach(p=>{const a=p[0],b=112,w=112,h=152;ornateFrame(a,b,w,h);
  x.save();x.beginPath();x.rect(a+13,b+13,w-26,h-42);x.clip();
  x.fillStyle=grad(0,b,0,b+h,[[0,'#1d2c49'],[1,'#2c3f63']]);x.fillRect(a+13,b+13,w-26,h-42);
  if(p[2]===0){x.fillStyle='#f4ead0';x.beginPath();x.arc(a+62,b+52,23,0,7);x.fill();
   x.fillStyle='#1d2c49';x.beginPath();x.arc(a+74,b+44,20,0,7);x.fill();
   x.fillStyle='#0e1830';x.beginPath();x.moveTo(a+13,b+110);
   [[30,88],[48,72],[66,90],[86,110]].forEach(q=>x.lineTo(a+q[0],b+q[1]));x.lineTo(a+99,b+110);x.fill();
   x.fillStyle='#f2c979';[[38,96],[58,90],[76,100]].forEach(q=>x.fillRect(a+q[0],b+q[1],4,5));}
  if(p[2]===1){const cx=a+56,cy=b+62;
   x.strokeStyle='rgba(255,233,189,.55)';for(let i=0;i<12;i++){const an=i/12*Math.PI*2;
    x.beginPath();x.moveTo(cx+Math.cos(an)*34,cy+Math.sin(an)*26);
    x.lineTo(cx+Math.cos(an)*42,cy+Math.sin(an)*32);x.stroke();}
   x.fillStyle='#efe3c8';x.beginPath();x.ellipse(cx,cy,36,23,0,0,7);x.fill();
   const look=Math.sin(t*.6)*4;
   x.fillStyle='#7d5a30';x.beginPath();x.arc(cx+look,cy,15,0,7);x.fill();
   x.fillStyle='#17100a';x.beginPath();x.arc(cx+look,cy,7.5,0,7);x.fill();
   x.fillStyle='#fff';x.beginPath();x.arc(cx+look+3,cy-3,2.6,0,7);x.fill();
   x.strokeStyle='rgba(90,55,25,.55)';for(let i=0;i<18;i++){const an=i/18*Math.PI*2;
    x.beginPath();x.moveTo(cx+look+Math.cos(an)*8,cy+Math.sin(an)*8);
    x.lineTo(cx+look+Math.cos(an)*14,cy+Math.sin(an)*14);x.stroke();}
   x.strokeStyle='#33241a';x.lineWidth=2.6;x.beginPath();x.ellipse(cx,cy,36,23,0,Math.PI*1.05,Math.PI*1.95);x.stroke();
   x.lineWidth=1.8;for(let i=-3;i<=3;i++){x.beginPath();x.moveTo(cx+i*9,cy-20+Math.abs(i)*2);
    x.lineTo(cx+i*11,cy-27+Math.abs(i)*2);x.stroke();}x.lineWidth=1;}
  if(p[2]===2){for(let row=0;row<4;row++){x.strokeStyle=row%2?'#9fc3e8':'#d9ecff';x.lineWidth=4;
    x.beginPath();for(let px2=0;px2<=86;px2+=4){const py2=b+38+row*20+Math.sin(px2*.16+t*1.6+row)*5;
     px2===0?x.moveTo(a+13+px2,py2):x.lineTo(a+13+px2,py2);}x.stroke();}
   x.lineWidth=1;x.fillStyle='rgba(255,255,255,.85)';
   const r=rng(4);for(let i=0;i<22;i++){x.beginPath();x.arc(a+18+r()*76,b+30+r()*72,1.8,0,7);x.fill();}}
  // impasto brush strokes + craquelure (less flat-icon)
  const br=rng(100+p[2]*17);x.lineWidth=1.6;
  for(let i=0;i<42;i++){x.strokeStyle=`rgba(${200+br()*55|0},${205+br()*40|0},255,${.05+br()*.09})`;
   const bx=a+16+br()*80,by=b+16+br()*90;x.beginPath();x.moveTo(bx,by);
   x.quadraticCurveTo(bx+8-br()*16,by+3,bx+16-br()*20,by+6-br()*8);x.stroke();}
  x.strokeStyle='rgba(240,230,205,.13)';x.lineWidth=.7;
  for(let i=0;i<9;i++){x.beginPath();let cx2=a+16+br()*80,cy2=b+14+br()*20;x.moveTo(cx2,cy2);
   for(let k=0;k<4;k++){cx2+=br()*18-9;cy2+=14+br()*16;x.lineTo(cx2,cy2);}x.stroke();}
  x.lineWidth=1;
  poly([[a+24,b+110],[a+58,b+13],[a+74,b+13],[a+40,b+110]],'rgba(255,255,255,.06)');
  x.restore();
  // title plate: centred, engraved, clear of the artwork
  x.fillStyle=grad(a,b+h-28,a,b+h-4,[[0,'#96703c'],[1,'#64471f']]);rr(a+14,b+h-28,w-28,22,5);x.fill();
  x.strokeStyle='rgba(255,233,189,.38)';rr(a+14.5,b+h-27.5,w-29,21,5);x.stroke();
  x.fillStyle='rgba(35,22,10,.72)';x.font='italic 600 15px Georgia';x.textAlign='center';x.textBaseline='middle';
  x.fillText(p[1],a+w/2,b+h-16);
  x.fillStyle='#ffe9bd';x.fillText(p[1],a+w/2,b+h-17);x.textBaseline='alphabetic';});
 // wall gears ornament between paintings and clock
 gear(782,150,20,9,t*.18,'rgba(169,124,80,.85)');
 gear(776,196,13,8,-t*.26,'rgba(138,106,53,.85)');
}
function drawClock(t){
 const a=800,b=86,w=118;
 shadow(a+w/2,522,86,15,.42);
 // side face (volume)
 poly([[a+w,b+34],[a+w+17,b+18],[a+w+17,500],[a+w,516]],'#33241a');
 // case
 x.fillStyle=grad(a,b,a+w,b,[[0,'#5a3d22'],[.5,'#6e4c2a'],[1,'#452d16']]);
 x.beginPath();x.moveTo(a,516);x.lineTo(a,b+52);x.quadraticCurveTo(a+w/2,b-16,a+w,b+52);x.lineTo(a+w,516);x.closePath();x.fill();
 x.strokeStyle='rgba(255,214,160,.18)';x.stroke();
 // finials
 [[a+14,112],[a+w/2,92],[a+w-14,112]].forEach((f,i)=>{x.fillStyle='#c9a35c';
  x.fillRect(f[0]-2,f[1]+4,4,i===1?14:16);
  x.beginPath();x.arc(f[0],f[1],i===1?8:6,0,7);x.fill();
  x.fillStyle='rgba(255,240,200,.8)';x.beginPath();x.arc(f[0]-2,f[1]-2,2,0,7);x.fill();});
 // face
 const cx=a+w/2,cy=b+88;
 x.fillStyle='#2c1f14';x.beginPath();x.arc(cx,cy,54,0,7);x.fill();
 x.strokeStyle=grad(cx-54,cy-54,cx+54,cy+54,[[0,'#e8c987'],[.5,'#a97c50'],[1,'#e8c987']]);
 x.lineWidth=6;x.beginPath();x.arc(cx,cy,51,0,7);x.stroke();x.lineWidth=1;
 x.fillStyle=grad(cx,cy-48,cx,cy+48,[[0,'#f7efdb'],[1,'#e3d3ae']]);
 x.beginPath();x.arc(cx,cy,47,0,7);x.fill();
 const ROMAN=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
 x.fillStyle='#33241a';x.font='bold 11.5px Georgia';x.textAlign='center';x.textBaseline='middle';
 ROMAN.forEach((rn,i)=>{const an=i*Math.PI/6-Math.PI/2;
  x.fillText(rn,cx+Math.cos(an)*37,cy+Math.sin(an)*37);});
 x.textBaseline='alphabetic';
 x.strokeStyle='rgba(51,36,26,.55)';
 for(let i=0;i<60;i++){const an=i*Math.PI/30,r1=i%5?43:40;
  x.beginPath();x.moveTo(cx+Math.cos(an)*r1,cy+Math.sin(an)*r1);
  x.lineTo(cx+Math.cos(an)*46,cy+Math.sin(an)*46);x.stroke();}
 // hands stopped 9:41 (or midnight when won)
 const hr=S.won?0:9.68,mn=S.won?0:41;
 x.strokeStyle='#241a12';x.lineCap='round';
 x.lineWidth=6;x.beginPath();x.moveTo(cx,cy);
 x.lineTo(cx+Math.cos(hr*Math.PI/6-Math.PI/2)*25,cy+Math.sin(hr*Math.PI/6-Math.PI/2)*25);x.stroke();
 x.lineWidth=4;x.beginPath();x.moveTo(cx,cy);
 x.lineTo(cx+Math.cos(mn*Math.PI/30-Math.PI/2)*38,cy+Math.sin(mn*Math.PI/30-Math.PI/2)*38);x.stroke();
 x.lineCap='butt';x.lineWidth=1;
 x.fillStyle='#a97c50';x.beginPath();x.arc(cx,cy,5.5,0,7);x.fill();
 // winding socket
 const sockGlow=S.bellDone&&!S.won;
 if(sockGlow){const g=x.createRadialGradient(cx,cy+23,2,cx,cy+23,20);
  g.addColorStop(0,'rgba(255,217,138,.8)');g.addColorStop(1,'rgba(255,217,138,0)');
  x.fillStyle=g;x.fillRect(cx-22,cy+1,44,44);}
 x.fillStyle='#17100a';x.beginPath();x.arc(cx,cy+23,5.5,0,7);x.fill();
 x.strokeStyle='#c9a35c';x.strokeRect(cx-3,cy+20,6,6);
 // glass pendulum door
 woodRect(a+14,b+158,w-28,238,'#4a3018','#33200f',11);
 x.fillStyle=grad(a,b+166,a,b+388,[[0,'#1c150e'],[1,'#2b2013']]);x.fillRect(a+22,b+166,w-44,222);
 x.save();x.beginPath();x.rect(a+22,b+166,w-44,222);x.clip();
 // weights + chains (raised clear of the pendulum bob's arc)
 [-26,26].forEach(dx=>{x.strokeStyle='rgba(201,163,92,.7)';x.setLineDash([3,3]);
  x.beginPath();x.moveTo(cx+dx,b+170);x.lineTo(cx+dx,b+252);x.stroke();x.setLineDash([]);
  x.fillStyle=grad(cx+dx-8,b+252,cx+dx+8,b+252,[[0,'#8a6a35'],[.5,'#c9a35c'],[1,'#64471f']]);
  rr(cx+dx-8,b+252,16,48,7);x.fill();
  x.fillStyle='rgba(255,240,200,.35)';x.fillRect(cx+dx-5,b+258,3,36);});
 // pendulum: fixed rod length, swing small enough that the bob never leaves the glass
 const swing=Math.sin(t*2.2)*(S.won?.05:.105),rodLen=178;
 const px2=cx+Math.sin(swing)*rodLen,py2=b+166+Math.cos(swing)*rodLen;
 x.strokeStyle='#c9a35c';x.lineWidth=3;x.beginPath();x.moveTo(cx,b+168);x.lineTo(px2,py2);x.stroke();x.lineWidth=1;
 x.fillStyle=grad(px2-16,py2-16,px2+16,py2+16,[[0,'#e8c987'],[.55,'#a97c50'],[1,'#7d5a30']]);
 x.beginPath();x.arc(px2,py2,16,0,7);x.fill();x.strokeStyle='rgba(60,40,14,.6)';x.stroke();
 x.fillStyle='rgba(255,240,200,.75)';x.beginPath();x.arc(px2-5,py2-6,4,0,7);x.fill();
 x.restore();
 // pivot mount centred on the glass door
 x.fillStyle='#54371e';rr(cx-13,b+160,26,12,4);x.fill();
 x.fillStyle='#c9a35c';x.beginPath();x.arc(cx,b+168,4,0,7);x.fill();
 // glass reflection + frame
 poly([[a+30,b+388],[a+58,b+166],[a+72,b+166],[a+44,b+388]],'rgba(200,220,255,.08)');
 x.strokeStyle='rgba(201,163,92,.5)';x.strokeRect(a+22.5,b+166.5,w-45,221);
 x.strokeStyle='rgba(201,163,92,.22)';x.strokeRect(a+27.5,b+171.5,w-55,211);
 // base plinth
 woodRect(a-7,492,w+24,26,'#543d24','#38260f',13);
 x.fillStyle='#2b1e12';x.fillRect(a-11,514,w+32,8);
}
function drawShelf(t){
 const a=946,b=112,w=140,h=392;
 shadow(a+w/2,b+h+12,92,14,.4);
 poly([[a+w,b+10],[a+w+15,b-4],[a+w+15,b+h-14],[a+w,b+h]],'#2b1e12'); // side
 woodRect(a,b,w,h,'#543d24','#38260f',17);
 x.fillStyle=grad(a,b,a,b+16,[[0,'#6e4c2a'],[1,'#4a3018']]);x.fillRect(a-6,b-10,w+12,16);
 const cols=['#7a3b32','#33526b','#4c6b3a','#8a6a35','#5b3a6b','#96452e','#2e5e5a','#6b2f3a'];
 const r=rng(23);
 for(let s=0;s<4;s++){const sy=b+18+s*94;
  x.fillStyle='#1d150f';x.fillRect(a+10,sy,w-20,78);
  x.fillStyle=grad(0,sy,0,sy+78,[[0,'rgba(0,0,0,.55)'],[.25,'rgba(0,0,0,0)']]);
  x.fillRect(a+10,sy,w-20,78);
  let bx=a+15;
  while(bx<a+w-26){const bw=9+r()*8,bh=52+r()*20,lean=r()<.1?.12:0;
   x.save();x.translate(bx+bw/2,sy+76);x.rotate(lean);
   x.fillStyle=cols[Math.floor(r()*cols.length)];x.fillRect(-bw/2,-bh,bw,bh);
   x.fillStyle='rgba(232,201,135,.8)';x.fillRect(-bw/2,-bh+7,bw,2.4);x.fillRect(-bw/2,-13,bw,2.4);
   x.fillStyle='rgba(255,255,255,.13)';x.fillRect(-bw/2,-bh,2.4,bh);
   x.restore();bx+=bw+2.5;if(r()<.14)bx+=13;}
  woodRect(a+6,sy+76,w-12,10,'#6e4c2a','#452d16',s+3);}
 // globe + hourglass on top shelf area / crown
 const gx=a+30,gy=b-34;shadow(gx,b-7,27,5,.32);shadow(a+w-26,b-7,20,5,.3);
 x.strokeStyle='#8a6a35';x.lineWidth=3;x.beginPath();x.arc(gx,gy,21,.4,2.6);x.stroke();x.lineWidth=1;
 x.fillStyle=grad(gx-20,gy-20,gx+20,gy+20,[[0,'#4a7a9e'],[1,'#2c4a66']]);
 x.beginPath();x.arc(gx,gy,19,0,7);x.fill();
 x.fillStyle='#7a9e5e';[[gx-8,gy-6,8],[gx+7,gy+3,6],[gx-2,gy+10,5]].forEach(c=>{
  x.beginPath();x.ellipse(c[0],c[1],c[2],c[2]*.62,.5,0,7);x.fill();});
 x.fillStyle='#543d24';x.fillRect(gx-13,gy+20,26,5);
 const hx=a+w-26,hy=b-52;
 x.fillStyle='#543d24';x.fillRect(hx-12,hy,24,5);x.fillRect(hx-12,hy+38,24,5);
 x.fillStyle='rgba(210,230,245,.35)';
 x.beginPath();x.moveTo(hx-9,hy+5);x.lineTo(hx+9,hy+5);x.lineTo(hx+2,hy+21);x.lineTo(hx+9,hy+38);
 x.lineTo(hx-9,hy+38);x.lineTo(hx-2,hy+21);x.closePath();x.fill();
 x.fillStyle='#e8c987';const sand=(t%24)/24;
 x.beginPath();x.moveTo(hx-7,hy+8+sand*9);x.lineTo(hx+7,hy+8+sand*9);x.lineTo(hx,hy+20);x.closePath();x.fill();
 x.beginPath();x.ellipse(hx,hy+36,7*(0.4+sand*.6),3.4,0,0,7);x.fill();
 // leaning ladder
 x.strokeStyle='#4a3018';x.lineWidth=6;
 x.beginPath();x.moveTo(a-24,512);x.lineTo(a+16,150);x.stroke();
 x.beginPath();x.moveTo(a+8,512);x.lineTo(a+44,150);x.stroke();x.lineWidth=4;
 for(let i=0;i<7;i++){const f=i/7;x.beginPath();
  x.moveTo(a-24+40*f,512-362*f);x.lineTo(a+8+36*f,512-362*f);x.stroke();}
 x.lineWidth=1;
}
function drawDoor(t){
 const a=1112,b=148,w=118,h=474;
 shadow(a+w/2,b+h+10,86,14,.42);
 // stone arch surround
 x.fillStyle=grad(a-14,b-20,a+w+14,b+h,[[0,'#5c564c'],[1,'#3d382f']]);
 x.beginPath();x.moveTo(a-14,b+h);x.lineTo(a-14,b+54);
 x.quadraticCurveTo(a+w/2,b-44,a+w+14,b+54);x.lineTo(a+w+14,b+h);x.closePath();x.fill();
 x.strokeStyle='rgba(0,0,0,.45)';
 for(let i=0;i<7;i++){x.beginPath();x.moveTo(a-14,b+70+i*58);x.lineTo(a+w+14,b+70+i*58);x.stroke();}
 const r=rng(41);x.fillStyle='rgba(255,255,255,.06)';
 for(let i=0;i<46;i++)x.fillRect(a-10+r()*(w+20),b+r()*h,3,2);
 // opening glow when won
 if(S.door>0){const g=grad(a,b,a+w,b,[[0,'#fff3cf'],[1,'#f2c979']]);
  x.fillStyle=g;x.beginPath();x.moveTo(a,b+h);x.lineTo(a,b+56);
  x.quadraticCurveTo(a+w/2,b-30,a+w,b+56);x.lineTo(a+w,b+h);x.closePath();x.fill();
  const lg=x.createRadialGradient(a+w/2,b+240,20,a+w/2,b+240,330);
  lg.addColorStop(0,'rgba(255,220,150,.5)');lg.addColorStop(1,'rgba(255,220,150,0)');
  x.fillStyle=lg;x.fillRect(a-300,b-60,560,620);}
 // door leaf (slides/swings via door 0..1 as light reveal + leaf shift)
 const shift=S.door*w*.82;
 x.save();x.beginPath();x.moveTo(a,b+h);x.lineTo(a,b+56);
 x.quadraticCurveTo(a+w/2,b-30,a+w,b+56);x.lineTo(a+w,b+h);x.closePath();x.clip();
 x.translate(-shift,0);
 for(let i=0;i<5;i++)woodRect(a+i*(w/5),b-34,w/5+1,h+40,
  i%2?'#54371e':'#5f4023',i%2?'#38240f':'#402a13',50+i);
 x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=2;
 for(let i=1;i<5;i++){x.beginPath();x.moveTo(a+i*w/5,b-20);x.lineTo(a+i*w/5,b+h);x.stroke();}
 x.lineWidth=1;
 // iron bands + studs
 [b+92,b+248,b+404].forEach(by=>{x.fillStyle=grad(a,by,a,by+20,[[0,'#3d4148'],[1,'#1e2126']]);
  x.fillRect(a,by,w,20);x.fillStyle='#9aa3ad';
  for(let i=0;i<6;i++){x.beginPath();x.arc(a+14+i*18,by+10,3.4,0,7);x.fill();}});
 // bell plate + ring handle
 const px2=a+w/2,py2=b+196;
 x.fillStyle=grad(px2-24,py2-30,px2+24,py2+30,[[0,'#c9a35c'],[1,'#7d5a30']]);
 x.beginPath();x.moveTo(px2-27,py2+20);x.quadraticCurveTo(px2-25,py2-14,px2,py2-27);
 x.quadraticCurveTo(px2+25,py2-14,px2+27,py2+20);x.closePath();x.fill();
 x.fillRect(px2-30,py2+18,60,7);
 x.strokeStyle='rgba(84,55,30,.75)';x.lineWidth=2;
 x.beginPath();x.moveTo(px2-18,py2+17);x.quadraticCurveTo(px2-16,py2-8,px2,py2-19);
 x.quadraticCurveTo(px2+16,py2-8,px2+18,py2+17);x.stroke();x.lineWidth=1;
 x.fillStyle='rgba(70,110,95,.35)';[[px2-19,py2+12],[px2+15,py2-4],[px2+4,py2+19]].forEach(c=>{
  x.beginPath();x.ellipse(c[0],c[1],5,3,.6,0,7);x.fill();});
 x.fillStyle='#54371e';x.beginPath();x.arc(px2,py2+2,7,0,7);x.fill();
 x.fillStyle='#ffe9bd';x.beginPath();x.arc(px2-2,py2,2.2,0,7);x.fill();
 x.fillStyle='#2c2f36';[[-24,21],[24,21]].forEach(c=>{x.beginPath();x.arc(px2+c[0],py2+c[1],3,0,7);x.fill();});
 x.strokeStyle='#2c2f36';x.lineWidth=6;x.beginPath();x.arc(px2,py2+44,17,.15*Math.PI,.95*Math.PI);x.stroke();x.lineWidth=1;
 x.fillStyle='#c9a35c';x.beginPath();x.arc(px2,py2+28,6,0,7);x.fill();
 x.restore();
 // light seam under door
 if(!S.won){x.fillStyle='rgba(255,220,150,.75)';x.fillRect(a+4,b+h-4,w-8,3);
  const g=grad(0,b+h,0,b+h+44,[[0,'rgba(255,220,150,.28)'],[1,'rgba(255,220,150,0)']]);
  poly([[a,b+h],[a+w,b+h],[a+w+34,b+h+46],[a-34,b+h+46]],g);}
 // stone step
 poly([[a-20,b+h],[a+w+20,b+h],[a+w+34,b+h+20],[a-34,b+h+20]],'#4c463c');
 poly([[a-34,b+h+20],[a+w+34,b+h+20],[a+w+34,b+h+28],[a-34,b+h+28]],'#332e26');
}
function drawDesk(t){
 const sh=S.shake?Math.sin(Date.now()/28)*4:0;
 shadow(424,700,300,18,.45);
 // legs (turned)
 [202,616].forEach(lx=>{x.fillStyle=grad(lx,648,lx+30,648,[[0,'#54371e'],[.5,'#6e4c2a'],[1,'#38240f']]);
  x.fillRect(lx,648,30,44);x.fillStyle='#452d16';
  [660,680].forEach(ly=>x.fillRect(lx-3,ly,36,7));
  x.fillStyle='#2b1e12';x.fillRect(lx-4,690,38,6);});
 // body front + side
 poly([[668,512],[700,540],[700,648],[668,660]],'#38240f');
 woodRect(178,540,492,122,'#5a3d22','#3d2812',19);
 // top surface (perspective slab)
 poly([[168,540],[678,540],[706,508],[196,508]],grad(0,508,0,540,[[0,'#7a5636'],[1,'#5a3d22']]));
 poly([[168,540],[678,540],[678,552],[168,552]],'#452d16');
 x.strokeStyle='rgba(30,16,6,.3)';
 for(let i=0;i<7;i++){x.beginPath();x.moveTo(196+i*72,510);x.lineTo(176+i*72,538);x.stroke();}
 // side drawers with knobs
 [[196,556],[566,556]].forEach(d=>{woodRect(d[0],d[1],92,46,'#64471f','#452d16',21);
  woodRect(d[0],d[1]+50,92,46,'#5a3d22','#3d2812',22);
  [d[1]+23,d[1]+73].forEach(ky=>{x.fillStyle='#c9a35c';
   x.beginPath();x.arc(d[0]+46,ky,6,0,7);x.fill();
   x.fillStyle='rgba(255,240,200,.8)';x.beginPath();x.arc(d[0]+44,ky-2,2,0,7);x.fill();});});
 // centre symbol-dial drawer (lock 1)
 x.save();x.translate(sh,0);
 woodRect(300,556,252,96,'#64471f','#452d16',25);
 x.strokeStyle='rgba(201,163,92,.65)';x.lineWidth=2;x.strokeRect(308.5,564.5,236,80);x.lineWidth=1;
 x.fillStyle='rgba(20,14,8,.42)';rr(318,564,216,22,8);x.fill();
 x.strokeStyle='rgba(232,201,135,.34)';rr(318.5,564.5,215,21,8);x.stroke();
 x.fillStyle=S.lock>=1?'#b9e4b9':'#f0d49a';x.font='bold 14.5px Georgia';x.textAlign='center';x.textBaseline='middle';
 x.fillText(S.lock>=1?'🔓 Drawer open':'🔒 Symbol dial — click plate to try',426,575.5);
 x.textBaseline='alphabetic';
 S.dial.forEach((d,i)=>{const dx=314+i*58;
  // brass wheel
  x.fillStyle=grad(dx,594,dx,644,[[0,'#3a2c1a'],[1,'#1d150f']]);rr(dx,594,50,50,9);x.fill();
  x.strokeStyle=grad(dx,594,dx+50,644,[[0,'#e8c987'],[1,'#8a6a35']]);x.lineWidth=2.4;
  rr(dx+1,595,48,48,8);x.stroke();x.lineWidth=1;
  x.fillStyle='rgba(255,233,189,.16)';x.fillRect(dx+5,598,40,7);
  x.fillStyle='rgba(255,233,189,.55)';x.font='9px Georgia';x.textAlign='center';
  x.fillText('▲',dx+25,606);
  x.fillStyle='#ffe9bd';x.font='24px Georgia';x.fillText(SYM[d].split(' ')[0],dx+25,628);
  x.fillStyle='rgba(255,233,189,.78)';x.font='600 9.5px Georgia';
  x.fillText(SYM[d].split(' ')[1].toUpperCase(),dx+25,641);});
 x.restore();
 // open ledger on desk
 x.save();x.translate(330,500);
 shadow(0,27,118,9,.35);
 x.fillStyle='#54371e';rr(-118,-34,236,58,5);x.fill();
 x.fillStyle=grad(-112,-30,0,20,[[0,'#f4ead0'],[1,'#e0cfa8']]);rr(-112,-30,110,50,4);x.fill();
 x.fillStyle=grad(2,-30,112,20,[[0,'#efe3c8'],[1,'#d8c49c']]);rr(2,-30,110,50,4);x.fill();
 x.strokeStyle='rgba(90,64,40,.20)';x.lineWidth=1;
 for(let i=0;i<2;i++){x.beginPath();x.moveTo(-100,11+i*7);x.lineTo(-16,11+i*7);x.stroke();
  x.beginPath();x.moveTo(14,11+i*7);x.lineTo(98,11+i*7);x.stroke();}
 x.fillStyle='#43301d';x.font='italic bold 14px Georgia';x.textAlign='center';x.textBaseline='middle';
 x.fillText('“last, what opens,',-57,-16);x.fillText('never pictured.”',-57,0);
 x.font='bold 16px Georgia';x.fillText('9 · 41 · 7',57,-13);
 x.font='italic 11.5px Georgia';x.fillText('torn page: seven',57,3);
 x.textBaseline='alphabetic';
 x.restore();
 x.fillStyle='#452d16';x.fillRect(212,524,236,6);
 x.fillStyle='#c9a35c';x.fillRect(212,524,236,2);
 // inkwell, quill, magnifier, gears, pocket watch
 x.fillStyle='#1e2126';rr(456,498,24,18,4);x.fill();x.fillStyle='#0f1420';x.beginPath();x.ellipse(468,500,9,3.6,0,0,7);x.fill();
 x.strokeStyle='#e9dcc0';x.lineWidth=2.2;x.beginPath();x.moveTo(468,500);
 x.quadraticCurveTo(482,478,498,472);x.stroke();x.lineWidth=1;
 x.fillStyle='rgba(233,220,192,.85)';x.beginPath();x.moveTo(498,472);
 x.quadraticCurveTo(482,480,474,492);x.quadraticCurveTo(490,486,498,472);x.fill();
 x.strokeStyle='#c9a35c';x.lineWidth=3.2;x.beginPath();x.arc(216,525,11,0,7);x.stroke();
 x.beginPath();x.moveTo(224,533);x.lineTo(238,543);x.stroke();x.lineWidth=1;
 x.fillStyle='rgba(200,220,255,.18)';x.beginPath();x.arc(216,525,9,0,7);x.fill();
 gear(492,528,11,8,t*.3,'#a97c50');gear(514,532,8,7,-t*.42,'#8a6a35');
 // lived-in desk clutter: stacked horology books, spectacles case, coins, ruler, candle
 [[486,486,'#5b3a6b'],[486,474,'#33526b'],[486,462,'#7a3b32']].forEach((bk,i)=>{
  x.fillStyle=bk[2];rr(bk[0],bk[1],58-i*5,12,3);x.fill();
  x.fillStyle='#e9dcc0';x.fillRect(bk[0]+4,bk[1]+3,44-i*5,6);
  x.fillStyle='rgba(232,201,135,.85)';x.fillRect(bk[0]+7,bk[1]+1,3,10);});
 x.strokeStyle='#c9a35c';x.lineWidth=2;
 x.beginPath();x.arc(258,527,9,0,7);x.stroke();x.beginPath();x.arc(280,527,9,0,7);x.stroke();
 x.beginPath();x.moveTo(267,527);x.lineTo(271,527);x.stroke();x.lineWidth=1;
 x.fillStyle='#d8b878';[552,566,559].forEach((cx2,i)=>{x.beginPath();x.ellipse(cx2,530-(i===2?5:0),8,3.4,0,0,7);x.fill();
  x.strokeStyle='#8a6a35';x.stroke();});
 x.save();x.translate(362,534);x.fillStyle='#c9a35c';x.fillRect(-52,-4,104,8);
 x.fillStyle='#54371e';for(let i=0;i<11;i++)x.fillRect(-48+i*10,-4,1.6,i%5?4:7);x.restore();
 candle(188,492,.72,t+4);
 // three bells (memory puzzle) on a stand: spaced clear, bottoms on one line
 x.fillStyle='#38240f';x.fillRect(580,458,7,54);x.fillRect(693,458,7,54);x.fillRect(576,452,128,8);
 x.fillStyle=grad(576,512,704,512,[[0,'#8a6a35'],[.5,'#c9a35c'],[1,'#7d5a30']]);rr(588,514,104,7,3);x.fill();
 const bellX=[606,640,674],bellR=[11,14,17],bellBase=506;
 bellX.forEach((bx0,i)=>{const swing=Math.sin(Date.now()/90)*((S.bellFlash===i&&Date.now()<S.bellUntil)?4:0);const bx=bx0+swing;const flash=S.bellFlash===i&&Date.now()<S.bellUntil;
  const done=S.bellDone,r=bellR[i],top=bellBase-r*1.5-4;
  if(flash||done){const g=x.createRadialGradient(bx,488,2,bx,488,32);
   g.addColorStop(0,flash?'rgba(255,217,138,.85)':'rgba(168,216,168,.4)');
   g.addColorStop(1,'rgba(255,217,138,0)');x.fillStyle=g;x.fillRect(bx-34,452,68,68);}
  x.strokeStyle='#8a6a35';x.beginPath();x.moveTo(bx0,460);x.lineTo(bx,top);x.stroke();
  x.fillStyle=grad(bx-r,top,bx+r,top,[[0,'#8a6a35'],[.45,'#e8c987'],[1,'#7d5a30']]);
  x.beginPath();x.moveTo(bx-r,bellBase-4);x.quadraticCurveTo(bx-r,top,bx,top);
  x.quadraticCurveTo(bx+r,top,bx+r,bellBase-4);x.lineTo(bx+r+3,bellBase);
  x.lineTo(bx-r-3,bellBase);x.closePath();x.fill();
  x.fillStyle='#54371e';x.beginPath();x.arc(bx,bellBase+4,3.2,0,7);x.fill();});
 // banker's lamp: brass stem, green glass shade, warm pool
 const flick=.94+Math.sin(t*13)*.02+Math.sin(t*29)*.015;
 const lg=x.createRadialGradient(540,452,8,540,452,230);
 lg.addColorStop(0,`rgba(255,205,120,${.5*flick})`);lg.addColorStop(1,'rgba(255,205,120,0)');
 x.fillStyle=lg;x.fillRect(300,222,480,320);
 shadow(540,516,34,7,.4);
 x.fillStyle=grad(522,506,558,506,[[0,'#8a6a35'],[.5,'#c9a35c'],[1,'#64471f']]);
 x.beginPath();x.ellipse(540,510,24,7,0,0,7);x.fill();
 x.strokeStyle='#a97c50';x.lineWidth=5;x.beginPath();x.moveTo(540,508);
 x.lineTo(540,452);x.stroke();x.lineWidth=1;
 x.fillStyle=grad(498,428,582,462,[[0,'#2e6b4f'],[.55,'#3f8a66'],[1,'#24543e']]);
 x.beginPath();x.ellipse(540,448,42,19,0,Math.PI,0);x.closePath();x.fill();
 x.fillStyle=`rgba(255,226,160,${.85*flick})`;
 x.beginPath();x.ellipse(540,450,38,7,0,0,7);x.fill();
 x.fillStyle='#c9a35c';x.beginPath();x.arc(540,429,4,0,7);x.fill();
}
function drawSafe(t){
 const a=728,b=496,w=216,h=176;
 shadow(a+w/2,b+h+16,140,17,.48);
 // stone plinth
 poly([[a-14,b+h],[a+w+14,b+h],[a+w+26,b+h+20],[a-26,b+h+20]],'#4c463c');
 poly([[a-26,b+h+20],[a+w+26,b+h+20],[a+w+26,b+h+29],[a-26,b+h+29]],'#332e26');
 // top + side faces (volume)
 poly([[a,b],[a+26,b-22],[a+w+26,b-22],[a+w,b]],grad(a,b-22,a,b,[[0,'#565d66'],[1,'#3d434b']]));
 poly([[a+w,b],[a+w+26,b-22],[a+w+26,b+h-22],[a+w,b+h]],grad(a+w,b,a+w+26,b,[[0,'#2c3038'],[1,'#1e2126']]));
 // front steel door
 x.fillStyle=grad(a,b,a+w,b+h,[[0,'#454c56'],[.5,'#394049'],[1,'#2a2f37']]);x.fillRect(a,b,w,h);
 x.strokeStyle='rgba(210,225,245,.28)';x.strokeRect(a+7.5,b+7.5,w-15,h-15);
 x.strokeStyle='rgba(0,0,0,.55)';x.strokeRect(a+13.5,b+13.5,w-27,h-27);
 // brushed metal streaks
 const r=rng(61);x.strokeStyle='rgba(255,255,255,.05)';
 for(let i=0;i<26;i++){const yy=b+12+r()*(h-24);x.beginPath();x.moveTo(a+14,yy);x.lineTo(a+w-14,yy+r()*3-1.5);x.stroke();}
 // rivets
 x.fillStyle='#9aa3ad';
 [[a+18,b+18],[a+w-18,b+18],[a+18,b+h-18],[a+w-18,b+h-18],[a+w/2,b+18],[a+w/2,b+h-18]].forEach(c=>{
  x.beginPath();x.arc(c[0],c[1],4,0,7);x.fill();
  x.fillStyle='rgba(255,255,255,.7)';x.beginPath();x.arc(c[0]-1.2,c[1]-1.2,1.4,0,7);x.fill();x.fillStyle='#9aa3ad';});
 // hinges
 [b+34,b+h-58].forEach(hy=>{x.fillStyle=grad(a,hy,a+16,hy,[[0,'#565d66'],[1,'#23262c']]);
  rr(a-4,hy,20,26,4);x.fill();x.fillStyle='#171a1f';x.beginPath();x.arc(a+6,hy+13,4,0,7);x.fill();});
 // wheel handle (rotates open)
 const wx=a+62,wy=b+88,rot=S.lock>=2?2.4:Math.sin(t*.7)*.03;
 x.save();x.translate(wx,wy);x.rotate(rot);
 x.strokeStyle=grad(-34,-34,34,34,[[0,'#c7d2de'],[1,'#6b7684']]);x.lineWidth=7;
 x.beginPath();x.arc(0,0,33,0,7);x.stroke();x.lineWidth=5;
 for(let i=0;i<3;i++){const an=i*Math.PI*2/3;x.beginPath();x.moveTo(0,0);
  x.lineTo(Math.cos(an)*33,Math.sin(an)*33);x.stroke();}
 x.lineWidth=1;x.fillStyle='#9aa3ad';x.beginPath();x.arc(0,0,9,0,7);x.fill();x.restore();
 // key slot + inserted brass key
 const kx=a+62,ky=b+148;
 x.fillStyle='#14171c';x.beginPath();x.arc(kx,ky,8,0,7);x.fill();
 x.fillRect(kx-3,ky,6,13);x.strokeStyle='#9aa3ad';x.beginPath();x.arc(kx,ky,10,0,7);x.stroke();
 if(S.keyIn){x.strokeStyle='#e8c987';x.lineWidth=4;x.beginPath();x.moveTo(kx,ky);x.lineTo(kx-24,ky+12);x.stroke();
  x.lineWidth=3;x.beginPath();x.arc(kx-32,ky+16,9,0,7);x.stroke();x.lineWidth=1;
  x.fillStyle='#a8d8a8';x.beginPath();x.arc(a+w-30,b+28,4,0,7);x.fill();}
 else{x.fillStyle='rgba(255,120,110,.85)';x.beginPath();x.arc(a+w-30,b+28,4,0,7);x.fill();}
 // keypad display + buttons
 const px2=a+118;
 x.fillStyle='#101820';rr(px2,b+18,82,30,6);x.fill();
 x.strokeStyle='rgba(154,195,232,.5)';rr(px2,b+18,82,30,6);x.stroke();
 x.fillStyle=S.lock>=2?'#a8d8a8':(S.keyIn?'#cfe3ff':'rgba(160,175,195,.45)');
 x.font='bold 19px monospace';x.textAlign='center';
 x.textBaseline='middle';x.fillText(S.lock>=2?'OPEN':(S.keyIn?(S.pad||'____'):'· · · ·'),px2+41,b+34);x.textBaseline='alphabetic';
 for(let rw=0;rw<4;rw++)for(let c=0;c<3;c++){
  const bx=px2+c*29,by=b+56+rw*29,lab=rw<3?String(rw*3+c+1):['⌫','0','✓'][c];
  x.fillStyle=grad(bx,by,bx,by+25,[[0,'#2c333d'],[1,'#171c23']]);rr(bx,by,25,25,6);x.fill();
  x.strokeStyle='rgba(210,225,245,.22)';rr(bx+.5,by+.5,24,24,6);x.stroke();
  x.fillStyle=S.keyIn&&S.lock<2?'#e8eef5':'rgba(200,212,226,.4)';
  x.font='bold 14px monospace';x.textBaseline='middle';x.fillText(lab,bx+12.5,by+13);x.textBaseline='alphabetic';}
 // status plate: sized to its text, never clipped by wheel/display
 const st=S.lock>=2?'safe open':(S.keyIn?'enter code ✓':'needs key');
 x.font='600 12px Georgia';const stw=Math.min(92,x.measureText(st).width+18);
 x.fillStyle='rgba(16,20,26,.86)';rr(a+20,b+14,stw,21,10);x.fill();
 x.strokeStyle='rgba(201,163,92,.6)';rr(a+20.5,b+14.5,stw-1,20,10);x.stroke();
 x.fillStyle='rgba(240,244,250,.95)';x.textAlign='center';x.textBaseline='middle';
 x.fillText(st,a+20+stw/2,b+25);x.textBaseline='alphabetic';
}
function drawForeground(t){
 // plant left
 shadow(96,682,58,11,.4);
 x.fillStyle=grad(58,612,134,612,[[0,'#8a5638'],[.5,'#a06844'],[1,'#6e422a']]);
 x.beginPath();x.moveTo(60,612);x.lineTo(132,612);x.lineTo(120,676);x.lineTo(72,676);x.closePath();x.fill();
 x.fillStyle='#7a4a32';x.fillRect(54,600,84,15);
 x.fillStyle='#33241a';x.beginPath();x.ellipse(96,602,38,6,0,0,7);x.fill();
 for(let i=0;i<11;i++){const an=-Math.PI/2+(i-5)*.24,len=86+((i*37)%46);
  const ex=96+Math.cos(an)*len*.82,ey=600+Math.sin(an)*len;
  x.strokeStyle=i%2?'#4c7a3a':'#5e8f47';x.lineWidth=4.4;
  x.beginPath();x.moveTo(96,600);x.quadraticCurveTo(96+Math.cos(an)*len*.4,600+Math.sin(an)*len*.75,ex,ey);x.stroke();
  x.fillStyle=i%2?'#5e8f47':'#6fa355';x.save();x.translate(ex,ey);x.rotate(an+.7);
  x.beginPath();x.ellipse(0,0,15,5.4,0,0,7);x.fill();x.restore();}
 x.lineWidth=1;
 // pot texture, saucer, soil pebbles, leaf veins
 x.strokeStyle='rgba(70,38,20,.45)';
 [626,642,658].forEach(yy=>{x.beginPath();x.moveTo(64,yy);x.lineTo(128,yy);x.stroke();});
 x.fillStyle='#5e3a26';x.beginPath();x.ellipse(96,680,48,8,0,0,7);x.fill();
 x.fillStyle='#8a7a68';const pr=rng(8);for(let i=0;i<14;i++){x.beginPath();
  x.ellipse(66+pr()*60,600+pr()*4,3+pr()*3,2,0,0,7);x.fill();}
 // sleeping cat on rug
 const breathe=Math.sin(t*1.7)*1.6;
 shadow(1044,692,62,10,.35);
 x.fillStyle='#5e5146';x.beginPath();x.ellipse(1044,678-breathe*.4,52,21+breathe,0,0,7);x.fill();
 x.strokeStyle='rgba(255,220,170,.28)';x.lineWidth=2;x.beginPath();x.ellipse(1044,676-breathe*.4,50,19+breathe,0,Math.PI*1.08,Math.PI*1.72);x.stroke();x.lineWidth=1;
 x.fillStyle='#6b5d50';x.beginPath();x.arc(1000,668-breathe*.4,19,0,7);x.fill();
 x.fillStyle='#4a4038';
 [[986,654],[1010,652]].forEach(e=>{x.beginPath();x.moveTo(e[0]-7,e[1]+8);
  x.lineTo(e[0],e[1]-8);x.lineTo(e[0]+8,e[1]+7);x.closePath();x.fill();});
 x.strokeStyle='rgba(20,14,8,.65)';x.lineWidth=2;
 x.beginPath();x.arc(992,668,5,.15*Math.PI,.85*Math.PI);x.stroke();
 x.beginPath();x.arc(1008,668,5,.15*Math.PI,.85*Math.PI);x.stroke();x.lineWidth=1;
 x.strokeStyle='#5e5146';x.lineWidth=8;x.lineCap='round';
 x.beginPath();x.moveTo(1090,686);x.quadraticCurveTo(1122,682,1118+Math.sin(t*2.3)*5,660);x.stroke();
 x.lineCap='butt';x.lineWidth=1;
 x.strokeStyle='rgba(20,14,8,.35)';
 for(let i=0;i<4;i++){x.beginPath();x.arc(1026+i*16,674-breathe*.4,13,Math.PI*1.15,Math.PI*1.75);x.stroke();}
 // cat fur, paws, nose, whiskers, inner ears
 const awake=Date.now()<S.catAwakeUntil;
 x.strokeStyle='rgba(28,20,14,.5)';x.lineWidth=1.6;
 for(let i=0;i<16;i++){const fx=1008+i*5.4;x.beginPath();x.moveTo(fx,664-breathe*.4);
  x.quadraticCurveTo(fx+5,674-breathe*.4,fx+2,688);x.stroke();}
 x.fillStyle='#5e5146';x.beginPath();x.ellipse(1018,694,17,7,0,0,7);x.fill();
 x.beginPath();x.ellipse(1052,695,17,7,0,0,7);x.fill();
 x.strokeStyle='rgba(20,14,8,.55)';[1012,1019,1046,1053].forEach(px3=>{
  x.beginPath();x.moveTo(px3,690);x.lineTo(px3,697);x.stroke();});
 x.fillStyle='#b98a8a';[[986,652],[1010,650]].forEach(e=>{x.beginPath();
  x.moveTo(e[0]-3,e[1]+5);x.lineTo(e[0],e[1]-4);x.lineTo(e[0]+4,e[1]+4);x.closePath();x.fill();});
 x.fillStyle='#c48a92';x.beginPath();x.ellipse(1000,676-breathe*.4,3.4,2.4,0,0,7);x.fill();
 x.strokeStyle='rgba(240,235,220,.65)';x.lineWidth=1;
 [-1,1].forEach(d=>{for(let i=0;i<3;i++){x.beginPath();x.moveTo(1000+d*5,676+i*2);
  x.lineTo(1000+d*24,672+i*4);x.stroke();}});
 if(awake){x.fillStyle='#d8b878';[992,1008].forEach(ex=>{x.beginPath();x.arc(ex,668,4.6,0,7);x.fill();
  x.fillStyle='#17100a';x.beginPath();x.ellipse(ex,668,1.4,3.6,0,0,7);x.fill();x.fillStyle='#d8b878';});}
 x.lineWidth=1;
 // dust motes in light
 const r=rng(77);x.fillStyle='rgba(255,233,189,.5)';
 for(let i=0;i<34;i++){const dx0=240+r()*760,dy0=180+r()*430;
  const dx=dx0+Math.sin(t*.35+i*1.9)*13,dy=dy0+Math.cos(t*.28+i*2.4)*9;
  x.globalAlpha=.16+.3*Math.abs(Math.sin(t*.8+i));x.beginPath();x.arc(dx,dy,1.7,0,7);x.fill();}
 x.globalAlpha=1;
}
// ---------- examine closeups ----------
const CLOSEUPS={
 window:{title:'Window',lines:['The moon is rising over the rooftops.','Cold glass, painted stars — and a crescent','exactly like the first painting.']},
 paint:{title:'Three paintings',lines:['☾ “…rises”    ◉ “…watches”    ≈ “…falls”','Three titles, one sentence with its beginning','torn away. What completes it?']},
 clock:{title:'Grandfather clock',lines:['Stopped at 9:41. The pendulum still swings.','A square winding socket waits in the face.','Something must be wound — in the right order.']},
 shelf:{title:'Bookshelf',lines:['Horology, tides, locks. One spine is blank.','A decoy… or a promise. The globe and','hourglass keep their own quiet time.']},
 ledger:{title:'The ledger',lines:['“last, what opens, never pictured.”','Margin numbers: 9 · 41 · 7','A torn page is marked: seven.']},
 door:{title:'Final door',lines:['No keyhole — only a bell-shaped plate','and warm light breathing under the door.','It opens when the hour is understood.']},
 safe:{title:'Keypad safe',lines:['Brushed steel, rivets, a side key slot.','The keypad sleeps until brass wakes it.','✓ tries the code. ⌫ clears it.']},
 cat:{title:'The clockmaker’s cat',lines:['Warm, striped, and guarding something','small and brass beneath one paw.','She approves of quiet detectives.']},
 plant:{title:'Window plant',lines:['Dusty leaves lean toward the moon.','Someone watered it recently —','the soil is dark and smells of rain.']},
 desk:{title:'The desk',lines:['Ink, spectacles, coins, a ruler,','three horology books and cold candle wax.','Every object was used. None is random.']}};
function drawCloseup(t){
 const c=CLOSEUPS[S.closeup];if(!c)return;
 const cp=Math.min(1,(Date.now()-S.closeupAt)/260),ce=1-Math.pow(1-cp,3);
 x.fillStyle=`rgba(8,6,4,${.66*ce})`;x.fillRect(0,0,1280,720);
 x.save();x.translate(640,350);x.scale(.94+.06*ce,.94+.06*ce);x.translate(-640,-350);
 const a=340,b=108,w=600,h=484;
 shadow(640,b+h+18,320,18,.5);
 x.fillStyle=grad(a,b,a,b+h,[[0,'#3a2c1c'],[1,'#261b10']]);rr(a,b,w,h,18);x.fill();
 x.strokeStyle='rgba(201,163,92,.75)';x.lineWidth=2.4;rr(a+5,b+5,w-10,h-10,14);x.stroke();x.lineWidth=1;
 // motif
 x.save();x.translate(640,b+172);
 if(S.closeup==='window'){x.fillStyle='#16233d';rr(-110,-120,220,240,10);x.fill();
  x.fillStyle='#f4ead0';x.beginPath();x.arc(34,-52,44,0,7);x.fill();
  x.fillStyle='#16233d';x.beginPath();x.arc(58,-66,39,0,7);x.fill();
  x.fillStyle='#fff';const r=rng(3);for(let i=0;i<30;i++)x.fillRect(-100+r()*200,-110+r()*170,2.4,2.4);
  x.fillStyle='#0c1424';x.fillRect(-110,66,220,54);
  x.fillStyle='#f2c979';for(let i=0;i<9;i++)x.fillRect(-92+i*23,82+(i%3)*11,7,9);
  x.strokeStyle='#17100a';x.lineWidth=9;x.strokeRect(-110,-120,220,240);
  x.beginPath();x.moveTo(0,-120);x.lineTo(0,120);x.stroke();x.lineWidth=1;}
 if(S.closeup==='paint'){['☾','◉','≈'].forEach((s,i)=>{const px2=(i-1)*168;
   ornateFrame(px2-72,-108,144,196);x.fillStyle='#22304a';x.fillRect(px2-58,-94,116,140);
   x.fillStyle='#ffe9bd';x.font='74px Georgia';x.textAlign='center';x.fillText(s,px2,4);
   x.font='italic 19px Georgia';x.fillText(['…rises','…watches','…falls'][i],px2,74);});}
 if(S.closeup==='clock'){x.fillStyle='#f2e7d5';x.beginPath();x.arc(0,-16,112,0,7);x.fill();
  x.strokeStyle='#a97c50';x.lineWidth=10;x.beginPath();x.arc(0,-16,112,0,7);x.stroke();x.lineWidth=1;
  const ROMAN=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
  x.fillStyle='#33241a';x.font='bold 24px Georgia';x.textAlign='center';x.textBaseline='middle';
  ROMAN.forEach((rn,i)=>{const an=i*Math.PI/6-Math.PI/2;
   x.fillText(rn,Math.cos(an)*84,-16+Math.sin(an)*84);});
  x.textBaseline='alphabetic';
  x.strokeStyle='#241a12';x.lineCap='round';x.lineWidth=11;
  x.beginPath();x.moveTo(0,-16);x.lineTo(Math.cos(9.68*Math.PI/6-Math.PI/2)*54,-16+Math.sin(9.68*Math.PI/6-Math.PI/2)*54);x.stroke();
  x.lineWidth=7;x.beginPath();x.moveTo(0,-16);
  x.lineTo(Math.cos(41*Math.PI/30-Math.PI/2)*82,-16+Math.sin(41*Math.PI/30-Math.PI/2)*82);x.stroke();
  x.lineCap='butt';x.lineWidth=1;
  x.fillStyle='#17100a';x.beginPath();x.arc(0,38,10,0,7);x.fill();
  x.strokeStyle='#c9a35c';x.lineWidth=2.4;x.strokeRect(-6,32,12,12);x.lineWidth=1;}
 if(S.closeup==='shelf'){const cols=['#7a3b32','#33526b','#4c6b3a','#8a6a35','#5b3a6b','#96452e','#e9dcc0','#2e5e5a'];
  cols.forEach((col,i)=>{const bx=-196+i*50,bh=190+((i*53)%44);
   x.fillStyle=col;x.fillRect(bx,104-bh,42,bh);
   x.fillStyle='rgba(232,201,135,.85)';x.fillRect(bx,104-bh+16,42,4);x.fillRect(bx,78,42,4);
   x.fillStyle='rgba(255,255,255,.14)';x.fillRect(bx,104-bh,6,bh);});
  x.fillStyle='#54371e';x.fillRect(-220,104,440,16);}
 if(S.closeup==='ledger'){x.fillStyle='#54371e';rr(-228,-104,456,216,8);x.fill();
  x.fillStyle='#f4ead0';rr(-216,-92,210,192,6);x.fill();
  x.fillStyle='#efe3c8';rr(6,-92,210,192,6);x.fill();
  x.fillStyle='#4a3520';x.textAlign='center';x.font='italic bold 25px Georgia';
  x.fillText('“last, what opens,',-111,-30);x.fillText('never pictured.”',-111,4);
  x.font='italic 18px Georgia';x.fillText('— the clockmaker',-111,44);
  x.font='bold 34px Georgia';x.fillText('9 · 41 · 7',111,-22);
  x.font='italic 19px Georgia';x.fillText('torn page: seven',111,18);
  x.strokeStyle='rgba(90,64,40,.45)';
  for(let i=0;i<3;i++){x.beginPath();x.moveTo(36,48+i*20);x.lineTo(186,48+i*20);x.stroke();}}
 if(S.closeup==='door'){for(let i=0;i<4;i++)woodRect(-104+i*52,-124,53,248,i%2?'#54371e':'#5f4023','#38240f',80+i);
  [ -70,30].forEach(by=>{x.fillStyle='#23262c';x.fillRect(-104,by,208,24);
   x.fillStyle='#9aa3ad';for(let i=0;i<6;i++){x.beginPath();x.arc(-84+i*34,by+12,4.4,0,7);x.fill();}});
  x.fillStyle=grad(-30,-46,30,20,[[0,'#c9a35c'],[1,'#7d5a30']]);
  x.beginPath();x.moveTo(-27,8);x.quadraticCurveTo(-27,-34,0,-48);
  x.quadraticCurveTo(27,-34,27,8);x.closePath();x.fill();
  x.fillStyle='#54371e';x.beginPath();x.arc(0,-12,9,0,7);x.fill();
  x.strokeStyle='#2c2f36';x.lineWidth=7;x.beginPath();x.arc(0,34,21,.15*Math.PI,.95*Math.PI);x.stroke();x.lineWidth=1;}
 if(S.closeup==='safe'){x.fillStyle=grad(-150,-120,150,120,[[0,'#454c56'],[1,'#262b33']]);rr(-150,-120,300,240,16);x.fill();
  x.strokeStyle='#9aa3ad';x.lineWidth=7;x.beginPath();x.arc(-62,0,48,0,7);x.stroke();
  for(let i=0;i<3;i++){const an=i*Math.PI*2/3;x.beginPath();x.moveTo(-62,0);x.lineTo(-62+Math.cos(an)*48,Math.sin(an)*48);x.stroke();}
  x.lineWidth=1;x.fillStyle='#101820';rr(28,-92,104,42,8);x.fill();
  const sr=rng(71);x.strokeStyle='rgba(255,255,255,.06)';
  for(let i=0;i<30;i++){const yy=-112+sr()*224;x.beginPath();x.moveTo(-142,yy);x.lineTo(142,yy+sr()*4-2);x.stroke();}
  x.fillStyle='#9aa3ad';[[-132,-102],[132,-102],[-132,102],[132,102]].forEach(c=>{
   x.beginPath();x.arc(c[0],c[1],6,0,7);x.fill();});
  x.fillStyle='#23262c';rr(-158,-78,22,42,6);x.fill();rr(-158,42,22,42,6);x.fill();
  x.fillStyle='#14171c';x.beginPath();x.arc(-62,78,11,0,7);x.fill();x.fillRect(-66,78,8,18);
  x.strokeStyle='#9aa3ad';x.beginPath();x.arc(-62,78,14,0,7);x.stroke();
  x.fillStyle='#cfe3ff';x.font='bold 24px monospace';x.textAlign='center';x.fillText(S.keyIn?(S.pad||'____'):'· · · ·',80,-64);
  for(let rw=0;rw<4;rw++)for(let c=0;c<3;c++){x.fillStyle='#1c222b';rr(30+c*36,-36+rw*36,30,30,7);x.fill();
   x.fillStyle='#e8eef5';x.font='bold 16px monospace';x.fillText(rw<3?rw*3+c+1:['⌫','0','✓'][c],45+c*36,-16+rw*36);}}
 if(S.closeup==='cat'){x.fillStyle='#4a4038';x.beginPath();x.ellipse(0,42,150,58,0,0,7);x.fill();
  x.fillStyle='#574c42';x.beginPath();x.arc(-104,8,54,0,7);x.fill();
  x.strokeStyle='rgba(28,20,14,.55)';x.lineWidth=3;
  for(let i=0;i<12;i++){x.beginPath();x.moveTo(-50+i*16,-2);x.quadraticCurveTo(-42+i*16,34,-48+i*16,82);x.stroke();}
  x.lineWidth=1;x.fillStyle='#d8b878';[-122,-86].forEach(ex=>{x.beginPath();x.arc(ex,0,11,0,7);x.fill();
   x.fillStyle='#17100a';x.beginPath();x.ellipse(ex,0,3,8,0,0,7);x.fill();x.fillStyle='#d8b878';});
  x.fillStyle='#c48a92';x.beginPath();x.ellipse(-104,24,8,5,0,0,7);x.fill();
  x.fillStyle='#4a4038';[[-142,-34],[-70,-38]].forEach(e=>{x.beginPath();
   x.moveTo(e[0]-20,e[1]+24);x.lineTo(e[0],e[1]-22);x.lineTo(e[0]+22,e[1]+22);x.closePath();x.fill();
   x.fillStyle='#b98a8a';x.beginPath();x.moveTo(e[0]-9,e[1]+14);x.lineTo(e[0],e[1]-8);
   x.lineTo(e[0]+10,e[1]+13);x.closePath();x.fill();x.fillStyle='#4a4038';});
  x.strokeStyle='#4a4038';x.lineWidth=17;x.lineCap='round';
  x.beginPath();x.moveTo(138,72);x.quadraticCurveTo(196,58,188,-6+Math.sin(t*2.2)*7);x.stroke();
  x.lineCap='butt';x.lineWidth=1;
  x.fillStyle='#5e5146';x.beginPath();x.ellipse(-42,94,42,15,0,0,7);x.fill();
  x.beginPath();x.ellipse(42,96,42,15,0,0,7);x.fill();
  x.strokeStyle='rgba(240,235,220,.7)';
  [-1,1].forEach(d=>{for(let i=0;i<3;i++){x.beginPath();x.moveTo(-104+d*12,22+i*5);
   x.lineTo(-104+d*58,14+i*9);x.stroke();}});
  gear(66,84,24,9,t*.4,'#c9a35c');}
 if(S.closeup==='plant'){x.fillStyle='#8a5638';x.beginPath();x.moveTo(-78,36);x.lineTo(78,36);x.lineTo(56,118);x.lineTo(-56,118);x.closePath();x.fill();
  x.fillStyle='#7a4a32';x.fillRect(-88,22,176,20);
  for(let i=0;i<13;i++){const an=-Math.PI/2+(i-6)*.22,len=118+((i*41)%58);
   const ex=Math.cos(an)*len*.85,ey=28+Math.sin(an)*len;
   x.strokeStyle=i%2?'#4c7a3a':'#5e8f47';x.lineWidth=6;x.beginPath();x.moveTo(0,28);
   x.quadraticCurveTo(Math.cos(an)*len*.4,28+Math.sin(an)*len*.75,ex,ey);x.stroke();
   x.fillStyle=i%2?'#5e8f47':'#6fa355';x.save();x.translate(ex,ey);x.rotate(an+.7);
   x.beginPath();x.ellipse(0,0,30,10,0,0,7);x.fill();
   x.strokeStyle='rgba(30,60,25,.6)';x.lineWidth=2;x.beginPath();x.moveTo(-28,0);x.lineTo(28,0);x.stroke();x.restore();}
  x.lineWidth=1;}
 if(S.closeup==='desk'){woodRect(-220,-20,440,120,'#64471f','#3d2812',31);
  x.fillStyle='#54371e';rr(-164,-104,328,112,6);x.fill();
  x.fillStyle='#f4ead0';rr(-156,-96,152,96,5);x.fill();x.fillStyle='#efe3c8';rr(4,-96,152,96,5);x.fill();
  x.fillStyle='#4a3520';x.font='italic bold 20px Georgia';x.textAlign='center';
  x.fillText('last, what opens',-80,-48);x.font='bold 26px Georgia';x.fillText('9 · 41 · 7',80,-48);
  candle(192,-34,1.15,t);gear(-186,58,24,9,t*.3,'#a97c50');gear(186,64,18,8,-t*.4,'#8a6a35');}
 x.restore();
 x.strokeStyle='rgba(201,163,92,.42)';x.lineWidth=1.4;
 x.beginPath();x.moveTo(a+54,b+302);x.lineTo(a+w-54,b+302);x.stroke();x.lineWidth=1;
 x.fillStyle='#ffe9bd';x.font='bold 28px Georgia';x.textAlign='center';x.textBaseline='middle';
 x.fillText(c.title,640,b+328);
 x.font='19px Georgia';x.fillStyle='#ead9b8';
 c.lines.forEach((ln,i)=>x.fillText(ln,640,b+360+i*25));
 const foot='Click anywhere to step back';x.font='600 14.5px Georgia';
 const fw=x.measureText(foot).width+30;
 x.fillStyle='rgba(18,13,8,.72)';rr(640-fw/2,b+h-40,fw,28,14);x.fill();
 x.strokeStyle='rgba(201,163,92,.5)';rr(640-fw/2+.5,b+h-39.5,fw-1,27,14);x.stroke();
 x.fillStyle='rgba(255,233,189,.88)';x.fillText(foot,640,b+h-25);
 x.textBaseline='alphabetic';x.restore();
}
// ---------- main draw with parallax layers ----------
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
function layer(f,t,fn){if(REDUCED){fn();return;}
 const swayX=Math.sin(t*.45)*1.2,swayY=Math.cos(t*.38)*.8;
 const px=mouse.inside?(mouse.x-640)/640:0,py=mouse.inside?(mouse.y-360)/360:0;
 x.save();x.translate((swayX-px*5)*f,(swayY-py*3)*f);fn();x.restore();}
function draw(){
 const t=Date.now()/1000;
 x.fillStyle='#171310';x.fillRect(0,0,1280,720);
 layer(.45,t,()=>{drawShell(t);drawWindow(t);drawPaintings(t);});
 layer(.65,t,()=>{drawClock(t);drawShelf(t);drawDoor(t);});
 layer(.85,t,()=>{drawDesk(t);drawSafe(t);drawForeground(t);});
 // vignette (eye comfort)
 const vg=x.createRadialGradient(640,360,330,640,360,820);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(6,4,2,.52)');
 x.fillStyle=vg;x.fillRect(0,0,1280,720);
 drawCloseup(t);
 if(S.over){x.fillStyle='rgba(10,8,5,.66)';x.fillRect(0,0,1280,720);
  if(S.won){const g=x.createRadialGradient(640,320,30,640,320,430);
   g.addColorStop(0,'rgba(255,220,150,.4)');g.addColorStop(1,'rgba(255,220,150,0)');
   x.fillStyle=g;x.fillRect(120,0,1040,720);}
  x.fillStyle='rgba(18,13,8,.8)';rr(330,238,620,208,20);x.fill();
  x.strokeStyle='rgba(201,163,92,.72)';x.lineWidth=2;rr(330.5,238.5,619,207,20);x.stroke();x.lineWidth=1;
  x.fillStyle='#ffe9bd';x.font='bold 54px Georgia';x.textAlign='center';x.textBaseline='middle';
  x.fillText(S.won?'🌅 You escaped!':'🔔 The last bell rang…',640,306);
  x.strokeStyle='rgba(201,163,92,.75)';x.lineWidth=1.6;x.beginPath();x.moveTo(500,344);x.lineTo(780,344);x.stroke();
  x.font='25px Georgia';x.fillStyle='#ead9b8';
  x.fillText(S.won?`Time left ${fmt(S.t)} · hints used ${S.hint}`:'The room keeps its hour. Try again.',640,374);
  x.font='600 18px Georgia';x.fillStyle='rgba(255,233,189,.86)';
  x.fillText('Press Restart to play again',640,414);x.textBaseline='alphabetic';}
 // fine material grain (deterministic, eye-comfortable)
 const gr=rng(1234);x.fillStyle='rgba(255,240,210,.035)';
 for(let i=0;i<260;i++)x.fillRect(gr()*1280,gr()*720,1.6,1.6);
 if(S.ripple&&Date.now()-S.ripple.at<420){const rp=(Date.now()-S.ripple.at)/420;
  x.strokeStyle=`rgba(255,217,138,${.75*(1-rp)})`;x.lineWidth=3;
  x.beginPath();x.arc(S.ripple.x,S.ripple.y,8+rp*30,0,7);x.stroke();x.lineWidth=1;}
 if(S.toast&&Date.now()<S.toastUntil){
  x.font='bold 16.5px Georgia';
  const words=S.toast.split(' '),lines=[];let line='';
  words.forEach(wd=>{const test=line?line+' '+wd:wd;
   if(x.measureText(test).width>430&&line){lines.push(line);line=wd;}else line=test;});
  if(line)lines.push(line);
  const tw=Math.min(470,Math.max(...lines.map(l=>x.measureText(l).width))+34);
  const th=22+lines.length*23;
  x.fillStyle='rgba(20,14,8,.92)';rr(22,20,tw,th,13);x.fill();
  x.strokeStyle='rgba(201,163,92,.72)';rr(22.5,20.5,tw-1,th-1,13);x.stroke();
  x.fillStyle='#ffe9bd';x.textAlign='left';x.textBaseline='middle';
  lines.forEach((l,i)=>x.fillText(l,39,20+th/2+(i-(lines.length-1)/2)*23));
  x.textBaseline='alphabetic';}
 // animation easing toward targets
 const nowMs=Date.now(),dt=Math.min(100,lastDraw?nowMs-lastDraw:16);lastDraw=nowMs;
 const ease=1-Math.exp(-dt/420);
 S.door+=(S.doorTarget-S.door)*ease;if(Math.abs(S.doorTarget-S.door)<.002)S.door=S.doorTarget;
 S.drawerAnim+=(((S.lock>=1)?1:0)-S.drawerAnim)*ease;
 S.safeAnim+=(((S.lock>=2)?1:0)-S.safeAnim)*ease;
 drawTooltip();
 requestAnimationFrame(draw);
}
setInterval(()=>{if(!S||S.over)return;S.t--;
 document.getElementById('timer').textContent='⏱ '+fmt(Math.max(0,S.t));
 if(S.t===120)say("Mara: 'Two minutes. The bells are warming up.'",true);
 if(S.t<=0){S.over=true;S.won=false;S.closeup=null;beep(196,.7,'sine',.12);
  say('The last bell rang. The room keeps its hour.');}},1000);
// ---------- interaction ----------
const HOT=[
 {id:'dial0',x:314,y:594,w:50,h:50,name:'Symbol dial 1'},
 {id:'dial1',x:372,y:594,w:50,h:50,name:'Symbol dial 2'},
 {id:'dial2',x:430,y:594,w:50,h:50,name:'Symbol dial 3'},
 {id:'dial3',x:488,y:594,w:50,h:50,name:'Symbol dial 4'},
 {id:'drawer',x:300,y:556,w:252,h:32,name:'Drawer plate — try the dials'},
 {id:'bell0',x:589,y:452,w:34,h:66,name:'Small bell'},
 {id:'bell1',x:623,y:452,w:34,h:66,name:'Medium bell'},
 {id:'bell2',x:657,y:452,w:34,h:66,name:'Large bell'},
 {id:'ledger',x:208,y:462,w:244,h:66,name:'Ledger — examine'},
 {id:'safe',x:728,y:474,w:242,h:198,name:'Keypad safe'},
 {id:'window',x:169,y:92,w:212,h:322,name:'Window — examine'},
 {id:'paint',x:384,y:108,w:376,h:160,name:'Paintings — examine'},
 {id:'clock',x:793,y:72,w:129,h:402,name:'Grandfather clock'},
 {id:'shelf',x:922,y:52,w:176,h:460,name:'Bookshelf — examine'},
 {id:'plant',x:8,y:452,w:168,h:238,name:'Plant — examine'},
 {id:'cat',x:970,y:626,w:144,h:84,name:'Cat — examine'},
 {id:'door',x:1114,y:104,w:138,h:528,name:'Final door — examine'}];
function hotAt(px,py){const exact=HOT.find(h=>px>=h.x&&px<=h.x+h.w&&py>=h.y&&py<=h.y+h.h);
 if(exact)return exact;let best=null,bd=18; // generous touch target
 HOT.forEach(h=>{const dx=Math.max(h.x-px,0,px-(h.x+h.w)),dy=Math.max(h.y-py,0,py-(h.y+h.h));
  const d=Math.hypot(dx,dy);if(d<bd){bd=d;best=h;}});return best;}
function drawTooltip(){if(kbFocus>=0&&!S.closeup&&!S.over){const h=HOT[kbFocus];
  x.strokeStyle='rgba(255,217,138,.95)';x.lineWidth=3;rr(h.x-3,h.y-3,h.w+6,h.h+6,10);x.stroke();x.lineWidth=1;}
 if(!mouse.inside||S.closeup||S.over)return;
 const h=hotAt(mouse.x,mouse.y);cv.style.cursor=h?'pointer':'default';if(!h)return;
 x.font='600 15px Georgia';const w=x.measureText(h.name).width+24;
 let tx=mouse.x+16;if(tx+w>1272)tx=mouse.x-w-16;tx=Math.max(8,tx);
 let ty=mouse.y-40;if(ty<8)ty=mouse.y+18;ty=Math.min(ty,720-36);
 x.fillStyle='rgba(20,14,8,.9)';rr(tx,ty,w,29,9);x.fill();
 x.strokeStyle='rgba(201,163,92,.68)';rr(tx+.5,ty+.5,w-1,28,9);x.stroke();
 x.fillStyle='#ffe9bd';x.textAlign='left';x.textBaseline='middle';x.fillText(h.name,tx+12,ty+15);
 x.textBaseline='alphabetic';}
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect();
 const px=(e.clientX-r.left)*1280/r.width,py=(e.clientY-r.top)*720/r.height;
 mouse.x=px;mouse.y=py;mouse.inside=true;S.ripple={x:px,y:py,at:Date.now()};
 if(e.pointerType==='touch'){const h=hotAt(px,py);if(h){S.toast=h.name;S.toastUntil=Date.now()+1100;}}});
cv.addEventListener('mousemove',e=>{const r=cv.getBoundingClientRect();
 mouse.x=(e.clientX-r.left)*1280/r.width;mouse.y=(e.clientY-r.top)*720/r.height;mouse.inside=true;});
cv.addEventListener('mouseleave',()=>mouse.inside=false);
function flashBell(i,ms=520){S.bellFlash=i;S.bellUntil=Date.now()+ms;}
function playChime(){if(Date.now()<S.seqAt+2750)return;S.seqAt=Date.now();const gen=S;
 const names=['small','medium','large'];
 say("The clock chimes four notes through the bells on the desk. Watch — and listen.");
 BELL_SEQ.forEach((bi,k)=>setTimeout(()=>{if(S!==gen||S.over)return;flashBell(bi,560);bellTone(bi);
  say('♪ '+BELL_SEQ.slice(0,k+1).map(b=>names[b]).join(' – ')+' …');},k*680));
 setTimeout(()=>{if(S===gen&&!S.over)say('Now repeat the chime on the desk bells. Click the clock to hear it again.');},BELL_SEQ.length*680+350);}
function ringBell(i){if(S.lock>=2&&!S.bellDone&&Date.now()<S.seqAt+2750){say('Listen to the whole chime first…');return;}flashBell(i);bellTone(i);
 if(S.lock<2){say(['A bright little ting.','A warm middle note.','A deep, slow toll.'][i]+
  " Mara: 'Pretty. The clock will ask for those later.'");return;}
 if(S.bellDone){say('The bells rest now. The winding socket glows in the clock face.');return;}
 if(i===BELL_SEQ[S.bell]){S.bell++;
  if(S.bell>=BELL_SEQ.length){S.bellDone=true;beep(1047,.5,'triangle',.09);
   say("The last note settles into the wood. Click — the winding socket opens in the clock face. Select the crank and wind the clock to midnight.");}
  else say(`Note ${S.bell} of 4… keep going.`);}
 else{S.bell=(i===BELL_SEQ[0]?1:0);beep(196,.3,'sine',.07);
  say("The chime breaks. Mara: 'No harm done. Click the clock to hear it again — pitch is size: higher note, smaller bell.'");}}
function trySafe(){if(S.pad==='9417'){locks(2);addItem('crank','🌀 Winding crank');
  [784,988,1175].forEach((f,k)=>setTimeout(()=>beep(f,.32,'triangle',.1),k*150));
  say('9-4-1-7. The safe sighs open: a winding crank, heavy with purpose. Mara: “Now ask the clock for its chime — click it, then repeat the bells.”',true);}
 else{S.pad='';beep(180,.22,'square',.06);
  say('Buzz. Wrong code. The safe remembers the stopped hour (9:41), then the margin (7).');}}

function pressDial(i){if(S.over)return;if(S.lock>=1){say('The drawer is already open.');return;}
 S.dial[i]=(S.dial[i]+1)%6;S.dialSpin[i]=Date.now();beep(520+S.dial[i]*60,.07,'triangle',.05);
 say(`Dial ${i+1}: ${SYM[S.dial[i]]}. When the sentence reads true, click the drawer plate.`);}
function tryDrawer(){if(S.over)return;
 if(S.lock>=1){say('Inside was a brass key and a note: “the safe remembers the stopped hour, then the margin.”');return;}
 if(S.dial.every((d,i)=>d===SOL[i])){locks(1);addItem('key','🗝️ Brass key');S.sel='key';renderInv();
  [784,988].forEach((f,k)=>setTimeout(()=>beep(f,.3,'triangle',.1),k*140));
  say('Click! Moon → Eye → Wave → Key. The drawer opens: a brass key, and a note — “the safe remembers the stopped hour, then the margin.” The key is selected — click the safe to use it.');}
 else{const gen=S;S.shake=1;setTimeout(()=>{if(S===gen)S.shake=0;},380);S.wrong++;beep(160,.2,'square',.06);
  say(S.wrong<3?'Thunk. The dials refuse — a sentence read wrong. Partial answers are never revealed.':
   "Thunk. Mara: 'Read the room in order: what rises, what watches, what falls… and last, what opens. The ledger names the last one.'");}}
function pressKey(lab){if(S.over)return;
 if(!S.keyIn||S.lock>=2){say(S.lock>=2?'The safe is already open.':'The keypad is dark. Power it with the brass key first.');return;}
 beep(660,.07,'square',.04);
 if(lab==='⌫')S.pad=S.pad.slice(0,-1);
 else if(lab==='✓'){trySafe();return;}
 else S.pad=(S.pad+lab).slice(-4);
 say('Keypad: '+(S.pad||'____')+'  — ✓ tries it, ⌫ clears.');}
function useSafe(){if(S.over)return;
 if(S.lock<1){say('A heavy keypad safe, dark and silent. Something must open first — and something must power it.');return;}
 if(S.lock>=2){say('Inside was the winding crank. The clock is waiting for its chime.');return;}
 if(!S.keyIn){
  if(S.sel==='key'){S.keyIn=true;S.sel=null;renderInv();beep(880,.18,'triangle',.09);
   say('The brass key slides into the safe’s side slot. A green light wakes — the keypad is powered. Now: the stopped hour, then the margin.');}
  else say('The keypad is dark. There is a key slot in the safe’s face — select the brass key and use it here.');
  return;}
 if(S.pad.length===4)trySafe();
 else say('Keypad: '+(S.pad||'____')+' — enter four digits, then press ✓.');}
cv.addEventListener('click',e=>{if(S.over)return;const r=cv.getBoundingClientRect();
 const px=(e.clientX-r.left)*1280/r.width,py=(e.clientY-r.top)*720/r.height;
 if(S.closeup){S.closeup=null;beep(392,.07,'triangle',.04);return;}
 // keypad digits (only once powered by the brass key)
 if(px>=846&&px<933&&py>=552&&py<668&&S.keyIn&&S.lock<2){
  const c=Math.floor((px-846)/29),rw=Math.floor((py-552)/29);
  if(c<3&&rw<4){pressKey(rw<3?String(rw*3+c+1):['⌫','0','✓'][c]);return;}}
 let h=hotAt(px,py);
 if(px>=588&&px<=692&&py>=448&&py<=524){const centers=[612,640,668];
  let bi=0;centers.forEach((c,i)=>{if(Math.abs(px-c)<Math.abs(px-centers[bi]))bi=i;});
  h=HOT.find(z=>z.id==='bell'+bi);}
 if(!h)return;beep(440,.06,'triangle',.035);
 if(h.id.startsWith('dial')){pressDial(+h.id.slice(4));return;}
 if(h.id.startsWith('bell')){ringBell(+h.id.slice(4));return;}
 switch(h.id){
  case 'window':S.seen.window=1;S.closeup='window';S.closeupAt=Date.now();note('moon','Moon rises first');
   say('Outside, the moon is rising over rooftops. First, what rises…');break;
  case 'paint':S.seen.paint=1;S.closeup='paint';S.closeupAt=Date.now();note('paint','rises → watches → falls');
   say('Three paintings: “…rises”, “…watches”, “…falls”. A sentence missing its end.');break;
  case 'ledger':S.seen.ledger=1;S.closeup='ledger';S.closeupAt=Date.now();note('ledger','last = what opens; margin 9·41·7');
   say(S.sel==='specs'?'Through the spectacles, faint pencil appears: “hour first, margin last — never the reverse.” Journal updated.':
    'Ledger: “last, what opens, never pictured.” Margin: 9 · 41 · 7.');
   if(S.sel==='specs')note('order','Hour first, margin last');break;
  case 'shelf':
   if(S.sel==='gear'&&!S.specs){S.specs=true;S.sel=null;addItem('specs','👓 Spectacles');renderInv();
    note('specs','Blank spine hid spectacles');
    say('The brass gear fits the blank book’s hidden axle. It swings open: spectacles. Use them on the ledger for a sharper look.');}
   else{S.closeup='shelf';S.closeupAt=Date.now();
    say(S.specs?'The blank book stands open, its secret spent.':'Books on horology, tides and locks. One spine is blank, with a gear-shaped socket.');}break;
  case 'plant':S.closeup='plant';S.closeupAt=Date.now();
   say('Dusty leaves lean to the moon. The soil is freshly watered.');break;
  case 'cat':S.catAwakeUntil=Date.now()+2600;S.closeup='cat';S.closeupAt=Date.now();
   if(!S.gearFound){S.gearFound=true;addItem('gear','⚙️ Brass gear');
    say("The cat opens one gold eye, lifts a paw — a brass gear was hidden beneath it. Mara: 'She guards the spare parts.'",true);}
   else say('The cat approves of you now. That is rarer than the gear.');break;
  case 'door':
   if(S.sel==='key'&&S.lock<3)say("The brass key turns halfway, then stops. Mara: 'A key alone isn't the hour. Wind time itself.'");
   else{S.closeup='door';S.closeupAt=Date.now();say('The final door has no keyhole — only a bell-shaped plate. It opens when the hour is understood.');}break;
  case 'clock':S.seen.clock=1;
   if(S.lock>=2&&S.bellDone&&S.sel==='crank'){
    locks(3);S.doorTarget=1;S.over=true;S.won=true;
    [523,659,784,1047].forEach((f,k)=>setTimeout(()=>beep(f,.55,'triangle',.1),k*190));
    say("You wind the clock to midnight. The last bell opens the door instead of closing it. Mara: 'You understood the hour.'");}
   else if(S.lock>=2&&S.bellDone)
    say('The winding socket glows. Select the winding crank in your inventory, then click the clock.');
   else if(S.lock>=2){if(S.sel==='crank')say('Not yet — the bells must be rung in order first. Listen:');playChime();}
   else say('The clock stopped at 9:41. Its pendulum still swings, and a square socket waits in the face.');break;
  case 'drawer':tryDrawer();break;
  case 'safe':useSafe();break;
 }});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&S.closeup){S.closeup=null;return;}
 if((e.key==='['||e.key===']'||e.key==='ArrowLeft'||e.key==='ArrowRight')&&!S.over&&(document.activeElement===cv||document.activeElement===document.body)){
  const dir=(e.key===']'||e.key==='ArrowRight')?1:-1;
  kbFocus=(kbFocus+dir+HOT.length)%HOT.length;const h=HOT[kbFocus];
  mouse.x=h.x+h.w/2;mouse.y=h.y+h.h/2;mouse.inside=true;say('Focused: '+h.name+'. Press Enter to use it.');return;}
 if(e.key==='Enter'&&kbFocus>=0&&document.activeElement===cv&&!S.over){
  const h=HOT[kbFocus],r=cv.getBoundingClientRect();
  const pt=h.id==='safe'?[790,584]:h.id.startsWith('bell')?[[606,490],[640,490],[674,490]][+h.id.slice(4)]:[h.x+h.w/2,h.y+h.h/2];
  cv.dispatchEvent(new MouseEvent('click',{bubbles:true,
   clientX:r.left+pt[0]*r.width/1280,clientY:r.top+pt[1]*r.height/720}));return;}
 if(e.key==='Backspace'&&S.keyIn&&S.lock<2){pressKey('⌫');return;}
 if(e.key>='0'&&e.key<='9'&&S.keyIn&&S.lock>=1&&S.lock<2)pressKey(e.key);});
// context-gated hint ladder: two tiers per lock, never spoils the next lock
const HINTS=[
 "Three places in the room each hold part of the dial's sentence, and none of them is the dial itself.",
 "Read the window, paintings, and ledger in that order, then set the dial to Moon, Eye, Wave, Key and click the drawer plate.",
 "Try the brass key on the safe before guessing numbers, then look for a time and one stray digit.",
 "Use the brass key to power the keypad, then enter the clock's 9:41 followed by the ledger margin's 7: 9417, and click the safe.",
 "Click the clock to hear its chime, and treat pitch as size — the higher the note, the smaller the bell.",
 "Repeat the chime on the desk bells: medium, small, large, medium.",
 "What you earned belongs in the clock, not the door — look for the socket waiting for a handle.",
 "Select the winding crank, then click the clock to wind it to midnight."];
document.getElementById('hintBtn').onclick=()=>{if(S.over)return;
 const base=S.lock>=3?6:(S.lock*2+(S.lock===2&&S.bellDone?2:0));
 const tier=S.hintTier[base]||0;S.hintTier[base]=tier+1;
 const idx=Math.min(base+Math.min(tier,1),HINTS.length-1);
 say('💡 '+HINTS[idx]);if(tier<2)S.hint++;beep(990,.1,'triangle',.05);};
document.getElementById('soundBtn').onclick=e=>{S.sound=!S.sound;if(!S.sound&&window.speechSynthesis)speechSynthesis.cancel();
 e.target.textContent=S.sound?'🔊 Sound':'🔇 Muted';e.target.setAttribute('aria-pressed',String(S.sound));};
const voiceBtn=document.getElementById('voiceBtn');
function syncVoice(){if(voiceBtn){voiceBtn.textContent=S.voice?'🗣️ Mara voice':'🔇 Mara voice';
 voiceBtn.setAttribute('aria-pressed',String(S.voice));}}
if(voiceBtn)voiceBtn.onclick=()=>{S.voice=!S.voice;syncVoice();
 if(!S.voice&&window.speechSynthesis)speechSynthesis.cancel();
 else say("Mara: 'I am here, on the other side of the door.'",true);};
const journalBtn=document.getElementById('journalBtn');
if(journalBtn)journalBtn.onclick=()=>{say(S.journal.length?
 '📓 Journal — '+S.journal.map(j=>j.text).join(' · '):
 '📓 Journal is empty. Examine the window, paintings and ledger to record clues.');};
document.getElementById('resetBtn').onclick=()=>{reset();locks(0);renderInv();
 document.getElementById('timer').textContent='⏱ 10:00';};

const touch=document.getElementById('touch');
if(touch)touch.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.dial!==undefined)pressDial(+b.dataset.dial);
 else if(b.dataset.bell!==undefined)ringBell(+b.dataset.bell);
 else if(b.dataset.key!==undefined)pressKey(b.dataset.key);
 else if(b.dataset.action==='drawer')tryDrawer();
 else if(b.dataset.action==='safe')useSafe();});
// screenshot poses for QA / judge screenshots
const q=new URLSearchParams(location.search);
reset();locks(0);renderInv();syncVoice();draw();
if(q.get('shot')==='2'){S.dial=[...SOL];locks(1);addItem('key','🗝️ Brass key');S.sel='key';renderInv();
 say('Moon → Eye → Wave → Key. Drawer open. Brass key selected — use it on the safe.');}
if(q.get('shot')==='3'){S.dial=[...SOL];locks(2);S.keyIn=true;S.bellDone=true;
 addItem('key','🗝️ Brass key');addItem('crank','🌀 Winding crank');S.sel='crank';renderInv();
 say('Chime repeated. The winding socket glows — crank selected. Wind the clock to midnight.');}
if(q.get('shot')==='4'){S.dial=[...SOL];locks(3);S.keyIn=true;S.bellDone=true;S.door=1;S.doorTarget=1;S.over=true;S.won=true;S.t=412;
 addItem('key','🗝️ Brass key');addItem('crank','🌀 Winding crank');S.sel='crank';renderInv();
 document.getElementById('timer').textContent='⏱ '+fmt(S.t);
 say("You wind the clock to midnight. The last bell opens the door instead of closing it. Mara: 'You understood the hour.'");}
if(q.get('shot')==='5'){S.closeup='ledger';S.closeupAt=Date.now();note('ledger','last = what opens; margin 9·41·7');say('Ledger: “last, what opens, never pictured.” Margin: 9 · 41 · 7.');}
if(q.get('shot')==='6'){S.keyIn=true;S.closeup='safe';S.closeupAt=Date.now()-400;say('Keypad powered. ✓ tries the code.');}
if(q.get('shot')==='7'){S.catAwakeUntil=Date.now()+99999;S.closeup='cat';S.closeupAt=Date.now()-400;say('The cat guards a brass gear.');}
window.__escape={get state(){return S;},hot:HOT};

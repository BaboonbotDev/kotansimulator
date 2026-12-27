/* ================= v14.1 cinematic layer =================
   Film look on top of the pixel scene: colour grade by time of day, street lamps,
   wet-road reflections, fog, grain, vignette, letterbox, alert flash, location captions.
   Plus the title shot, the prologue cutscene, the radio call portraits and the ending credits. */
const CINE={lb:12,lbT:12,alertT:0,flash:0,cap:null,lastZone:-1,lastDay:-1,grainOx:0,grainOy:0,grainTick:0,pro:null,wave:[],rz:0};
const CINE_FONT='"Chakra Petch","Noto Sans Thai",system-ui,sans-serif';
const LAMPS=[24,96];
function cineHour(){return (S&&S.time!=null?S.time:720)/60;}
function cineNight(h){ // 0 day .. 1 night
 if(h<4.8||h>=20)return 1;if(h>=17.8)return (h-17.8)/2.2;if(h<6.8)return 1-(h-4.8)/2;return 0;}
function cineDusk(h){const a=Math.exp(-Math.pow((h-18.4)/1.1,2)),b=Math.exp(-Math.pow((h-6.1)/1,2));return Math.max(a,b);}
let _grain=null,_vig=null;
function cineGrain(){
 if(_grain)return _grain;
 const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');
 const im=g&&g.createImageData?g.createImageData(96,96):null;
 if(im&&im.data){
  for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255|0;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=Math.random()<.5?60:0;}
  g.putImageData(im,0,0);}
 _grain=c;return c;
}
function cineVignette(w,h){
 if(_vig&&_vig.width===w&&_vig.height===h)return _vig;
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 if(g&&g.createRadialGradient){const r=g.createRadialGradient(w/2,h*.46,Math.min(w,h)*.28,w/2,h*.5,Math.max(w,h)*.72);
  r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,'rgba(0,0,0,.78)');g.fillStyle=r;g.fillRect(0,0,w,h);}
 _vig=c;return c;
}
function cineFill(c,mode,alpha,style,x,y,w,h){
 if(alpha<=.003)return;c.save();c.globalCompositeOperation=mode;c.globalAlpha=alpha;c.fillStyle=style;c.fillRect(x||0,y||0,w==null?c.canvas.width:w,h==null?c.canvas.height:h);c.restore();
}
/* lamp posts are part of the set, drawn before the people */
function cineSet(){
 const h=cineHour(),n=cineNight(h);
 LAMPS.forEach(x=>{
  p10r(x,57,2,34,'#262a33');p10r(x-1,89,4,2,'#1b1e25');p10r(x,57,8,2,'#262a33');
  p10r(x+6,58,5,2,'#30343e');p10r(x+7,60,3,1,n>.15?'#ffe1a0':'#8a8f99');
 });
}
/* after everything is drawn: grade, light, weather, lens */
let OFF=0;
function cineResize(){
 const w=$('sceneWrap'),r=w&&w.getBoundingClientRect?w.getBoundingClientRect():null;
 if(!r||r.width<50||r.height<50)return;
 const H=Math.max(381,Math.min(640,Math.round(360*r.height/r.width)));
 if(cv.height!==H){cv.height=H;ctx.imageSmoothingEnabled=false;_vig=null;}
 OFF=cv.height-381;
}
window.addEventListener('resize',cineResize);
/* sky above the set, for tall phones */
function cineSkyTop(){
 if(OFF<=0)return;const h=cineHour(),night=h<6||h>=19,dawn=(h>=5&&h<8)||(h>=17&&h<19);
 const top=night?'#172040':dawn?'#ef7b62':'#62b7dc';
 if(ctx.createLinearGradient){const g=ctx.createLinearGradient(0,0,0,OFF+2);g.addColorStop(0,shd(top,-.45));g.addColorStop(1,top);ctx.fillStyle=g;}else ctx.fillStyle=top;
 ctx.fillRect(0,0,cv.width,OFF+2);
 if(night){for(let i=0;i<34;i++){const x=(i*73)%360,y=(i*41)%Math.max(1,OFF),tw=Math.sin(anim*2+i)>.6?.9:.45;ctx.fillStyle='rgba(235,235,255,'+tw+')';ctx.fillRect(x,y,i%5?1:2,i%5?1:2);}}
}
function cineGrade(){
 const c=ctx,W=cv.width,H=cv.height,h=cineHour(),n=cineNight(h),d=cineDusk(h),rain=!!S.rain;
 // 1. grade: pull saturation down, then tint by time of day
 cineFill(c,'saturation',.22+.28*n+(rain?.15:0),'#808080');
 if(c.createLinearGradient){
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2f7c8c');g.addColorStop(1,'#d07a3a');
  cineFill(c,'soft-light',.42*(1-n),g);
 }
 cineFill(c,'multiply',.62*n,'#3b4c8f');
 cineFill(c,'multiply',.32*d,'#ff9a62');
 if(rain)cineFill(c,'multiply',.28,'#7d8a99');
 if(rain&&OFF>0){c.save();c.strokeStyle='rgba(180,205,235,.2)';c.beginPath();for(let i=0;i<30;i++){const x=((i*53+anim*150)%(W+30))-15,y=((i*37+anim*420)%(OFF+30))-30;c.moveTo(x,y);c.lineTo(x-4,y+12);}c.stroke();c.restore();}
}
function cineLights(){ // drawn in set coordinates (translated by OFF)
 const c=ctx,W=cv.width,H=381,h=cineHour(),n=cineNight(h),rain=!!S.rain;
 // 2. wet ground: darker road that mirrors the sky
 if(rain){cineFill(c,'multiply',.3,'#5c6470',0,88*P,W,H-88*P);
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<16;i++){const y=(97+((i*7.3+anim*6)%22))*P,x=((i*53+Math.floor(anim*3)*17)%120)*P;
   c.globalAlpha=.08+.06*Math.sin(anim*4+i);c.fillStyle='#9fb8d6';c.fillRect(x,y,(8+i%5*3)*P,1);}
  c.restore();}
 // 3. fog band at the horizon
 if(c.createLinearGradient){
  const fogA=(rain?.26:.1)+(h>=4.8&&h<8.5?.14:0)+(S.smog?.18:0),fy=60*P,fh=36*P;
  const g=c.createLinearGradient(0,fy,0,fy+fh);const col=n>.5?'70,82,128':'196,204,212';
  g.addColorStop(0,'rgba('+col+',0)');g.addColorStop(.55,'rgba('+col+','+fogA.toFixed(3)+')');g.addColorStop(1,'rgba('+col+',0)');
  c.save();c.fillStyle=g;c.fillRect(0,fy,W,fh);c.restore();
 }
 // 4. street lamps at night: cone, pool, halo, and a streak on wet ground
 if(n>.12&&c.createRadialGradient){
  c.save();c.globalCompositeOperation='lighter';
  LAMPS.forEach((x,i)=>{
   const fl=(i===1&&Math.sin(anim*23)>.93)?.35:1,a=n*fl,hx=(x+8.5)*P,hy=61*P;
   const cone=c.createLinearGradient(0,hy,0,112*P);cone.addColorStop(0,'rgba(255,196,120,'+(.24*a).toFixed(3)+')');cone.addColorStop(1,'rgba(255,170,90,0)');
   c.fillStyle=cone;c.beginPath();c.moveTo(hx-4,hy);c.lineTo(hx+4,hy);c.lineTo(hx+21*P,112*P);c.lineTo(hx-21*P,112*P);c.closePath();c.fill();
   const pool=c.createRadialGradient(hx,104*P,2,hx,104*P,24*P);pool.addColorStop(0,'rgba(255,190,110,'+(.3*a).toFixed(3)+')');pool.addColorStop(1,'rgba(255,190,110,0)');
   c.fillStyle=pool;c.fillRect(hx-24*P,92*P,48*P,24*P);
   const halo=c.createRadialGradient(hx,hy,1,hx,hy,10*P);halo.addColorStop(0,'rgba(255,230,170,'+(.55*a).toFixed(3)+')');halo.addColorStop(1,'rgba(255,200,120,0)');
   c.fillStyle=halo;c.fillRect(hx-10*P,hy-10*P,20*P,20*P);
   if(rain){const st=c.createLinearGradient(0,96*P,0,124*P);st.addColorStop(0,'rgba(255,200,120,'+(.3*a).toFixed(3)+')');st.addColorStop(1,'rgba(255,200,120,0)');
    c.fillStyle=st;for(let k=-2;k<=2;k++)c.fillRect(hx+k*5-2+Math.sin(anim*3+k)*2,96*P,3,28*P);}
  });
  c.restore();
 }
 if(CINE.alertT>0){
  const t=1.6-CINE.alertT,s=Math.min(1,t*7),y=(113-33)*P-Math.max(0,.15-t)*60;
  c.save();c.textAlign='center';c.font='900 '+Math.round(44*s)+'px '+CINE_FONT;c.lineWidth=6;c.strokeStyle='#fff6e8';
  c.strokeText('!',PX*P,y);c.fillStyle='#e5302a';c.fillText('!',PX*P,y);c.restore();
 }
}
function cineLens(){
 const c=ctx,W=cv.width,H=cv.height,n=cineNight(cineHour());
 // 5. danger: red pulse while the officer is around, and the alert flash
 if(S.inspector)cineFill(c,'multiply',.18+.12*Math.sin(anim*9),'#ff3b30');
 if(CINE.flash>0)cineFill(c,'lighter',CINE.flash*.45,'#ff2a1a');
 // 6. lens: vignette and grain
 c.save();c.globalAlpha=.75+.25*n;c.drawImage(cineVignette(W,H),0,0);c.restore();
 if(++CINE.grainTick%2===0){CINE.grainOx=Math.random()*96|0;CINE.grainOy=Math.random()*96|0;}
 const gr=cineGrain();
 if(c.createPattern){const pat=c.createPattern(gr,'repeat');if(pat){c.save();c.globalCompositeOperation='overlay';c.globalAlpha=.5;c.translate(-CINE.grainOx,-CINE.grainOy);c.fillStyle=pat;c.fillRect(0,0,W+96,H+96);c.restore();}}
 // 7. location caption (new place or new day), typed on
 if(S.zone!==CINE.lastZone||S.day!==CINE.lastDay){
  if(!paused||CINE.lastZone<0){const hh=Math.floor(S.time/60),mm=Math.floor(S.time%60);
   CINE.cap={a:tx(ZONES[S.zone].name).toUpperCase(),b:L('วันที่ ','DAY ')+S.day+' · '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0'),t:0};}
  CINE.lastZone=S.zone;CINE.lastDay=S.day;
 }
 if(CINE.cap){const cp=CINE.cap,fade=cp.t<3.2?1:Math.max(0,1-(cp.t-3.2)/.8);
  if(fade<=0)CINE.cap=null;else{
   const k=Math.floor(cp.t*22),a=Array.from(cp.a),b=Array.from(cp.b);
   c.save();c.globalAlpha=fade;c.textAlign='left';c.fillStyle='#f2e6cc';c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=4;
   c.font='600 15px '+CINE_FONT;c.fillText(a.slice(0,k).join(''),14,H-CINE.lb-30);
   c.font='500 11px '+CINE_FONT;c.fillStyle='#e9a23b';c.fillText(b.slice(0,Math.max(0,k-a.length)).join(''),14,H-CINE.lb-14);
   c.restore();}}
 // 8. letterbox
 c.save();c.fillStyle='#000';c.fillRect(0,0,W,Math.round(CINE.lb));c.fillRect(0,H-Math.round(CINE.lb),W,Math.round(CINE.lb));c.restore();
}
function cineTick(dt){
 CINE.lbT=(CINE.alertT>0||chase)?38:12;
 CINE.lb+=(CINE.lbT-CINE.lb)*Math.min(1,dt*5);
 if(CINE.alertT>0)CINE.alertT=Math.max(0,CINE.alertT-dt);
 if(CINE.flash>0)CINE.flash=Math.max(0,CINE.flash-dt*1.6);
 if(CINE.cap)CINE.cap.t+=dt;
 if(CINE.pro)proTick(dt);
 if($('mChoice').classList.contains('radio')&&$('mChoice').classList.contains('show'))drawRadio();
 if($('mEnd').classList.contains('show')||$('mPro').classList.contains('show'))drawProArt();
}
function cineAlert(){CINE.alertT=1.6;CINE.flash=1;}
spawnInspector=(o=>function(){const r=o.apply(this,arguments);cineAlert();return r;})(spawnInspector);

/* ---------- shared silhouettes ---------- */
function silSkyline(t,W,base,col,seed,lit,time){
 t.fillStyle=col;let x=0,i=0;
 while(x<W){const w=18+((seed*(i+3)*37)%26),h=30+((seed*(i+7)*53)%70);t.fillRect(x,base-h,w,h);
  if(lit){for(let wy=base-h+6;wy<base-4;wy+=8)for(let wx=x+3;wx<x+w-3;wx+=6){const on=((wx*7+wy*13+seed)%11)<3;if(!on)continue;
   const fl=(Math.sin(time*.7+wx+wy)>.97)?.3:1;t.fillStyle='rgba(255,196,110,'+(.55*fl)+')';t.fillRect(wx,wy,2,3);}t.fillStyle=col;}
  x+=w+2;i++;}
}
function silHero(t,x,y,s,col,rim){ // seated, knees up, hood down; (x,y)=feet
 const R=(a,b,w,h,c)=>{t.fillStyle=c;t.fillRect(x+a*s,y+b*s,w*s,h*s)};
 R(-9,-4,20,4,col);R(-7,-14,14,11,col);R(-8,-26,13,14,col);R(-6,-34,10,9,col);R(-5,-36,8,3,col);R(4,-18,6,10,col);
 if(rim){R(4,-34,1,8,rim);R(5,-26,1,9,rim);R(10,-18,1,10,rim);R(7,-14,1,10,rim);}
}
function silCat(t,x,y,s,col,eyes,tt){
 const R=(a,b,w,h,c)=>{t.fillStyle=c;t.fillRect(x+a*s,y+b*s,w*s,h*s)};
 R(-4,-7,8,7,col);R(-3,-12,6,5,col);R(-3,-14,2,2,col);R(1,-14,2,2,col);
 const sw=Math.round(Math.sin(tt*2)*1.5);R(4,-3,3,2,col);R(6+sw,-6,2,3,col);
 if(eyes&&Math.sin(tt*.9)<.96){R(-2,-10,1,1,eyes);R(1,-10,1,1,eyes);}
}

/* ---------- title shot: under the skywalk, rain, one lamp ---------- */
function cineTitle(tt){
 const c=$('titleArt');if(!c)return;const t=c.getContext('2d');if(!t)return;const W=c.width,H=c.height;
 t.imageSmoothingEnabled=false;
 if(t.createLinearGradient){const g=t.createLinearGradient(0,0,0,H);g.addColorStop(0,'#070a14');g.addColorStop(.6,'#1a2236');g.addColorStop(1,'#0b0d12');t.fillStyle=g;}else t.fillStyle='#0b0d12';
 t.fillRect(0,0,W,H);
 silSkyline(t,W,150,'#141b2b',5,true,tt);silSkyline(t,W,158,'#0d121c',9,true,tt+3);
 // skywalk deck and pillars
 t.fillStyle='#07090e';t.fillRect(0,44,W,16);t.fillRect(0,40,W,3);for(let x=6;x<W;x+=14)t.fillRect(x,36,2,5);
 t.fillRect(40,60,12,120);t.fillRect(300,60,12,120);
 t.fillStyle='rgba(255,200,120,.08)';t.fillRect(0,58,W,2);
 // ground and wet reflections
 t.fillStyle='#0a0c11';t.fillRect(0,178,W,H-178);
 const lx=262,ly=88;
 t.fillStyle='#07090e';t.fillRect(lx-1,ly,3,92);t.fillRect(lx-14,ly-2,16,3);t.fillStyle='#ffe2a6';t.fillRect(lx-14,ly+1,7,2);
 if(t.createRadialGradient){
  t.save();t.globalCompositeOperation='lighter';
  const cone=t.createLinearGradient(0,ly,0,182);cone.addColorStop(0,'rgba(255,190,110,.28)');cone.addColorStop(1,'rgba(255,170,90,0)');
  t.fillStyle=cone;t.beginPath();t.moveTo(lx-13,ly+2);t.lineTo(lx-6,ly+2);t.lineTo(lx+30,182);t.lineTo(lx-80,182);t.closePath();t.fill();
  const pool=t.createRadialGradient(lx-22,184,2,lx-22,184,70);pool.addColorStop(0,'rgba(255,186,100,.32)');pool.addColorStop(1,'rgba(255,186,100,0)');t.fillStyle=pool;t.fillRect(lx-100,168,160,40);
  const st=t.createLinearGradient(0,182,0,H);st.addColorStop(0,'rgba(255,200,120,.35)');st.addColorStop(1,'rgba(255,200,120,0)');t.fillStyle=st;
  for(let k=-2;k<=2;k++)t.fillRect(lx-10+k*4+Math.sin(tt*3+k)*1.5,182,2,H-182);
  t.restore();
 }
 // the two of them
 silHero(t,205,180,2,'#050608','#e0a454');silCat(t,236,180,2,'#050608','#ffd15a',tt);
 // rain
 t.save();t.strokeStyle='rgba(170,200,235,.22)';t.lineWidth=1;t.beginPath();
 for(let i=0;i<70;i++){const x=((i*41+tt*160)%(W+40))-20,y=((i*67+tt*420)%(H+30))-30;t.moveTo(x,y);t.lineTo(x-4,y+12);}t.stroke();t.restore();
 // lens
 t.save();t.globalAlpha=.9;t.drawImage(cineVignette(W,H),0,0);t.restore();
 if(t.createPattern){const pat=t.createPattern(cineGrain(),'repeat');if(pat){t.save();t.globalCompositeOperation='overlay';t.globalAlpha=.55;t.translate(-(Math.random()*96|0),-(Math.random()*96|0));t.fillStyle=pat;t.fillRect(0,0,W+96,H+96);t.restore();}}
 t.fillStyle='#000';t.fillRect(0,0,W,14);t.fillRect(0,H-14,W,14);
}

/* ---------- prologue as a cutscene ---------- */
const PRO_CREDITS=[
 null,
 {th:'สตูดิโอกล่องกระดาษ เสนอ',en:'A CARDBOARD BOX PRODUCTION'},
 {th:'นำแสดงโดย คุณ ในบท เสี่ยหมู',en:'STARRING YOU AS BOSS MOO'},
 {th:'ร่วมด้วย นายใหญ่ย้อย',en:'WITH BIG BOSS YOI'},
 {th:'และ เจ้าสตางค์ รับบทเป็น ตัวเอง',en:'AND SATANG AS HERSELF'},
 {th:'ขอทาน SIMULATOR',en:'BEGGAR SIMULATOR'}
];
function showPro(i){
 proIdx=i;const full=tx(PROLOGUE[i]);
 CINE.pro={i,full:Array.from(full),shown:0,t:0};
 $('proText').textContent='';
 const cr=PRO_CREDITS[i];$('proCredit').textContent=cr?tx(cr):'';$('proCredit').classList.remove('on');
 $('btnPro').textContent=i>=PROLOGUE.length-1?L('เริ่มเรื่อง ▶','Begin ▶'):L('ต่อไป ▶','Next ▶');
}
function proTick(dt){
 const p=CINE.pro;p.t+=dt;
 if(p.t>.5)$('proCredit').classList.add('on');
 if(p.shown<p.full.length){p.shown=Math.min(p.full.length,p.shown+dt*38);$('proText').textContent=p.full.slice(0,Math.floor(p.shown)).join('');}
}
function proTyping(){return CINE.pro&&CINE.pro.shown<CINE.pro.full.length;}
function proFinishType(){const p=CINE.pro;p.shown=p.full.length;$('proText').textContent=p.full.join('');$('proCredit').classList.add('on');}
function drawProArt(){
 const isEnd=$('mEnd').classList.contains('show'),c=$(isEnd?'endArt':'proArt');if(!c)return;const t=c.getContext('2d');if(!t)return;const W=c.width,H=c.height,tt=anim;
 const scene=isEnd?'end':(CINE.pro?CINE.pro.i:0);
 t.fillStyle='#050608';t.fillRect(0,0,W,H);
 if(scene===0){ // film leader
  t.save();t.strokeStyle='rgba(230,220,200,.5)';t.lineWidth=2;t.beginPath();t.arc(W/2,H/2,48,0,Math.PI*2);t.stroke();
  t.beginPath();t.arc(W/2,H/2,38,0,Math.PI*2);t.stroke();t.beginPath();t.moveTo(0,H/2);t.lineTo(W,H/2);t.moveTo(W/2,0);t.lineTo(W/2,H);t.stroke();
  t.fillStyle='rgba(230,220,200,.12)';t.beginPath();t.moveTo(W/2,H/2);t.arc(W/2,H/2,48,-Math.PI/2,-Math.PI/2+(tt*2%(Math.PI*2)));t.closePath();t.fill();
  t.fillStyle='#e8dcc4';t.font='700 40px '+CINE_FONT;t.textAlign='center';t.textBaseline='middle';t.fillText(String(3-Math.floor(tt%3)),W/2,H/2+2);t.restore();
 }else if(scene===1){ // the mansion
  silSkyline(t,W,170,'#0e1320',3,false,tt);
  t.fillStyle='#090b10';t.fillRect(70,80,220,92);t.fillRect(150,50,60,32);t.fillRect(60,74,240,8);
  for(let x=86;x<280;x+=24)for(let y=92;y<160;y+=26){t.fillStyle='rgba(255,200,110,'+(.55+.2*Math.sin(tt+x))+')';t.fillRect(x,y,10,14);}
  t.fillStyle='#0b0d12';t.fillRect(0,172,W,H-172);t.fillStyle='#14161c';t.fillRect(110,160,70,12);t.fillRect(122,152,40,10);
  t.fillStyle='#ffe2a0';t.fillRect(176,163,4,3);
 }else if(scene===2){ // money rain over a briefcase
  for(let i=0;i<26;i++){const x=(i*97+i*i*13)%W,y=((i*71+(i%5)*37+tt*(40+i%4*9))%(H+20))-20;t.save();t.translate(x,y);t.rotate(Math.sin(tt*2+i)*.6);t.fillStyle=i%3?'#4f6a43':'#6b7f4a';t.fillRect(-8,-4,16,8);t.fillStyle='rgba(255,255,255,.15)';t.fillRect(-3,-2,6,4);t.restore();}
  t.fillStyle='#0c0d10';t.fillRect(130,120,100,62);t.fillRect(160,110,40,12);t.fillStyle='#c79a3c';t.fillRect(176,146,8,6);
 }else if(scene===3){ // a giant shadow and a stamp
  t.fillStyle='#0d0f14';t.fillRect(0,0,W,H);
  t.fillStyle='#000';t.beginPath();t.ellipse(W/2,70,46,52,0,0,Math.PI*2);t.fill();t.fillRect(W/2-110,110,220,H);
  t.fillStyle='rgba(255,255,255,.06)';t.fillRect(W/2-24,58,48,4);
  const s=Math.min(1,Math.max(0,(CINE.pro?CINE.pro.t:0)-.6)*6);
  if(s>0){t.save();t.translate(W/2,H/2+20);t.rotate(-.18);t.scale(2-s,2-s);t.globalAlpha=s;t.strokeStyle='#e5302a';t.lineWidth=4;t.strokeRect(-92,-26,184,52);
   t.fillStyle='#e5302a';t.font='800 30px '+CINE_FONT;t.textAlign='center';t.textBaseline='middle';t.fillText(L('ยึดทรัพย์','SEIZED'),0,2);t.restore();}
 }else if(scene===4){ // under the skywalk in the rain
  t.fillStyle='#070910';t.fillRect(0,30,W,18);for(let x=0;x<W;x+=60)t.fillRect(x+20,48,10,130);
  t.fillStyle='#0b0d12';t.fillRect(0,170,W,H-170);
  silHero(t,170,176,2,'#030405','#9fb2c9');
  t.save();t.strokeStyle='rgba(170,200,235,.25)';t.beginPath();for(let i=0;i<60;i++){const x=((i*41+tt*150)%(W+40))-20,y=((i*67+tt*400)%(H+30))-30;t.moveTo(x,y);t.lineTo(x-4,y+12);}t.stroke();t.restore();
 }else if(scene===5){ // cat under a lamp
  if(t.createRadialGradient){const g=t.createRadialGradient(W/2,40,4,W/2,150,150);g.addColorStop(0,'rgba(255,196,120,.32)');g.addColorStop(1,'rgba(0,0,0,0)');t.fillStyle=g;t.fillRect(0,0,W,H);}
  t.fillStyle='#0a0b0f';t.fillRect(0,176,W,H-176);silCat(t,W/2,176,5,'#040405','#ffd15a',tt);
 }else{ // ending: dawn over the city
  if(t.createLinearGradient){const g=t.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1a2440');g.addColorStop(.7,'#c46a4a');g.addColorStop(1,'#e8a65a');t.fillStyle=g;t.fillRect(0,0,W,H);}
  t.fillStyle='rgba(255,226,160,.9)';t.beginPath();t.arc(W*.7,92,22,0,Math.PI*2);t.fill();
  silSkyline(t,W,190,'#1a1420',7,false,tt);t.fillStyle='#120e16';t.fillRect(0,188,W,H-188);
  silHero(t,150,190,2,'#0a080c',null);silCat(t,178,190,2,'#0a080c',null,tt);
 }
 t.save();t.globalAlpha=.9;t.drawImage(cineVignette(W,H),0,0);t.restore();
 if(t.createPattern){const pat=t.createPattern(cineGrain(),'repeat');if(pat){t.save();t.globalCompositeOperation='overlay';t.globalAlpha=.6;t.translate(-(Math.random()*96|0),-(Math.random()*96|0));t.fillStyle=pat;t.fillRect(0,0,W+96,H+96);t.restore();}}
}

/* ---------- radio call: Satang and you, amber monitor portraits ---------- */
const AMB=['#140c02','#4a2e06','#93600f','#e39a1c','#ffd58a'];
function drawPortrait(id,who,talk){
 const c=$(id);if(!c)return;const t=c.getContext('2d');if(!t)return;const s=3;
 const R=(x,y,w,h,k)=>{t.fillStyle=AMB[k];t.fillRect(x*s,y*s,w*s,h*s)};
 R(0,0,32,32,0);
 if(who==='cat'){
  R(6,8,20,18,2);R(5,4,6,7,2);R(21,4,6,7,2);R(7,6,3,4,1);R(22,6,3,4,1);
  R(8,12,16,13,3);R(10,10,3,3,3);R(19,10,3,3,3);
  const blink=Math.sin(anim*1.3)>.95;
  if(!blink){R(10,15,4,3,4);R(18,15,4,3,4);R(11,15,2,3,0);R(19,15,2,3,0);}else{R(10,17,4,1,1);R(18,17,4,1,1);}
  R(15,19,2,1,1);R(13,21,6,1,1);if(talk)R(14,22,4,2,0);
  R(3,19,6,1,4);R(23,19,6,1,4);R(3,21,6,1,4);R(23,21,6,1,4);
 }else{
  R(7,5,18,6,1);R(8,9,16,16,2);R(9,11,14,12,3);R(8,6,16,4,1);
  R(11,14,4,2,4);R(18,14,4,2,4);R(12,14,2,2,0);R(19,14,2,2,0);
  R(10,12,5,1,1);R(17,12,5,1,1);R(15,16,2,3,2);R(9,20,14,5,1);R(12,21,8,1,0);
  R(6,25,20,7,1);R(13,25,6,4,2);
 }
 for(let y=0;y<96;y+=3){t.fillStyle='rgba(0,0,0,.28)';t.fillRect(0,y,96,1);}
}
function drawRadio(){
 const talk=Math.sin(anim*14)>0;drawPortrait('radioCat','cat',talk);drawPortrait('radioMe','me',false);
 const c=$('radioWave');if(!c)return;const t=c.getContext('2d');if(!t)return;
 t.fillStyle=AMB[0];t.fillRect(0,0,c.width,c.height);
 for(let i=0;i<24;i++){const v=Math.abs(Math.sin(anim*9+i*.7)*Math.sin(anim*3.1+i*1.3));const h=2+v*(c.height-6);
  t.fillStyle=AMB[i%5===0?4:3];t.fillRect(3+i*5,(c.height-h)/2,3,h);}
}

/* ---------- ending credits ---------- */
function creditsHTML(){
 const friends=Object.entries(S.regs||{}).filter(([,v])=>v>=FRIEND_AT).map(([k])=>tx(regDef(k).name));
 const row=(a,b)=>'<div class="crRow"><span>'+a+'</span><span>'+b+'</span></div>';
 let h='<div class="crHead">'+L('— จบ —','— THE END —')+'</div>';
 h+=row(L('เสี่ยหมู','Boss Moo'),L('คุณ','You'));
 h+=row(L('เจ้าสตางค์','Satang'),L('ตัวเอง','Herself'));
 friends.forEach(f=>{h+=row(L('ขาประจำ','Regular'),f);});
 h+=row(L('ผู้ใจบุญ','Kind strangers'),L('ทุกคนที่ผ่านมา','Everyone who passed by'));
 h+=row(L('เทศกิจ','Officers'),L('เรื่องสมมติทั้งหมด','All fictional'));
 h+='<div class="crGap"></div><div class="crRowC">'+L('ถ่ายทำที่ กรุงเทพฯ ในจินตนาการ','Filmed in an imagined Bangkok')+'</div>';
 h+='<div class="crRowC">'+L('รอดมาได้ ','Survived ')+S.day+L(' วัน',' days')+' · '+fmt(S.total)+'</div>';
 h+='<div class="crGap"></div><div class="crRowC">'+L('สตูดิโอกล่องกระดาษ','A Cardboard Box Production')+'</div>';
 h+='<div class="crRowC small">'+L('เรื่องนี้เป็นเรื่องแต่ง ตัวละครและเหตุการณ์ทั้งหมดเป็นเรื่องสมมติ','A work of fiction. All characters and events are imaginary.')+'</div>';
 return '<div class="credits"><div class="crRoll">'+h+'</div></div>';
}
endGame=(o=>function(key,win,titleHTML,bodyHTML){o(key,win,titleHTML,bodyHTML);const b=$('endBody');if(b&&S)b.insertAdjacentHTML('beforeend',creditsHTML());})(endGame);

/* ---------- day debrief grade ---------- */
function dayGrade(){
 const exp=300+40*Math.min(S.day,30),r=(S.earned+(S.cartLast&&hasMile('cart')?S.cartLast:0))/exp;
 let g=r>=1.5?'S':r>=1.1?'A':r>=.75?'B':r>=.4?'C':'D';
 if(S.quest&&S.quest.done&&g!=='S')g={A:'S',B:'A',C:'B',D:'C'}[g];
 return g;
}

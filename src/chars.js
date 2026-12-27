/* ================= v14.2 characters =================
   Grown-up proportions (about six heads tall), side-on walk cycles, muted film palette,
   light from the left and a cool shadow side. Drawn straight in canvas pixels (U=2) so
   edges stay crisp; no scaling transform. */
const U=2;
function shd(hex,k){ // k<0 darker, k>0 lighter
 const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
 if(k<0){r*=1+k;g*=1+k;b*=1+k*0.85;}else{r+=(255-r)*k;g+=(255-g)*k;b+=(255-b)*k*.9;}
 return '#'+((1<<24)|(Math.round(r)<<16)|(Math.round(g)<<8)|Math.round(b)).toString(16).slice(1);
}
/* a tiny pen: rects in units, mirrored by facing */
function pen(ox,oy,f){
 return (x,y,w,h,c)=>{ctx.fillStyle=c;const X=f>0?ox+x*U:ox-(x+w)*U;ctx.fillRect(Math.round(X),Math.round(oy+y*U),w*U,h*U);};
}
const MUTED={
 aunty:['#b0566e','#8f6aa8','#c27a4f','#5f8a7a','#a8875a'],
 student:['#e8e4d6'],
 office:['#9fb6c9','#c9c4b6','#a7b39a','#b9a7b5'],
 vendor:['#c4743c','#8a5a3a','#6f7f4a'],
 tourist:['#3f9a9a','#c8b45a','#c86a5a','#6a86b8'],
 teen:['#5e5a8a','#3c3f48','#8a3e4a','#4a6a5a'],
 rich:['#2a2d36','#c8b68a','#3a2f2a'],
 monk:['#d9822b'],
 inspector:['#4a5546']
};
const BOTTOMS=['#2b303b','#3a3530','#46505e','#2f3a34','#5a4e44'];
const HAIRS=['#1c1716','#2e2420','#4a3428','#6b6460','#1a1a22'];
function hashStr(s){let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h);}
function npcLook(n){
 if(n._look)return n._look;
 const w=n.wardrobe||{},h=hashStr((w.top||'')+(w.bottom||'')+(w.hair||'')+n.type+(n.vhue||0));
 const tops=MUTED[n.type]||MUTED.office;
 const look={top:tops[h%tops.length],bottom:BOTTOMS[(h>>3)%BOTTOMS.length],hair:HAIRS[(h>>5)%HAIRS.length],
  skin:n.skin||PB.skin[1],skirt:(n.type==='aunty'||n.type==='student')&&(h>>7)%2===0,hat:!!w.hat,glasses:!!w.glasses,bag:!!w.bag,
  accent:['#c9a04a','#9a3b3b','#3b5a9a','#2f6a4a'][(h>>9)%4]};
 if(n.type==='rich'){look.bottom=look.top==='#c8b68a'?'#b5a378':look.top;look.glasses=true;}
 if(n.type==='inspector'){look.bottom='#3a4438';}
 if(n.type==='monk'){look.hair=null;}
 n._look=look;return look;
}
function drawNpcBody(n){
 const L0=npcLook(n),walk=n.state==='walk';
 const towardPlayer=(n.state==='give'||n.state==='bless');
 const f=towardPlayer?(n.x<PX?1:-1):(n.dir>=0?1:-1);
 const ox=Math.round(n.x*P),oy=111*P;
 const R=pen(ox,oy,f);
 const ph=(n.frame||0)%6,sw=walk?[2,1,0,-2,-1,0][Math.floor(ph)]:0,bob=walk?[0,-1,0,0,-1,0][Math.floor(ph)]:0;
 const top=L0.top,topS=shd(top,-.32),topL=shd(top,.18),bot=L0.bottom,botS=shd(bot,-.35),skin=L0.skin,skinS=shd(skin,-.25);
 // ground shadow
 ctx.fillStyle='rgba(0,0,0,.32)';ctx.fillRect(ox-12,oy-2,24,4);
 const y0=bob;
 const t=n.type;
 // legs (back leg first, darker)
 if(t==='monk'){
  R(-5,-20+y0,10,19,shd('#d9822b',-.15));R(-5,-20+y0,2,19,shd('#d9822b',-.4));
  R(-3+sw*.5,-2,4,2,'#5a3a2a');R(1-sw*.5,-2,4,2,'#3a2a1e');
 }else if(L0.skirt){
  R(-2-sw,-8+y0,2,7,skinS);R(1+sw,-8+y0,2,7,skin);
  R(-3-sw,-2,4,2,'#2a2422');R(1+sw,-2,4,2,'#1c1816');
  R(-5,-20+y0,10,13,bot);R(-5,-20+y0,2,13,botS);
 }else{
  const shortsLeg=t==='tourist';
  R(-3-sw,-18+y0,3,17,botS);if(shortsLeg)R(-3-sw,-10+y0,3,9,skinS);
  R(0+sw,-18+y0,3,17,bot);if(shortsLeg)R(0+sw,-10+y0,3,9,skin);
  const shoe=t==='teen'?'#e8e4dc':t==='rich'?'#141414':t==='inspector'?'#111':'#24201e';
  R(-3-sw,-2,5,2,shd(shoe,-.25));R(0+sw,-2,5,2,shoe);
 }
 // back arm
 const armSw=walk?-sw:0;
 R(-4+armSw*.5,-31+y0,2,12,topS);R(-4+armSw*.5,-19+y0,2,3,skinS);
 // backpack / back items
 if(t==='student'||t==='tourist'||(t==='teen'&&L0.bag))R(-8,-31+y0,4,10,shd(L0.accent,-.2));
 // torso
 const torsoTop=-33+y0;
 if(t==='monk'){R(-4,torsoTop,9,14,'#d9822b');R(-4,torsoTop,2,14,'#b0651c');R(2,torsoTop,3,5,skin);R(1,torsoTop+4,4,2,'#e8963a');}
 else{
  R(-4,torsoTop,9,15,top);R(-4,torsoTop,2,15,topS);R(3,torsoTop+1,2,12,topL);
  if(t==='office'){R(3,torsoTop+1,1,9,L0.accent);R(-4,torsoTop+12,9,2,'#1c1c1c');}
  if(t==='vendor'){R(0,torsoTop+4,5,13,'#e6dcc6');R(0,torsoTop+4,1,13,'#c8bca4');}
  if(t==='tourist'){for(let i=0;i<4;i++)R(-2+(i%2)*3,torsoTop+2+i*3,1,1,shd(top,.45));}
  if(t==='rich'){R(2,torsoTop,2,6,'#e8e4dc');R(3,torsoTop+1,1,5,'#7a1e1e');}
  if(t==='inspector'){R(-4,torsoTop+11,9,2,'#1a1a14');R(3,torsoTop+3,1,1,'#d9b24a');R(-4,torsoTop+2,2,3,'#7a6a3a');}
  if(t==='teen'){R(-6,torsoTop-2,3,6,topS);} // hood
 }
 // neck + head
 const hy=torsoTop-9;
 R(0,torsoTop-2,2,2,skinS);
 R(-2,hy,6,8,skin);R(-2,hy,2,8,skinS);R(4,hy+3,1,2,skin);R(3,hy+3,1,1,'#1a1414'); // face, nose, eye
 if(t==='inspector'){R(2,hy+2,2,1,'#1a1414');}
 if(n.state==='give'||n.state==='bless')R(2,hy+6,2,1,shd(skin,-.45));
 // hair / headwear
 if(t==='monk'){R(-2,hy,6,1,shd(skin,.12));}
 else if(t==='inspector'){R(-3,hy-2,8,3,'#3a4438');R(2,hy,5,1,'#1c201a');R(0,hy-1,2,1,'#d9b24a');}
 else{
  const hair=L0.hair;
  if(t==='aunty'){R(-4,hy-2,8,4,hair);R(-4,hy+1,3,5,hair);R(-3,hy-3,6,1,shd(hair,.15));}
  else{R(-3,hy-1,7,3,hair);R(-3,hy+1,2,4,hair);if(t==='teen'||t==='student')R(-3,hy-2,6,1,hair);}
  if(L0.hat&&t!=='rich'){const hc=t==='vendor'?'#5a6a3a':t==='tourist'?'#d8cfae':L0.accent;R(-4,hy-3,8,3,hc);R(3,hy-1,3,1,shd(hc,-.25));}
 }
 if(L0.glasses){R(2,hy+2,3,2,'#121214');}
 // front arm + hand items
 if(n.state==='give'||n.state==='bless'){
  R(1,torsoTop+2,2,7,top);R(2,torsoTop+8,6,2,top);R(8,torsoTop+8,2,2,skin);
  if(n.state==='give')R(9,torsoTop+6,2,2,'#e9c25a');else R(9,torsoTop+5,1,2,'#f3e2a8');
 }else{
  R(1+(-armSw)*.5,torsoTop+2,2,12,topS==top?top:shd(top,-.08));R(1+(-armSw)*.5,torsoTop+13,2,3,skin);
  if(t==='office'||(t==='rich'&&L0.bag))R(1+(-armSw)*.5,torsoTop+16,6,5,'#2a2420');
  else if(t==='aunty'&&L0.bag)R(2,torsoTop+12,4,4,L0.accent);
  else if(t==='teen'){R(2,torsoTop+11,2,3,'#1a1a1e');R(3,torsoTop+11,1,2,'#7fd4ff');}
  else if(t==='monk')R(2,torsoTop+10,4,3,'#2a2420');
  else if(t==='tourist')R(3,torsoTop+4,3,2,'#1c1c1c');
 }
 if(n.guest){ctx.fillStyle='rgba(6,7,10,.8)';ctx.font='600 10px "Chakra Petch",system-ui';ctx.textAlign='center';
  const lb=tx(v5Guest(n).name),w=ctx.measureText(lb).width+10;ctx.fillRect(ox-w/2,oy-104,w,14);ctx.fillStyle='#f0c472';ctx.fillText(lb,ox,oy-93);ctx.textAlign='start';}
}

/* ---------- Boss Moo, seated against the wall, knees up ---------- */
function drawMoo(){
 const ox=PX*P,oy=113*P,R=pen(ox,oy,1),stage=visualStage();
 const coat=['#4f5560','#3f5a72','#3d6655','#8a6a32','#7a5a2a'][Math.min(stage,4)],coatS=shd(coat,-.35),coatL=shd(coat,.15);
 const skin='#c98d62',skinS=shd(skin,-.28),pants='#2c3038';
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(ox-26,oy-3,52,5);
 // cardboard under him
 if(S.up&&S.up.box){R(-14,-2,28,2,'#8a6a42');R(-14,-2,28,1,'#a8865a');}
 // sits on the pavement, front on, knees up, back to the wall
 R(-10,-26,20,22,'rgba(0,0,0,.18)');                      // shadow on the wall behind
 R(-9,-24,18,12,coat);R(-9,-24,3,12,coatS);R(6,-24,3,12,coatL); // torso behind the knees
 if(stage===0){R(-7,-20,2,2,shd(coat,-.5));R(5,-17,2,1,shd(coat,-.5));}
 if(stage>=2){R(-1,-24,2,8,'#e6dcc6');}
 if(stage>=3){R(-1,-22,2,1,'#b33a2a');R(-2,-21,4,4,'#b33a2a');} // tie for the rich years
 R(-10,-6,20,4,shd(pants,-.25));                           // seat
 R(-7,-13,5,11,shd(pants,-.15));R(2,-13,5,11,pants);      // shins
 R(-7,-15,5,3,shd(pants,.12));R(2,-15,5,3,shd(pants,.18)); // knee caps
 R(-8,-2,6,2,'#1c1816');R(2,-2,6,2,'#24201c');R(-8,-2,6,1,'#3a3430');R(2,-2,6,1,'#3a3430');
 if(stage===0){R(-6,-9,2,2,'#5a4632');R(4,-6,2,1,'#5a4632');}  // torn knees
 // neck and head
 const hy=-33;R(-2,-25,4,2,skinS);
 R(-4,hy,8,9,skin);R(-4,hy,2,9,skinS);R(3,hy+3,1,3,shd(skin,.12));
 R(-5,hy+3,1,2,skinS);R(4,hy+3,1,2,skinS);                // ears
 const mood=waiAnim>0?'happy':S.hunger<20?'shock':S.sleep<22?'tired':S.heat>70?'angry':'normal';
 const ink='#1a1414';
 if(mood==='tired'||waiAnim>0){R(-2,hy+4,2,1,ink);R(1,hy+4,2,1,ink);}
 else{R(-2,hy+3,1,2,ink);R(2,hy+3,1,2,ink);if(mood==='angry'){R(-3,hy+2,2,1,ink);R(2,hy+2,2,1,ink);}}
 if(mood==='happy')R(-1,hy+7,3,1,'#7a3a32');else if(mood==='shock')R(-1,hy+6,2,2,'#4a2420');else R(-1,hy+7,2,1,'#6a3a32');
 const hair='#231c1a';
 if(stage<=1){R(-5,hy-2,10,3,hair);R(-5,hy,1,5,hair);R(4,hy,1,4,hair);R(2,hy-3,3,1,hair);R(-3,hy-3,2,1,hair);}
 else if(stage<=2){R(-4,hy-2,8,3,hair);R(-4,hy,1,2,hair);R(3,hy,1,2,hair);}
 else{R(-4,hy-2,8,2,hair);R(-4,hy-1,8,1,shd(hair,.25));R(-4,hy,1,2,hair);} // slick
 if(stage===0){R(-3,hy+6,6,3,'#3a302a');R(-1,hy+7,2,1,shd(skin,-.1));}
 else if(stage===1)R(-3,hy+7,6,2,'#4a3c34');
 if(stage>=4){R(-4,hy+3,3,2,'#14161c');R(1,hy+3,3,2,'#14161c');R(-1,hy+3,2,1,'#14161c');} // dark glasses
 // arms: resting on the knees, or a wai
 if(waiAnim>0){R(-9,-22,3,8,coatS);R(6,-22,3,8,coat);R(-7,-17,5,3,coatS);R(2,-17,5,3,coat);R(-2,-22,4,7,skin);R(-1,-24,2,2,shd(skin,.15));}
 else{R(-10,-22,3,9,coatS);R(7,-22,3,9,coat);R(-9,-15,8,3,coatS);R(1,-15,8,3,coat);R(-2,-15,4,3,skin);R(-2,-15,4,1,shd(skin,.15));}
 // bowl or cup in front
 if(S.up&&S.up.cup){R(10,-5,4,5,'#c9a04a');R(10,-5,4,1,'#e9c870');}
 else{R(10,-3,7,3,'#8a8a86');R(10,-3,7,1,'#b8b8b2');R(11,-3,5,1,'#5a5a56');}
 if(S.up&&S.up.sign){R(-22,-22,9,7,'#b89a6a');R(-21,-21,7,1,'#2a2420');R(-21,-19,5,1,'#2a2420');R(-18,-15,1,13,'#5a4632');}
 // the cat and the dog
 drawSatang(Math.round((PX-13)*P),Math.round(108.5*P));
 if(S.dog)drawDog(Math.round((PX+16.5)*P),Math.round(108.5*P));
 if(waiAnim>0){const pulse=.55+.45*Math.sin(anim*10);ctx.save();ctx.globalAlpha=.35+.35*pulse;ctx.fillStyle='#ffe2a0';ctx.fillRect(ox-12,oy-56,2,2);ctx.fillRect(ox+12,oy-52,2,2);ctx.restore();}
}
/* Satang: orange tabby, sitting, tail curling, ears and blinks */
function drawSatang(cx,cy){
 const R=pen(cx,cy,1),o='#d9782c',oS='#a85a1e',oL='#f0a058',w='#f3e6cf',ink='#1a1210';
 ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(cx-10,cy-1,22,3);
 const tw=Math.round(Math.sin(anim*1.8)*1.5);
 R(4,-3,5,2,o);R(8,-6+tw,2,4,o);R(8,-6+tw,2,1,oS);           // tail
 R(-4,-9,9,9,o);R(-4,-9,2,9,oS);R(1,-7,3,6,w);R(-2,-6,1,4,oS);R(2,-8,1,1,oS); // body + chest + stripes
 R(-3,-1,3,1,w);R(1,-1,3,1,w);                                // paws
 R(-3,-15,8,7,o);R(-3,-15,2,7,oS);R(-2,-12,1,1,oS);           // head
 const ear=Math.sin(anim*.7)>.92?1:0;
 R(-3,-17+ear,2,2,o);R(3,-17,2,2,o);R(3,-16,1,1,'#f3b0a0');
 const blink=Math.sin(anim*1.3)>.96;
 if(blink){R(-1,-12,2,1,ink);R(2,-12,2,1,ink);}else{R(-1,-13,1,2,'#c9d84a');R(2,-13,1,2,'#c9d84a');R(-1,-12,1,1,ink);R(2,-12,1,1,ink);}
 R(1,-10,1,1,'#e8907a');R(-1,-9,4,1,w);
 R(-3,-15,8,1,oL);
}
function drawDog(cx,cy){
 const R=pen(cx,cy,-1),c='#c9bfa8',cS='#9a907a',ink='#1a1210';
 ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(cx-12,cy-1,24,3);
 const wag=Math.round(Math.sin(anim*9)*1);
 R(5,-8+wag,2,4,c);R(-5,-9,11,7,c);R(-5,-9,11,2,shd(c,.12));R(-5,-3,2,3,cS);R(3,-3,2,3,c);
 R(-9,-14,7,7,c);R(-10,-12,2,4,'#5a4636');R(-4,-15,2,4,'#5a4636');R(-11,-10,2,2,c);R(-12,-10,1,1,ink);R(-7,-12,1,1,ink);
}
drawPlayer=function(){drawMoo();};
drawPerson=(o=>function(n){
 drawNpcBody(n);
 if(n.reg&&!n.guest){const r=regDef(n.reg),known=(S.regs[n.reg]||0)>=1;
  if(r&&known){const fr=(S.regs[n.reg]||0)>=FRIEND_AT;
   ctx.font='600 10px "Chakra Petch",system-ui';ctx.textAlign='center';
   const label=(fr?'◆ ':'')+tx(r.name),w=ctx.measureText(label).width+10;
   ctx.fillStyle='rgba(6,7,10,.78)';ctx.fillRect(n.x*P-w/2,74*P-11,w,13);ctx.fillStyle=fr?'#9fe0a0':'#efe4cc';ctx.fillText(label,n.x*P,74*P-1);ctx.textAlign='start';}}
})(drawPerson);
drawBubble=function(n){
 let t='';if(n.type==='inspector')t='!';else if(n.state==='give')t='฿';else if(n.state==='bless')t='✦';else if(n.type==='office'&&n.state==='walk')t='…';if(!t)return;
 const x=Math.round(n.x*P),y=68*P;ctx.save();
 ctx.fillStyle=n.type==='inspector'?'rgba(120,16,10,.9)':'rgba(6,7,10,.82)';ctx.fillRect(x-9,y,18,16);ctx.fillRect(x-2,y+16,4,3);
 ctx.fillStyle=n.type==='inspector'?'#ffe0d8':'#f0c472';ctx.font='700 12px "Chakra Petch",system-ui';ctx.textAlign='center';ctx.fillText(t,x,y+12);ctx.restore();
};

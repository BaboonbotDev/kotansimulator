/* ===== v14.3: fewer parts early, a fast first beg, fair bad luck, one number, a playtest summary ===== */
const PRO_SEEN_KEY='kotan_pro_seen';
function proSeen(){try{return localStorage.getItem(PRO_SEEN_KEY)==='1';}catch(e){return false;}}
let proReplay=false;
endPro=(o=>function(){
 if(proReplay){proReplay=false;CINE.pro=null;closeModal('mPro');paused=false;return;}
 try{localStorage.setItem(PRO_SEEN_KEY,'1');}catch(e){}
 if(S.day===1)S.skipQuestOnce=true;   // day 1: beg first, the cat's mission comes after the first coin
 o();
})(endPro);
rollQuest=(o=>function(){
 if(S.skipQuestOnce){S.skipQuestOnce=false;S.questPending=true;return;}
 S.questPending=false;o();
})(rollQuest);
function replayPro(){closeAllModals();proReplay=true;showPro(0);openModal('mPro');}

/* 1. one thing at a time: map opens on day 2, the shop on day 3 */
const DOCK_UNLOCK={btnMap:2,btnMore:3};
function dockTick(){
 if(!S)return;
 for(const id in DOCK_UNLOCK){
  const el=$(id);if(!el)continue;
  const open=S.ng||S.day>=DOCK_UNLOCK[id]||(S.ms||0)>0;
  if(el.hidden===open){el.hidden=!open;
   if(open&&!paused&&S.day===DOCK_UNLOCK[id])toast(id==='btnMap'?L('🗺️ เปิดแผนที่ได้แล้ว ลองย้ายไปที่คนเยอะ','🗺️ The map is open now. Try a busier spot'):L('🧺 เปิดร้านของมือสองได้แล้ว','🧺 The second-hand shop is open now'));}
 }
 if(S.questPending&&S.donors>0&&!paused&&!document.querySelector('.modal.show')){S.questPending=false;setTimeout(()=>{if(!paused&&!document.querySelector('.modal.show'))rollQuest();else S.questPending=true;},1200);}
}
setInterval(dockTick,400);

/* food: three plates first, the rest behind one tap */
let foodAll=false;
buildFood=(o=>function(){
 o();if(foodAll)return;
 const el=$('foodList'),cards=[...el.querySelectorAll('.card')];if(cards.length<=3)return;
 cards.slice(3).forEach(c=>c.hidden=true);
 const b=document.createElement('button');b.className='ghostbtn moreFood';
 b.textContent=L('ดูเมนูทั้งหมด (อีก '+(cards.length-3)+' อย่าง)','Show the full menu ('+(cards.length-3)+' more)');
 b.addEventListener('click',()=>{foodAll=true;cards.forEach(c=>c.hidden=false);b.remove();});
 el.appendChild(b);
})(buildFood);

/* 3. bad luck you can live with: no zone disasters in the first week, one every 3 days at most,
   hospital bills capped at 30% of cash, and losses halved in week one */
zoneHazard=(o=>function(){
 if(S.day<=7&&!S.ng)return false;
 if(S.day-(S.lastHaz==null?-9:S.lastHaz)<3)return false;
 const r=o();if(r)S.lastHaz=S.day;return r;
})(zoneHazard);
hospitalize=(o=>function(reason,cost){
 const cap=Math.max(120,Math.floor(Math.max(0,S.money)*.3));
 return o(reason,Math.min(cost,cap));
})(hospitalize);
lossBase=(o=>function(){return Math.floor(o()*(S.day<=7?.5:1));})(lossBase);

/* 4. one number: days until home at today's pace */
function homeEta(){
 const rest=MILES.slice(S.ms||0).reduce((a,m)=>a+m.price,0)-Math.max(0,S.money);
 if(rest<=0)return 0;
 const h=(S.netHist||[]).slice(-5);if(!h.length)return null;
 const pace=h.reduce((a,b)=>a+b,0)/h.length;
 return pace>=20?Math.ceil(rest/pace):null;
}
/* the big number is the next life step: close enough to chase from day 1; the home estimate joins once the pace is real */
function paceNow(){const h=(S.netHist||[]).slice(-5);return h.length?h.reduce((a,b)=>a+b,0)/h.length:0;}
function nextEta(){const m=nextMile();if(!m)return 0;const need=m.price-Math.max(0,S.money);if(need<=0)return 0;const p=paceNow();return p>=10?Math.ceil(need/p):null;}
function showEta(cart){
 S.netHist=(S.netHist||[]).concat([S.earned-S.spent+(cart||0)]).slice(-14);
 const m=nextMile(),eta=nextEta(),prev=S.lastNextEta,prevMs=S.lastEtaMs;S.lastNextEta=eta;S.lastEtaMs=S.ms||0;
 const g=$('sumGrade');g.className='eta';g.textContent=eta===0?'✓':eta==null?'—':eta>99?'99+':String(eta);
 const name=m?tx(m.name):L('กลับบ้าน','going home');
 let line;
 if(eta===0)line=L('เงินพอแล้วสำหรับ ','You have enough for ')+name+L(' กดซื้อได้เลยที่แถบก้าวต่อไป',' · buy it from the next-step bar');
 else if(eta==null)line=L('วันนี้เงินยังไม่ขยับ พรุ่งนี้ลองไปที่ที่คนเยอะ แล้วไหว้ตอนมีหลายคนในวงทอง','Not much progress today. Tomorrow, try a busy spot and beg when several people are in the circle');
 else{line=L('ก้าวต่อไป: ','Next step: ')+name+L(' อีกราว '+eta+' วัน',' in about '+eta+' days');
  if(prev!=null&&prev>0&&prevMs===(S.ms||0)&&prev!==eta)line+=prev>eta?L(' · เร็วขึ้น '+(prev-eta)+' วัน',' · '+(prev-eta)+' days sooner'):L(' · ช้าลง '+(eta-prev)+' วัน',' · '+(eta-prev)+' days later');
  const h=homeEta();if(S.day>=5&&h!=null&&h>0&&h<=99)line+=L('<br><span class="small">ถ้าได้แบบนี้ทุกวัน ถึงบ้านราว '+h+' วัน</span>','<br><span class="small">At this pace, home in about '+h+' days</span>');}
 $('sumBody').insertAdjacentHTML('afterbegin','<div class="etaLine">'+line+'</div>');
}

/* morning news comes as one card, not four toasts in a row */
nextDay=(o=>function(){const q0=toastQ.length;const r=o.apply(this,arguments);const added=toastQ.splice(q0),own=added.filter(t=>typeof t==='string'&&/^(🐱|🚨)/.test(t)),news=added.filter(t=>!own.includes(t));
 if(news.length>1)toastQ.push({lines:news});else if(news.length)toastQ.push(news[0]);own.forEach(t=>toastQ.push(t));return r;})(nextDay);

/* one icon language: emoji in menus, cards and messages become toned tiles; common marks become line icons */
const EMOJI_RE=/(\p{Extended_Pictographic}(?:\uFE0F|\u20E3|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu;
const ICON_SVG={'🕐':'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>','📍':'<path d="M12 21s-6-6-6-11a6 6 0 0112 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
 '🚶':'<circle cx="13" cy="4.5" r="1.8"/><path d="M11 21l2-6-3-3 1-5 3 3 3 1M10 12l-2 4"/>','🍽':'<path d="M4 11h16a8 8 0 01-16 0z"/><path d="M9 4v4M12 3v5M15 4v4"/>',
 '⭐':'<path d="M12 3l2.6 5.6 6 .7-4.5 4 1.3 6L12 16.4 6.6 19.3l1.3-6-4.5-4 6-.7z"/>','💰':'<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6v2M12 16v2"/>',
 '💸':'<rect x="3" y="7" width="18" height="10" rx="1.5"/><circle cx="12" cy="12" r="2.2"/><path d="M6 10v4M18 10v4"/>','👛':'<path d="M4 8h14a2 2 0 012 2v8H4z"/><path d="M4 8l10-4 2 4M16 13h4"/>',
 '🙏':'<path d="M12 21V9l-2-5-1 7-3 5 2 5M12 9l2-5 1 7 3 5-2 5"/>','🎯':'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>'};
const ICON_SKIP=new Set(['™','©','®','‼','⁉','★','☆','✦','✓','✔','✗','✕','♥','♪','♫','☀','☁']);
function iconTile(e){const k=e.replace(/\uFE0F/g,'');if(ICON_SVG[k])return '<svg class="ico mini" viewBox="0 0 24 24">'+ICON_SVG[k]+'</svg>';return '<span class="eIc"><i>'+e+'</i></span>';}
function iconizeNode(root){
 if(!root||root.nodeType!==1&&root.nodeType!==3)return;
 const w=document.createTreeWalker(root.nodeType===3?root.parentNode:root,NodeFilter.SHOW_TEXT,{acceptNode(n){
  const p=n.parentNode;if(!p||p.closest('canvas,textarea,script,style,.eIc,[data-noicon],#mTitle .tBtns'))return NodeFilter.FILTER_REJECT;
  EMOJI_RE.lastIndex=0;return EMOJI_RE.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;}});
 const list=[];while(w.nextNode())list.push(w.currentNode);
 list.forEach(n=>{
  const parts=n.nodeValue.split(EMOJI_RE);if(parts.length<2)return;
  const frag=document.createDocumentFragment();
  parts.forEach((t,i)=>{if(!t)return;
   if(i%2===1&&!ICON_SKIP.has(t)){const box=document.createElement('span');box.innerHTML=iconTile(t);frag.appendChild(box.firstChild);}
   else frag.appendChild(document.createTextNode(i%2===1?t:t.replace(/^\s+(?=\S)/,i===0?'':' ')));});
  n.parentNode.replaceChild(frag,n);
 });
}
let iconQueue=new Set(),iconRaf=0;
const iconObs=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')iconQueue.add(m.target);else m.addedNodes.forEach(n=>iconQueue.add(n));}
 if(!iconRaf)iconRaf=(window.requestAnimationFrame||setTimeout)(()=>{iconRaf=0;const q=[...iconQueue];iconQueue.clear();q.forEach(n=>{if(n.isConnected)iconizeNode(n);});});});
iconObs.observe(document.body,{childList:true,subtree:true,characterData:true});
iconizeNode(document.body);

/* 5. playtest: a summary a tester can copy and send back */
function playSummary(ending){
 const eta=homeEta();
 return 'ขอทาน Simulator v'+GAME_VERSION+' · '+L('วันที่ ','day ')+S.day+' · '+L('เงิน ','cash ')+fmt(S.money)+' · '+L('ก้าวชีวิต ','life steps ')+(S.ms||0)+'/'+MILES.length+
  (ending?' · '+L('ตอนจบ: ','ending: ')+ending:(eta!=null?' · '+L('อีกราว '+eta+' วันถึงบ้าน','~'+eta+' days to home'):''))+
  ' · '+L('จอ ','screen ')+innerWidth+'×'+innerHeight+(S.ng?' · NG+':'');
}
function copySummary(ending){
 const t=playSummary(ending);
 try{navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{});}catch(e){}
 msgBox(L('📋 ผลการเล่น','📋 Play summary'),L('ส่งข้อความนี้กลับให้คนทำเกมได้เลย ถ้ายังไม่ถูกคัดลอก กดค้างในกล่องเพื่อคัดลอกเอง','Send this back to the game maker. If it was not copied, long-press the box to copy it')+
  '<textarea class="sumCopy" readonly rows="4">'+t.replace(/</g,'&lt;')+'</textarea>');
}
$('btnReplayPro').addEventListener('click',replayPro);
$('btnCopyPlay').addEventListener('click',()=>copySummary());
$('btnEndCopy').addEventListener('click',()=>copySummary($('endTitle').textContent));
/* 2. the first beg comes within seconds: on a fresh day 1, a small group is already walking in,
   and the very first wai of a life always lands */
function seedFirstCrowd(){
 const payers=ZONES[S.zone].pool.filter(t=>TYPES[t]&&TYPES[t].ch>0&&t!=='rich');
 [[PX-REACH-2,1],[PX-REACH-7,1],[PX+REACH+3,-1]].forEach(([x,d])=>{
  spawnNPC(pick(payers));const n=NPCS[NPCS.length-1];n.x=x;n.dir=d;});
}
endPro=(o=>function(){const fresh=!proReplay&&S.day===1&&S.donors===0&&!S.firstDonation;o();if(fresh)seedFirstCrowd();})(endPro);
tryDonate=(o=>function(n,boosted){
 if(boosted&&!S.firstDonation&&n.type!=='monk'&&n.type!=='inspector'&&TYPES[n.type]&&TYPES[n.type].ch>0){n.state='give';n.t=.55;return;}
 return o(n,boosted);
})(tryDonate);

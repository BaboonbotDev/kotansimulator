/* ================= core helpers ================= */
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;
const P=3,GW=120,GH=127;            // pixel grid (360x381)
const PX=57;                        // player grid x
const MINPS=8;                      // game minutes per real second
const REACH=15;                     // how far a single wai reaches (grid px each side)
const rand=(a,b)=>a+Math.random()*(b-a);
const ri=(a,b)=>Math.floor(rand(a,b+1));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=n=>'฿'+Math.floor(n).toLocaleString('en-US');
const pick=a=>a[Math.floor(Math.random()*a.length)];

const LANGS=['th','en'];
let LANG='th';
try{const l=localStorage.getItem('kotan_lang');if(LANGS.includes(l))LANG=l;}catch(e){}
/* Two languages only. Older call sites pass Japanese/Chinese too; those are ignored. */
const L=(th,en)=>LANG==='en'?(en!=null?en:th):th;
const tx=o=>o==null?'':typeof o==='string'?o:(o[LANG]!=null?o[LANG]:(o.th!=null?o.th:o.en));

const GAME_VERSION='14.4';
const SAVE_KEY='kotan_save_v6';
const LEGACY_SAVE_KEYS=['kotan_save_v1'];
const SAVE_SCHEMA=26;
const DEBUG=/[?&]debug=1/.test(location.search);
function reportError(where,e){if(DEBUG&&console&&console.warn)console.warn('[Kotan '+where+']',e);}

let S,NPCS=[],FX=[],GCOINS=[],paused=true,anim=0,waiAnim=0,chase=null,toastQ=[],toastT=0,autoSaveT=0,SPEED=1,last=0;
let AC=null,muted=false,bgmGain=null,bgmOn=false,bgmTimer=null,bgmStep=0,bgmNextT=0,bgmBarNight=false,bgmMode='game';
const AUDIO_PREF_KEY='kotan_audio_v6';
let AUDIO_PREF={music:65,sfx:80,vibrate:true};
try{AUDIO_PREF=Object.assign(AUDIO_PREF,JSON.parse(localStorage.getItem(AUDIO_PREF_KEY)||'{}'));}catch(e){}
let bgmMuted=AUDIO_PREF.music<=0,sfxMuted=AUDIO_PREF.sfx<=0,audioUnlocked=false;

function grace(){return clamp(1-((S.day||1)-1)/20,0,1);}
function streetVeteranRisk(){return 1+clamp(((S.day||1)-21)/150,0,.55);}
function upMult(){let m=1;if(S.up.box)m+=.1;if(S.up.mat)m+=.07;if(S.up.speaker)m+=.4;return m;}
function flatBonus(){return S.up.sign?3:0;}
function trafficMul(){return (S.up.speaker?1.4:1)*zoneTrafficDayMul();}
const WALK_MAX_KM=12;
function hudDayText(){const w=weekday();return (LANG==='th'?WD_TH_ABBR[w]:WD_EN[w])+' '+S.day+(isPayday()?'💸':'');}
function periodName(){const h=S.time/60;return h<9?L('เช้า','Morn'):h<12?L('สาย','Late AM'):h<16?L('บ่าย','Noon'):h<19?L('เย็น','Eve'):h<22?L('ค่ำ','Night'):L('ดึก','Late');}
function relocateHome(){S.zone=0;NPCS=[];S.heat=0;S.inspector=false;}
function seeded(day,salt){const x=(day*9301+49297+(salt||0)*233)%233280;return x/233280;}

/*@@EXTRACTED@@*/

/* ================= life milestones (replaces the ฿1,000,000 goal) ================= */
const MILES=[
 {id:'idcard',icon:'🪪',price:300,
  name:{th:'ทำบัตรประชาชนใหม่',en:'A new ID card'},
  feel:{th:'มีชื่อมีตัวตนอีกครั้ง',en:'You have a name again'},
  perk:{th:'เทศกิจไม่ค่อยจ้องคนมีบัตร (ความเสี่ยงขึ้นช้าลง 20%) · มีคนกล้าจ้างงานจิปาถะบ่อยขึ้น',en:'Officers ease up on people with ID (heat builds 20% slower) · more odd jobs come your way'}},
 {id:'phone',icon:'📱',price:1500,
  name:{th:'มือถือมือสองหนึ่งเครื่อง',en:'A second-hand phone'},
  feel:{th:'มีเบอร์ให้คนโทรหา',en:'Someone can call you now'},
  perk:{th:'ดูพยากรณ์อากาศกับงานในเมืองของพรุ่งนี้ได้ตอนสรุปวัน',en:"See tomorrow's weather and city events in the day summary"}},
 {id:'room',icon:'🛏️',price:6000,
  name:{th:'ห้องเช่าเล็ก ๆ ของตัวเอง',en:'A small rented room'},
  feel:{th:'มีประตูให้ปิด มีหมอนให้หนุน',en:'A door to close, a pillow of your own'},
  perk:{th:'ค่าห้องคืนละ ฿40 · ตื่นมาตัวสะอาด ใจดีขึ้น · เงินเก็บอยู่ในห้อง พกติดตัวแค่ ฿600 เวลาโดนปรับหรือเจอเหตุร้ายก็ไม่หมดตัว',en:'฿40 a night · wake up clean and in good spirits · savings stay in the room, you only carry ฿600, so fines and bad luck can\'t wipe you out'}},
 {id:'cart',icon:'🍊',price:12000,
  name:{th:'รถเข็นน้ำส้มคันแรก',en:'Your first orange-juice cart'},
  feel:{th:'ทำมาหากินสุจริตด้วยมือตัวเอง',en:'An honest living with your own hands'},
  perk:{th:'ขายน้ำส้มตอนเย็น ได้เพิ่มวันละ ฿80–220',en:'Sell juice in the evening for an extra ฿80–220 a day'}},
 {id:'home',icon:'🏡',price:25000,
  name:{th:'ค่ารถกลับบ้านเกิด และทุนเริ่มใหม่',en:'Fare home and a fresh start'},
  feel:{th:'กลับไปขอโทษแม่ แล้วเริ่มใหม่',en:'Go home, apologise to Mum, start over'},
  perk:{th:'จบเรื่องราวแบบกลับมาเป็นคนอีกครั้ง',en:'Ends the story: you get your life back'}}
];
/* cash at risk: before the room, everything you own is in your pocket; after it, only walking-around money */
function lossBase(){return hasMile('room')?Math.min(S.money,600):S.money;}
function hasMile(id){const i=MILES.findIndex(m=>m.id===id);return i>=0&&(S.ms||0)>i;}
function nextMile(){return MILES[S.ms||0]||null;}
function visualStage(){const m=S.ms||0;return m>=4?3:m>=3?2:m>=1?1:0;}
function buyMile(){
 const m=nextMile();if(!m||S.money<m.price)return;
 S.money-=m.price;S.spent+=m.price;S.ms=(S.ms||0)+1;
 if(m.id==='home'){homeEnding();return;}
 SFX.win();vibrate(60);
 FX.push({k:'txt',x:PX-10,y:72,t:0,txt:m.icon+' ✓',c:'#fff176'});
 if(m.id==='room')unlockAch('room');
 if(m.id==='cart')unlockAch('cart');
 msgBox(m.icon+' '+tx(m.name),'<b style="color:#ffe9a8">'+tx(m.feel)+'</b><br><span class="small">'+tx(m.perk)+'</span>'+
  (nextMile()?'<br><br>'+L('ก้าวต่อไป: ','Next step: ')+nextMile().icon+' '+tx(nextMile().name)+' '+fmt(nextMile().price):''));
 saveGame();buildLife();
}
function buildLife(){
 const el=$('lifeList');if(!el)return;
 let h='<div class="lifeLadder">'+MILES.map((m,i)=>'<span class="'+(i<(S.ms||0)?'got':i===(S.ms||0)?'nx':'')+'">'+m.icon+'</span>').join('')+'</div>';
 MILES.forEach((m,i)=>{
  const got=i<(S.ms||0),nx=i===(S.ms||0);
  h+='<div class="card'+(got?' done':nx?' next':'')+'"><div class="ttl"><span>'+m.icon+' '+tx(m.name)+'</span>'+
   (got?'<span class="tag now">✓</span>':'<span class="tag" style="color:#ffd85e">'+fmt(m.price)+'</span>')+'</div>'+
   '<div class="sub" style="color:#ffe9a8">'+tx(m.feel)+'</div><div class="sub">'+tx(m.perk)+'</div>'+
   (nx?'<div class="rowbtns"><button id="lifeBuy" '+(S.money<m.price?'disabled':'')+'>'+
     (S.money<m.price?L('ยังขาด ','Still need ')+fmt(m.price-S.money):L('ทำเลย','Do it'))+'</button></div>':'')+'</div>';
 });
 el.innerHTML=h;
 const b=$('lifeBuy');if(b)b.addEventListener('click',()=>{buyMile();});
}

/* ================= regulars: faces that come back ================= */
const REGULARS=[
 {id:'auntJan',types:['aunty'],name:{th:'ป้าจันทร์',en:'Aunt Jan'}},
 {id:'uncleChai',types:['vendor'],name:{th:'ลุงชัย',en:'Uncle Chai'}},
 {id:'may',types:['student','teen'],name:{th:'น้องเมย์',en:'May'}},
 {id:'korn',types:['office'],name:{th:'คุณกรณ์',en:'Korn'}},
 {id:'maria',types:['tourist'],name:{th:'มาเรีย',en:'Maria'}},
 {id:'bossLek',types:['rich'],name:{th:'เสี่ยเล็ก',en:'Boss Lek'}},
 {id:'nursePloy',types:['office','aunty'],name:{th:'พี่พลอยพยาบาล',en:'Nurse Ploy'}},
 {id:'riderTon',types:['vendor','teen'],name:{th:'ต้นไรเดอร์',en:'Ton the Rider'}},
 {id:'grandmaBua',types:['aunty'],name:{th:'ยายบัว',en:'Grandma Bua'}},
 {id:'mrChen',types:['tourist','rich'],name:{th:'คุณเฉิน',en:'Mr. Chen'}}
];
const FRIEND_AT=5;
const REG_LINES={
 first:[{th:'"สู้ ๆ นะ"',en:'"Hang in there."'},{th:'"กินข้าวหรือยัง"',en:'"Have you eaten?"'},{th:'"ไม่เคยเห็นหน้าแถวนี้เลย"',en:'"Haven\'t seen you round here."'}],
 familiar:[{th:'"เจอกันอีกแล้วนะ"',en:'"You again! Good."'},{th:'"วันนี้ดูดีขึ้นนะ"',en:'"You look better today."'},{th:'"แมวอ้วนขึ้นรึเปล่า"',en:'"Is the cat getting fat?"'}],
 friend:[{th:'"ถ้าลำบากบอกนะ เราเพื่อนกัน"',en:'"If it gets hard, tell me. We\'re friends."'},{th:'"เอาข้าวมาเผื่อ กินด้วยกัน"',en:'"Brought extra food. Eat with me."'},{th:'"วันนี้ฉันเลี้ยงเอง"',en:'"My treat today."'}]
};
function regDef(id){return REGULARS.find(r=>r.id===id);}
function friendCount(){return Object.values(S.regs||{}).filter(v=>v>=FRIEND_AT).length;}
function maybeRegular(n){
 if(n.guest||Math.random()>=.18)return;
 const onScreen=new Set(NPCS.map(x=>x.reg).filter(Boolean));
 const opts=REGULARS.filter(r=>r.types.includes(n.type)&&!onScreen.has(r.id));
 if(opts.length)n.reg=pick(opts).id;
}
function regularGave(n,amt){
 const r=regDef(n.reg);if(!r)return;
 S.regs=S.regs||{};const c=(S.regs[r.id]=(S.regs[r.id]||0)+1);
 const kind=c>=FRIEND_AT?'friend':c>=2?'familiar':'first';
 if(c===FRIEND_AT){
  S.heart=clamp(S.heart+12,0,100);SFX.big();unlockAch('friend');
  toast('🤝 '+tx(r.name)+L(' กลายเป็นเพื่อนแล้ว','  is your friend now'));
 }else if(kind==='friend'&&Math.random()<.35){
  S.hunger=clamp(S.hunger+18,0,100);S.heart=clamp(S.heart+4,0,100);
  toast('🍱 '+tx(r.name)+': '+tx(pick(REG_LINES.friend)));
 }else toast('💬 '+tx(r.name)+': '+tx(pick(REG_LINES[kind])));
}

/* ================= endings ================= */
const ENDINGS_KEY='kotan_endings_v1';
const ENDINGS=[
 {id:'home',icon:'🏡',win:true,name:{th:'กลับบ้าน',en:'Going Home'},hint:{th:'ทำเส้นทางชีวิตให้ครบทุกก้าว',en:'Finish every step of the life path'}},
 {id:'community',icon:'🤝',win:true,name:{th:'ชุมชนเลี้ยงคน',en:'Taken In'},hint:{th:'อยู่ให้ถึงวันที่ 30 และมีเพื่อนขาประจำ 4 คน',en:'Reach day 30 with 4 regular friends'}},
 {id:'lotto',icon:'🎫',win:true,name:{th:'ลอตเตอรี่ในกองขยะ',en:'The Trash Ticket'},hint:{th:'ของดีบางทีอยู่ในกองขยะ',en:'Sometimes treasure is in the trash'}},
 {id:'wife',icon:'💍',win:true,name:{th:'ตกถังข้าวสาร',en:'Married Up'},hint:{th:'รถหรูบางคันจอดเทียบเพื่อหาคนคุ้มกัน',en:'Some luxury cars stop looking for a bodyguard'}},
 {id:'starve',icon:'🍚',win:false,name:{th:'อดตายข้างถนน',en:'Starved'},hint:{th:'แทบไม่ได้กินสามวันติด',en:'Barely eat for three days'}},
 {id:'arrest',icon:'🚔',win:false,name:{th:'จบหลังลูกกรง',en:'Behind Bars'},hint:{th:'ปากหรือมือพาไปผิดทาง',en:'Your mouth or hands lead you astray'}},
 {id:'vanish',icon:'🕳️',win:false,name:{th:'หายเข้าตึกหลอกลวง',en:'Vanished'},hint:{th:'เบอร์แปลกที่ชายแดน',en:'A strange number at the border'}},
 {id:'dead',icon:'⚰️',win:false,name:{th:'อวสานชายแดน',en:"Border's End"},hint:{th:'เสียงหวีดที่ชายแดน',en:'A whistle at the border'}}
];
const ENDING_ALIAS={creep:'arrest'};
let ENDS={};
try{ENDS=JSON.parse(localStorage.getItem(ENDINGS_KEY)||'{}')||{};}catch(e){ENDS={};}
function endingsSeen(){return ENDINGS.filter(e=>ENDS[e.id]).length;}
function ngPlusReady(){return endingsSeen()>=3;}
function buildEndings(){
 const n=endingsSeen();
 $('endingProgress').innerHTML='<p class="center small">'+L('เจอแล้ว ','Found ')+n+'/'+ENDINGS.length+
  (ngPlusReady()?' · 🌱 '+L('ปลดล็อกเริ่มใหม่แบบมีทุน (New Game+)','New Game+ unlocked'):' · '+L('เจอ 3 ตอนจบเพื่อปลดล็อก New Game+','Find 3 endings to unlock New Game+'))+'</p>';
 $('endingList').innerHTML=ENDINGS.map(e=>{const got=!!ENDS[e.id];
  return '<div class="card'+(got?'':' done')+'"><div class="ttl"><span>'+(got?e.icon+' '+tx(e.name):'❔ ???')+'</span>'+
   '<span class="tag'+(got?' now':'')+'">'+(e.win?L('จบดี','good'):L('จบร้าย','bad'))+'</span></div>'+
   '<div class="sub">'+(got?L('เจอแล้ว','Found'):L('คำใบ้: ','Hint: ')+tx(e.hint))+'</div></div>';}).join('');
}

/* ================= state ================= */
function freshState(){
 return {day:1,time:6*60,money:35,hunger:70,sleep:85,clean:55,heart:50,
  zone:0,heat:0,waiCD:0,waiT:0,petCD:0,spawnT:1,lastHour:6,
  rain:false,rainEnd:0,rainStart:-1,rainLen:0,monkDay:false,inspector:false,hot:false,smog:false,
  up:{box:false,sign:false,cup:false,hat:false,mat:false,speaker:false,shirt:false},outfit:'rag',
  earned:0,spent:0,donors:0,total:0,tipIdx:0,
  visited:{0:1},petCount:0,busted:0,peakMoney:35,brokeDays:0,fullT:0,sickDay:0,
  quest:null,petToday:0,bottleToday:0,movedToday:0,group3Today:0,meritToday:0,earnedOffSiam:0,meritCount:0,
  dog:false,ateToday:false,firstDonation:false,emptyWaiTip:false,escapesToday:0,caughtToday:false,
  weather:{today:'cloudy',tomorrow:'sunny'},cityEvent:null,foodDriveDay:0,
  ms:0,regs:{},groupsTotal:0,groupBest:0,cartLast:0,roomLast:'',
  zoneStreak:{z:0,days:1},streakToast:0,communityAsked:false,ng:false};
}
function newGame(){S=freshState();NPCS=[];FX=[];GCOINS=[];rollDayWeather(true);}
/* Brings any older save (v1–v13.9.3) up to v14. Owned businesses and money parked in the
   bank are sold back as cash, so no one loses what they built. */
const OLD_BIZ_PRICE={juice:3000,market:25000,laundry:100000,minimart:350000,restaurant:750000};
function normalizeS(){
 const base=freshState();
 for(const k in base){if(S[k]===undefined||S[k]===null&&base[k]!==null)S[k]=base[k];}
 S.up=Object.assign({},base.up,S.up||{});delete S.up.stall;
 if(typeof S.ms!=='number'||!isFinite(S.ms))S.ms=0;S.ms=clamp(Math.floor(S.ms),0,MILES.length-1);
 let refund=0;
 if(S.biz)for(const id in OLD_BIZ_PRICE)if(S.biz[id])refund+=Math.round(OLD_BIZ_PRICE[id]*.45);
 if(S.land===true)refund+=Math.round(500000*.45);
 refund+=Math.max(0,Math.floor(S.bank||0))+Math.max(0,Math.floor(S.bizReserve||0));
 if(refund>0){S.money=(S.money||0)+refund;S.migratedRefund=refund;}
 ['bank','biz','bizHealth','bizStock','bizMaintenance','bizCustomers','bizCompetition','bizStrikes','bizWarningDays',
  'bizRentIndex','bizBossDay','bizReserve','bizInsurance','bizLegal','bizReputation','bizAuditHeat','bizLifetime','bizSettledDay',
  'bankruptcies','lastBizEvent','employees','land','insurance','lotto','darkBiz','darkDays','darkHeat','darkLifetime','world','reputation','rivals',
  'lotNum','lotBet','v8','v9','memory','actors','customers'].forEach(k=>{delete S[k];});
 if(!S.weather||!WX[S.weather.today])S.weather={today:chooseWeather(S.day,0),tomorrow:chooseWeather(S.day,1)};
 if(!WX[S.weather.tomorrow])S.weather.tomorrow=chooseWeather(S.day,1);
 if(S.cityEvent&&!EVENTS.find(e=>e.id===S.cityEvent.id))S.cityEvent=null;
 if(typeof S.zone!=='number'||!ZONES[S.zone])S.zone=0;
 ['money','hunger','sleep','clean','heart','heat','time'].forEach(k=>{if(!isFinite(S[k]))S[k]=base[k];});
 S.hunger=clamp(S.hunger,0,100);S.sleep=clamp(S.sleep,0,100);S.clean=clamp(S.clean,0,100);S.heart=clamp(S.heart,0,100);S.heat=clamp(S.heat,0,100);
 S.inspector=false;S.waiCD=0;S.waiT=0;
}
function readSaveEnvelope(){
 try{
  for(const key of [SAVE_KEY,...LEGACY_SAVE_KEYS]){
   const raw=localStorage.getItem(key);if(!raw)continue;
   const d=JSON.parse(raw);if(d&&d.S&&typeof d.S.day==='number')return {key,data:d};
  }
 }catch(e){reportError('readSaveEnvelope',e);}
 return null;
}
function saveGame(){
 try{if(!S||typeof S.day!=='number')return false;
  localStorage.setItem(SAVE_KEY,JSON.stringify({schema:SAVE_SCHEMA,version:GAME_VERSION,S,ts:Date.now()}));return true;
 }catch(e){reportError('save',e);return false;}
}
function loadGame(){
 try{
  const env=readSaveEnvelope();if(!env)return false;
  S=env.data.S;NPCS=[];FX=[];GCOINS=[];normalizeS();autoSaveT=0;
  if(S.day>=365)unlockAch('forever');
  saveGame();
  return true;
 }catch(e){reportError('load',e);showFatalError(L('โหลดเซฟไม่สำเร็จ','Could not load the save'));return false;}
}
function hasSave(){const env=readSaveEnvelope();return env?env.data.S:null;}
function clearSave(){try{[SAVE_KEY,...LEGACY_SAVE_KEYS].forEach(k=>localStorage.removeItem(k));}catch(e){reportError('clearSave',e);}}

/* lifetime stats */
const STATS_KEY='kotan_stats_v1';
let LSTATS={runs:0,bestMoney:0,bestDays:0,totalEarned:0,ends:{}};
try{LSTATS=Object.assign(LSTATS,JSON.parse(localStorage.getItem(STATS_KEY)||'{}'));}catch(e){}
function recordRun(endKey){
 LSTATS.runs++;LSTATS.bestMoney=Math.max(LSTATS.bestMoney,S.peakMoney||0);LSTATS.bestDays=Math.max(LSTATS.bestDays,S.day||1);
 LSTATS.totalEarned+=(S.total||0);if(endKey)LSTATS.ends[endKey]=(LSTATS.ends[endKey]||0)+1;
 try{localStorage.setItem(STATS_KEY,JSON.stringify(LSTATS));}catch(e){}
}

/* ================= achievements ================= */
const ACH_KEY='kotan_ach_v1';
let ACH={};try{ACH=JSON.parse(localStorage.getItem(ACH_KEY)||'{}')||{};}catch(e){}
const ACHS=[
 {id:'first',icon:'🙏',name:{th:'เหรียญแรก',en:'First Coin'},desc:{th:'รับเงินบริจาคครั้งแรก',en:'Receive your first donation'}},
 {id:'group3',icon:'🙌',name:{th:'ไหว้ทีเดียวได้ใจทั้งกลุ่ม',en:'Whole Crowd'},desc:{th:'ไหว้ทีเดียวโดน 3 คนขึ้นไป',en:'Reach 3 or more people with one wai'}},
 {id:'group50',icon:'🎯',name:{th:'จังหวะทอง',en:'Golden Timing'},desc:{th:'ไหว้เป็นกลุ่มสำเร็จ 50 ครั้ง',en:'Land 50 group wais'}},
 {id:'k1',icon:'💰',name:{th:'พอมีพอกิน',en:'Getting By'},desc:{th:'มีเงินถึง ฿1,000',en:'Reach ฿1,000 cash'}},
 {id:'room',icon:'🛏️',name:{th:'มีประตูให้ปิด',en:'A Door to Close'},desc:{th:'เช่าห้องเล็ก ๆ ของตัวเองได้',en:'Rent a small room of your own'}},
 {id:'cart',icon:'🍊',name:{th:'น้ำส้มคั้นสด',en:'Fresh Orange Juice'},desc:{th:'ได้รถเข็นน้ำส้มคันแรก',en:'Get your first juice cart'}},
 {id:'home',icon:'🏡',name:{th:'กลับบ้าน',en:'Going Home'},desc:{th:'ทำเส้นทางชีวิตครบทุกก้าว',en:'Finish the whole life path'}},
 {id:'friend',icon:'🤝',name:{th:'เพื่อนข้างทาง',en:'Street Friend'},desc:{th:'ขาประจำคนหนึ่งกลายเป็นเพื่อน',en:'Turn a regular into a friend'}},
 {id:'community',icon:'🏘️',name:{th:'ชุมชนเลี้ยงคน',en:'Taken In'},desc:{th:'จบเกมแบบมีเพื่อนรับไปอยู่ด้วย',en:'End the game taken in by friends'}},
 {id:'week',icon:'📅',name:{th:'รอดหนึ่งสัปดาห์',en:'One Week Survivor'},desc:{th:'เอาชีวิตรอดครบ 7 วัน',en:'Survive 7 days'}},
 {id:'forever',icon:'♾️',name:{th:'ขอทานตลอดไป',en:'Beggar Forever'},desc:{th:'ใช้ชีวิตขอทานครบ 365 วัน',en:'Survive 365 days as a beggar'}},
 {id:'buy',icon:'🛒',name:{th:'นักช้อป',en:'First Purchase'},desc:{th:'ซื้อของจากร้านมือสองชิ้นแรก',en:'Buy your first item from the second-hand shop'}},
 {id:'tour',icon:'🗺️',name:{th:'เที่ยวทั่วกรุง',en:'City Explorer'},desc:{th:'ไปครบทั้ง 10 โซน',en:'Visit all 10 zones'}},
 {id:'escape',icon:'🏃',name:{th:'ขาแข็ง',en:'Fast Legs'},desc:{th:'หนีเทศกิจสำเร็จ',en:'Escape an officer chase'}},
 {id:'honest',icon:'😇',name:{th:'สุจริตชน',en:'Honest Soul'},desc:{th:'ปฏิเสธข้อเสนอผิดกฎหมาย',en:'Refuse an illegal offer'}},
 {id:'deal',icon:'💼',name:{th:'เสี่ยงดวง',en:'Risky Business'},desc:{th:'รับงานใต้โต๊ะแล้วรอด',en:'Take an under-table job and survive'}},
 {id:'bomb',icon:'💥',name:{th:'รอดจากบอมบ์',en:'Bomb Dodger'},desc:{th:'รอดจากจรวดหลงทิศ',en:'Survive a stray rocket strike'}},
 {id:'cat',icon:'🐱',name:{th:'ทาสแมว',en:'Cat Person'},desc:{th:'ลูบเจ้าสตางค์ 10 ครั้ง',en:'Pet Satang 10 times'}},
 {id:'scam',icon:'🕵️',name:{th:'ไม่โดนหลอก',en:'Not Today, Scammer'},desc:{th:'รอดจากสแกมเมอร์ชายแดน',en:'Dodge a border scammer'}},
 {id:'lotto',icon:'🎫',name:{th:'หวยในกองขยะ',en:'The Lucky Ticket'},desc:{th:'ถูกรางวัลที่ 1 จากลอตเตอรี่ที่เก็บได้',en:'Win the jackpot with a ticket from the trash'}},
 {id:'wife',icon:'💍',name:{th:'ตกถังข้าวสาร',en:'Married Up'},desc:{th:'แต่งงานกับบอสสาวสุดสวย',en:'Marry the gorgeous boss'}},
 {id:'arrest',icon:'🚔',name:{th:'ติดคุก',en:'Behind Bars'},desc:{th:'จบเกมด้วยการโดนจับ',en:'End the game in handcuffs'}},
 {id:'creep',icon:'🚓',name:{th:'ปากพาจน',en:'Loose Lips'},desc:{th:'จบเกมเพราะพูดจาไม่เข้าหูใคร',en:'End the game by saying the wrong thing'}},
 {id:'vanish',icon:'🕳️',name:{th:'เหยื่อแก๊งคอลเซ็นเตอร์',en:'Scam Victim'},desc:{th:'จบเกมด้วยการหายเข้าตึกหลอกลวง',en:'End the game inside a scam compound'}},
 {id:'starve',icon:'🍚',name:{th:'สิ้นไร้ไม้ตอก',en:'Starved Out'},desc:{th:'จบเกมด้วยการอดตาย',en:'End the game by starvation'}},
 {id:'dead',icon:'⚰️',name:{th:'อวสานชายแดน',en:"Border's End"},desc:{th:'จบเกมด้วยการเสียชีวิต',en:'Meet your end at the border'}},
 {id:'buffet',icon:'🦞',name:{th:'คืนสู่เหย้า',en:'Taste of the Old Days'},desc:{th:'กินบุฟเฟ่ต์โรงแรม 5 ดาวอีกครั้ง',en:'Eat at a 5-star hotel buffet again'}},
 {id:'ngplus',icon:'🌱',name:{th:'ชาติหน้ายังมี',en:'Another Life'},desc:{th:'เริ่มเกมใหม่แบบ New Game+',en:'Start a New Game+'}}
];
function achCount(){return ACHS.reduce((n,a)=>n+(ACH[a.id]?1:0),0);}
function refreshTitleTrophy(){const el=$('titleTrophy');const all=ACHS.every(a=>ACH[a.id]);el.classList.toggle('show',all);}
function unlockAch(id,silent){
 if(ACH[id])return;const a=ACHS.find(x=>x.id===id);if(!a)return;
 ACH[id]=Date.now();try{localStorage.setItem(ACH_KEY,JSON.stringify(ACH));}catch(e){}
 if(!silent){SFX.big();toast('🏆 '+L('ปลดล็อก: ','Unlocked: ')+a.icon+' '+tx(a.name));}
 refreshTitleTrophy();
}
function trackPeak(){if(S.money>S.peakMoney)S.peakMoney=S.money;}
function checkMoneyAch(){trackPeak();if(S.money>=1000)unlockAch('k1');}
function markVisited(z){S.visited[z]=1;if(Object.keys(S.visited).length>=ZONES.length)unlockAch('tour');}
function buildAch(){
 $('achCount').textContent=achCount()+'/'+ACHS.length;
 const wins=['home','community','lotto','wife'].reduce((a,k)=>a+(LSTATS.ends[k]||0),0);
 const all=Object.values(LSTATS.ends).reduce((a,v)=>a+v,0);
 $('lifeStats').innerHTML=LSTATS.runs===0?'':'<div class="card"><div class="ttl"><span>📊 '+L('สถิติตลอดกาล','Lifetime stats')+'</span></div>'+
  '<div class="sub">'+L('เล่นไป ','Runs: ')+LSTATS.runs+L(' รอบ · จบดี ',' · good endings ')+wins+L(' · จบร้าย ',' · bad endings ')+(all-wins)+'</div>'+
  '<div class="sub">'+L('รอดนานสุด ','Longest run ')+LSTATS.bestDays+L(' วัน',' days')+' · '+L('รายได้รวมทุกชาติ ','Earned across lives ')+fmt(LSTATS.totalEarned)+'</div></div>';
 $('achList').innerHTML=ACHS.map(a=>{const got=!!ACH[a.id];
  return '<div class="card" style="opacity:'+(got?1:.5)+'"><div class="ttl"><span>'+(got?a.icon:'🔒')+' '+tx(a.name)+'</span>'+(got?'<span class="tag now">✓</span>':'')+'</div><div class="sub">'+tx(a.desc)+'</div></div>';}).join('');
}

/* ================= audio ================= */
function saveAudioPrefs(){try{localStorage.setItem(AUDIO_PREF_KEY,JSON.stringify(AUDIO_PREF));}catch(e){reportError('audioPrefs',e);}}
function vibrate(ms){if(AUDIO_PREF.vibrate&&navigator.vibrate)navigator.vibrate(ms||24);}
function chordSfx(n){ // rising chord for a group wai: 2 people = 3 notes, 3+ = 5 notes
 const notes=n>=3?[523,659,784,1046,1318]:[523,659,784];
 notes.forEach((f,i)=>setTimeout(()=>tone(f,null,.18,'triangle',.12),i*70));
}
function applyAudioPrefs(){
 bgmMuted=AUDIO_PREF.music<=0;sfxMuted=AUDIO_PREF.sfx<=0;
 if(bgmGain)bgmGain.gain.value=0.62*(AUDIO_PREF.music/100);
 $('mnSoundIc').textContent=(bgmMuted&&sfxMuted)?L('ปิด','off'):bgmMuted?L('ไม่มีเพลง','no music'):L('เปิด','on');
 if(bgmMuted)bgmStop();else if(audioUnlocked)bgmStart($('mTitle').classList.contains('show')?'title':'game');
 saveAudioPrefs();
}
function syncSettingsUI(){$('setMusic').value=AUDIO_PREF.music;$('setSfx').value=AUDIO_PREF.sfx;$('setVibrate').checked=!!AUDIO_PREF.vibrate;}
function unlockAudio(){if(audioUnlocked)return;audioUnlocked=true;if(!muted&&!bgmMuted&&$('mTitle').classList.contains('show'))bgmStart('title');}

/* ================= modals & toasts ================= */
function toast(msg){toastQ.push(msg);if(toastQ.length>6)toastQ.splice(0,toastQ.length-6);}
function runToast(dt){
 const el=$('toast');
 if(toastT>0){toastT-=dt;if(toastT<=0)el.style.opacity=0;return;}
 if(toastQ.length){const m=toastQ.shift();
  if(m&&m.lines){el.innerHTML='';m.lines.forEach(x=>{const d=document.createElement('div');d.className='tl';d.textContent=x;el.appendChild(d);});el.classList.add('multi');el.classList.remove('radio','alarm');el.style.opacity=1;toastT=4.2;return;}
  el.classList.remove('multi');el.textContent=m;el.classList.toggle('radio',/^🐱/.test(m));el.classList.toggle('alarm',/^🚨/.test(m));el.style.opacity=1;toastT=2.3;}
}
function openModal(id){$(id).classList.add('show');paused=true;}
function closeModal(id){$(id).classList.remove('show');if(!document.querySelector('.modal.show'))paused=false;}
function closeAllModals(){document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'));}
function msgBox(title,body,cb){
 $('msgTitle').textContent=title;$('msgBody').innerHTML=body;
 openModal('mMsg');$('btnMsgOk').onclick=()=>{closeModal('mMsg');if(cb)cb();};
}
function msgChoice(title,body,options){
 $('chTitle').textContent=title;$('chBody').innerHTML=body;$('mChoice').classList.toggle('radio',/^🐱/.test(title));
 const box=$('chBtns');box.innerHTML='';
 options.forEach((op,i)=>{
  const b=document.createElement('button');
  b.className=i===options.length-1?'ghostbtn':'bigbtn';b.innerHTML=op[0];
  b.onclick=()=>{closeModal('mChoice');if(op[1])op[1]();};
  box.appendChild(b);
 });
 openModal('mChoice');
}
function showFatalError(message,details){
 try{paused=true;bgmStop();$('errorMessage').textContent=message||L('เกิดข้อผิดพลาดที่ไม่คาดคิด','An unexpected error occurred');
  $('errorDetails').textContent=details||'';openModal('mError');}catch(e){console.error(message,details,e);}
}
function resetSpeed(){SPEED=1;$('btnSpeed').textContent='1×';$('btnSpeed').classList.remove('on');}

/* ================= weather, city events, prime time ================= */
function chooseWeather(day,offset){
 const r=seeded(day+offset,17),season=((day-1)%90);
 if(season<30)return r<.52?'sunny':r<.72?'cloudy':r<.89?'rain':r<.95?'storm':'pm25';
 if(season<60)return r<.28?'sunny':r<.48?'cloudy':r<.82?'rain':r<.94?'storm':'pm25';
 return r<.46?'sunny':r<.66?'cloudy':r<.75?'rain':r<.80?'storm':'pm25';
}
function rollDayWeather(first){
 const w=S.weather||{};
 S.weather={today:first?chooseWeather(S.day,0):(w.tomorrow||chooseWeather(S.day,0)),tomorrow:chooseWeather(S.day,1)};
 const t=S.weather.today;
 S.rain=false;S.rainStart=-1;S.rainLen=0;
 if(t==='rain'||t==='storm'){S.rainStart=ri(7,16)*60;S.rainLen=t==='storm'?ri(240,420):ri(90,240);}
 S.hot=t==='sunny'&&seeded(S.day,5)<.35;
 S.smog=t==='pm25';
 // one city event at most, picked from those whose day rule fires
 S.cityEvent=null;
 const pool=EVENTS.filter(e=>{try{return e.chance(S.day);}catch(err){return false;}});
 if(pool.length&&Math.random()<.85){const e=pick(pool);S.cityEvent={id:e.id,zones:e.zones};}
}
function currentWx(){return WX[S.weather&&S.weather.today]||WX.cloudy;}
function currentEvent(){return S.cityEvent?EVENTS.find(e=>e.id===S.cityEvent.id)||null:null;}
function eventHere(){const e=currentEvent();return e&&e.zones.includes(S.zone)?e:null;}
function inPrime(z){
 z=z==null?S.zone:z;const p=PRIME[z];if(!p)return false;
 if(p.weekendOnly&&!isWeekend())return false;
 if(p.weekdayOnly&&isWeekend())return false;
 const h=S.time/60;return p.hours.some(([a,b])=>h>=a&&h<b);
}
function weatherZoneMul(){
 if(!S.rain&&S.weather.today!=='pm25'&&S.weather.today!=='sunny')return 1;
 const w=S.rain?S.weather.today:S.weather.today==='pm25'?'pm25':'sunny';
 const cover=SHELTER[S.zone]!=null?SHELTER[S.zone]:.5;
 if(w==='rain')return .82+cover*.30;
 if(w==='storm')return .68+cover*.42;
 if(w==='pm25')return .88+cover*.14;
 if(w==='sunny')return 1.04-cover*.06;
 return 1;
}
function zonePrimeMul(){return clamp((inPrime()?1.8:.85)*weatherZoneMul(),.55,1.9);}
function primeLabel(z){
 const p=PRIME[z];if(!p)return '';
 const hrs=p.hours.map(([a,b])=>String(a).padStart(2,'0')+':00–'+String(b%24).padStart(2,'0')+':00').join(', ');
 const cond=p.weekendOnly?L(' (เสาร์-อาทิตย์)',' (weekends)'):p.weekdayOnly?L(' (วันธรรมดา)',' (weekdays)'):'';
 return tx(p.label)+' '+hrs+cond;
}

/* ================= donations ================= */
function spawnNPC(forceType){
 const dir=Math.random()<.5?1:-1;
 const guest=!forceType?v5MaybeGuest():null;
 let type=guest?guest.base:(forceType||pick(ZONES[S.zone].pool));
 if(type==='rich'&&S.day<3&&!forceType&&!guest)type='office';
 const n={x:dir>0?-8:GW+8,dir,type,sp:TYPES[type].sp*rand(.85,1.15),frame:rand(0,4),state:'walk',t:0,rolled:false,
  skin:pick(['#f0c09b','#dea077','#bd7b52','#8f5b3e']),vhue:ri(0,2),wardrobe:v5Wardrobe(type),guest:guest?guest.id:null};
 if(TYPES[type].ch>0)maybeRegular(n);
 NPCS.push(n);
}
function tryDonate(n,boosted){
 if(n.type==='monk'){n.state='bless';n.t=.9;return;}
 if(n.type==='inspector')return;
 let ch=ZONES[S.zone].base*TYPES[n.type].ch*upMult()*dayMoodMul();
 if(S.smog)ch*=0.75;
 if(S.dog)ch*=1.08;
 if(S.up.shirt&&S.outfit==='rag')ch*=1.15;
 if(S.fullT>0)ch*=1.12;
 if(S.sickDay===S.day)ch*=0.8;
 if(S.fameDay===S.day)ch*=1.5;
 if(n.reg&&(S.regs[n.reg]||0)>=2)ch*=1.4;               // people who know you stop more often
 if(boosted)ch*=2.2;
 if(S.hunger<30)ch*=.8;
 if(S.sleep<30)ch*=.75;
 if(S.heart<30)ch*=.85;
 if(S.clean<30)ch*=(S.zone<=2?1.25:.5);
 if(Math.random()<ch){n.state='give';n.t=.55;}
}
function doDonate(n){
 let amt=ri(TYPES[n.type].amt[0],TYPES[n.type].amt[1])*ZONES[S.zone].pay*zonePrimeMul();
 const guest=v5Guest(n);if(guest)amt*=ri(4,10);
 if(!S.firstDonation){amt=Math.max(amt,ri(8,12));S.firstDonation=true;}
 if(S.monkDay&&S.zone===2)amt*=3;
 const wx=currentWx(),ev=eventHere();
 if(S.rain)amt*=wx.donate;
 if(ev)amt*=ev.donate;
 if(n.reg&&(S.regs[n.reg]||0)>=FRIEND_AT)amt*=1.5;
 if(n.groupMul&&n.groupMul>1)amt*=n.groupMul;
 const floorAmt=Math.round(12*grace());
 if(floorAmt>0&&amt<floorAmt)amt=floorAmt;
 amt=Math.max(1,Math.round(amt))+flatBonus();
 S.money+=amt;S.earned+=amt;S.total+=amt;S.donors++;if(S.zone!==3)S.earnedOffSiam=(S.earnedOffSiam||0)+amt;
 unlockAch('first');checkMoneyAch();
 if(guest){S.heart=clamp(S.heart+10,0,100);SFX.big();toast('🌟 '+tx(guest.name)+L(' แวะให้ ',' stopped and gave ')+fmt(amt)+'!');}
 else if(amt>=100){S.heart=clamp(S.heart+6,0,100);SFX.big();toast('💸 '+tx(TYPES[n.type].label)+L(' ให้ ',' gave ')+fmt(amt)+'!!');}
 else{SFX.coin();if(amt>=20)S.heart=clamp(S.heart+2,0,100);}
 if(n.reg)regularGave(n,amt);
 FX.push({k:'coin',x:n.x,y:96,tx:PX+7,ty:112,t:0});
 FX.push({k:'txt',x:n.x,y:92,t:0,txt:'+'+amt,c:guest?'#fff176':amt>=100?'#ffe95e':'#ffd85e'});
}
function inReach(n){return !n.rolled&&n.state==='walk'&&Math.abs(n.x-PX)<REACH;}
function payersInReach(){return NPCS.filter(n=>inReach(n)&&TYPES[n.type]&&TYPES[n.type].ch>0);}
function waiCooldown(){return (S.up.cup?1.0:1.8)*(S.heart<30?1.6:S.heart<55?1.2:1);}
function doWai(){
 if(paused||S.waiCD>0)return;
 S.waiCD=waiCooldown();S.waiT=1.3;waiAnim=.6;SFX.wai();vibrate(15);
 const inRange=NPCS.filter(n=>inReach(n)&&TYPES[n.type]);
 const payers=inRange.filter(n=>TYPES[n.type].ch>0);
 const monks=inRange.filter(n=>n.type==='monk');
 const k=payers.length,groupMul=k>=3?2.8:k===2?1.8:1;
 payers.forEach(n=>{n.rolled=true;n.groupMul=groupMul;tryDonate(n,true);});
 monks.forEach(n=>{n.rolled=true;n.waiedByPlayer=true;tryDonate(n,true);});
 if(k>=2){
  S.groupsTotal=(S.groupsTotal||0)+1;S.groupBest=Math.max(S.groupBest||0,k);
  if(S.groupsTotal>=50)unlockAch('group50');
  chordSfx(k);vibrate(k>=3?[30,40,60]:40);
  FX.push({k:'big',x:PX,y:66,t:0,txt:'×'+groupMul+(k>=3?'!!':'!'),c:k>=3?'#fff176':'#ffd35e'});
  toast((k>=3?'🙏🙏🙏 ':'🙏🙏 ')+L('ไหว้ทีเดียวโดน '+k+' คน · ได้ ×'+groupMul,'One wai, '+k+' people · ×'+groupMul));
 }
 if(k>=3){S.group3Today=(S.group3Today||0)+1;unlockAch('group3');}
 if(k+monks.length===0&&!S.emptyWaiTip){
  S.emptyWaiTip=true;
  toast(L('🙏 ยังไม่มีใครอยู่ในวงทอง · รอให้คนเดินเข้ามา 2–3 คนก่อนแล้วค่อยไหว้','🙏 Nobody inside the golden circle yet · wait for 2–3 people, then beg once'));
 }
}

/* ================= time & world ================= */
function passTime(min){
 for(let i=0;i<min;i++){
  S.time+=1;
  if(S.time>=1440){S.time=1439.5;break;}
  if(S.fullT>0)S.fullT=Math.max(0,S.fullT-1);
  S.hunger=clamp(S.hunger-0.0375*hungerRate(),0,100);
  S.sleep=clamp(S.sleep-0.0325*(S.up.mat?0.78:1),0,100);
  S.clean=clamp(S.clean-(S.rain?0.0625:0.025)*(S.up.hat?0.6:1)*(S.up.mat?0.85:1),0,100);
  const hr=Math.floor(S.time/60);
  if(hr!==S.lastHour){S.lastHour=hr;hourlyEvent(false);}
 }
}
function updateRain(){
 const raining=S.rainStart>=0&&S.time>=S.rainStart&&S.time<S.rainStart+S.rainLen;
 if(raining&&!S.rain){S.rain=true;toast(S.weather.today==='storm'?L('⛈️ พายุเข้า! คนแทบหายหมด รีบหาที่กำบัง','⛈️ Storm! The street empties, find cover'):L('🌧️ ฝนตก คนน้อยลง แต่คนที่หยุดมักให้มากขึ้น','🌧️ Rain: fewer people, but those who stop give more'));}
 if(!raining&&S.rain){S.rain=false;toast(L('🌤️ ฝนหยุดแล้ว','🌤️ The rain stopped'));}
}
function hourlyEvent(live){
 updateRain();
 const ev=eventHere();
 if(ev&&ev.id==='fooddrive'&&S.foodDriveDay!==S.day){S.foodDriveDay=S.day;S.hunger=clamp(S.hunger+30,0,100);S.heart=clamp(S.heart+5,0,100);S.ateToday=true;
  toast(L('🍱 จุดแจกอาหารแถวนี้ ได้ข้าวฟรีหนึ่งกล่อง','🍱 A food drive nearby: one free meal'));}
 if(live&&zoneHazard())return true;
 if(live&&[3,5,7,8].includes(S.zone)&&S.day>=2&&Math.random()<0.025){openBoss();return true;}
 if(live){
  const sr=Math.random();
  const jobs=(S.up.shirt&&S.outfit==='clean'?0.04:0)+(hasMile('idcard')?0.03:0);
  if(!S.dog&&S.day>=2&&sr<0.02){openDog();return true;}
  else if([1,3,4,5,6].includes(S.zone)&&sr<0.035){openCoyote();return true;}
  else if(S.day>=3&&sr<0.055){openTVShow();return true;}
  else if(sr<0.075+jobs){openFanRepair();return true;}
 }
 if(Math.random()>=.14)return false;
 const h=S.time/60,z=S.zone,r=Math.random();
 if(S.hot&&r<.3){S.hunger=clamp(S.hunger+8,0,100);S.heart=clamp(S.heart+8,0,100);S.sleep=clamp(S.sleep+6,0,100);
  SFX.ok();toast(L('🧊 ร้อนขนาดนี้... มีคนใจดียื่นน้ำเย็นให้ ชื่นใจ!','🧊 In this heat... a kind soul hands you a cold drink!'));return false;}
 if(z===1&&r<.5){S.hunger=clamp(S.hunger+40,0,100);S.heart=clamp(S.heart+5,0,100);S.ateToday=true;
  SFX.ok();toast(L('🍚 แม่ค้าใจดีให้ข้าวฟรีหนึ่งถุง!','🍚 A kind vendor gives you free food!'));return false;}
 if(z>=3&&r<.5&&h>=10&&S.day>=3){spawnNPC('rich');toast(L('👀 มีเสี่ยเดินมาแถวนี้...','👀 A rich guy is walking by...'));return false;}
 if(r<.7){const c=ri(5,20);S.money+=c;S.earned+=c;SFX.coin();checkMoneyAch();
  toast(L('🪙 เจอเหรียญตกอยู่ ','🪙 Found dropped coins ')+fmt(c)+'!');return false;}
 S.heart=clamp(S.heart+12,0,100);
 toast(L('🐕 หมาจรมาคลอเคลียแก้เหงา (+กำลังใจ)','🐕 A stray dog cuddles up, easing loneliness (+spirit)'));
 return false;
}
function update(dt){
 anim+=dt;waiAnim=Math.max(0,waiAnim-dt);
 autoSaveT+=dt;if(autoSaveT>=10){autoSaveT=0;saveGame();}
 S.time+=dt*MINPS;
 if(S.time>=1440){endDay(L('ดึกมากแล้ว... หลับไปเองข้างถนน','Very late... you doze off on the street'));return;}
 const hr=Math.floor(S.time/60);
 if(hr!==S.lastHour){S.lastHour=hr;if(hourlyEvent(true))return;}
 if(paused)return;

 const gmin=dt*MINPS,wx=currentWx(),wxOn=S.rain||S.weather.today==='pm25'||S.weather.today==='sunny';
 if(S.fullT>0)S.fullT=Math.max(0,S.fullT-gmin);
 S.hunger=clamp(S.hunger-dt*.30*hungerRate(),0,100);
 S.sleep=clamp(S.sleep-dt*.26*(S.hot?1.4:1)*(wxOn?wx.sleep:1),0,100);
 S.clean=clamp(S.clean-dt*(S.rain?.5:.20)*(S.up.hat?.6:1)*(S.hot?1.7:1),0,100);
 if(S.smog)S.heart=clamp(S.heart-dt*.03,0,100);
 // staying put in one zone for days wears you down; moving around keeps things fresh
 const over=(S.zoneStreak&&S.zoneStreak.days||1)-1;
 if(over>0)S.heart=clamp(S.heart-dt*.016*Math.min(3,over),0,100);
 if(S.hunger<=0){faint();return;}
 if(S.sleep<=0){passOut();return;}

 let risk=ZONES[S.zone].risk*(S.up.speaker?1.35:1);
 if(S.clean<30&&S.zone>=3)risk*=1.6;
 if(S.up.shirt&&S.outfit==='clean')risk*=0.6;
 if(hasMile('idcard'))risk*=0.8;
 if(S.rain)risk*=wx.heat;
 if(risk>0)risk*=streetVeteranRisk();
 S.heat=risk>0?clamp(S.heat+dt*risk,0,100):clamp(S.heat-dt*2.5,0,100);
 if(SPEED>1&&(S.heat>=70||S.hunger<=22||S.sleep<=22||S.inspector)){
  resetSpeed();toast(L('⚠️ ลดความเร็วอัตโนมัติ: มีอันตรายหรือร่างกายอ่อนแรง','⚠️ Auto-slowed: danger or critical condition'));
 }
 if(S.heat>=100&&!S.inspector)spawnInspector();

 S.waiCD=Math.max(0,S.waiCD-dt);S.waiT=Math.max(0,S.waiT-dt);S.petCD=Math.max(0,S.petCD-dt);
 trackPeak();checkQuest();tutTick();
 GCOINS.forEach(g=>g.t+=dt);GCOINS=GCOINS.filter(g=>g.t<22);
 const crowd=NPCS.filter(n=>TYPES[n.type].ch>0).length;
 if(crowd<=1&&GCOINS.length<2&&Math.random()<dt*0.10)GCOINS.push({x:rand(16,100),y:rand(106,112),val:ri(1,4),t:0});

 S.spawnT-=dt;
 const ev=eventHere();
 const tr=trafficAt(S.zone)*(S.rain?.45*wx.npc/.72:1)*trafficMul()*(ev?ev.npc:1)*(inPrime()?1.15:1);
 if(S.spawnT<=0&&NPCS.length<11){S.spawnT=rand(.45,1.0)/Math.max(tr,.1);spawnNPC();}

 for(let i=NPCS.length-1;i>=0;i--){
  const n=NPCS[i];n.frame+=dt*7;
  if(n.state==='walk'){
   n.x+=n.dir*n.sp*dt;
   // people who walk all the way past without a wai may still drop a coin on their own
   if(!n.rolled&&(n.dir>0?n.x>PX+REACH:n.x<PX-REACH)){n.rolled=true;if(TYPES[n.type].ch>0||n.type==='monk')tryDonate(n,false);}
   if(n.type==='inspector'&&Math.abs(n.x-PX)<6){startChase();return;}
   if(n.x<-12||n.x>GW+12)NPCS.splice(i,1);
  }else{
   n.t-=dt;
   if(n.t<=0){
    if(n.state==='give')doDonate(n);
    if(n.state==='bless'){
     const merit=n.waiedByPlayer?9:3;S.heart=clamp(S.heart+merit,0,100);SFX.ok();
     if(n.waiedByPlayer){S.meritCount=(S.meritCount||0)+1;S.meritToday=(S.meritToday||0)+1;
      if(S.meritCount===1||S.meritCount%10===0)toast('🙏 '+L('ไหว้พระ ใจสงบขึ้น · ทำบุญมาแล้ว '+S.meritCount+' ครั้ง','You paid respects, your spirit lifts · '+S.meritCount+' times so far'));}
     FX.push({k:'txt',x:n.x,y:90,t:0,txt:L('✨สาธุ','✨bless'),c:'#ffe95e'});
    }
    n.state='walk';n.groupMul=1;n.waiedByPlayer=false;
   }
  }
 }
 for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;
  if((f.k==='coin'&&f.t>.5)||(f.k==='txt'&&f.t>1.1)||(f.k==='hrt'&&f.t>.9)||(f.k==='big'&&f.t>1.2))FX.splice(i,1);}
 if(FX.length>48)FX.splice(0,FX.length-48);
 runToast(dt);
}

/* ================= chase ================= */
function finChase(ok){
 if(!chase)return;
 const c=chase;chase=null;clearInterval(c.iv);closeModal('mChase');
 S.inspector=false;NPCS=[];
 if(ok){
  S.escapesToday=(S.escapesToday||0)+1;
  const stay=S.escapesToday===1||(grace()>0&&S.escapesToday<=2);
  unlockAch('escape');SFX.ok();
  if(stay){S.heat=15;
   msgBox(L('🏃 หนีรอดหวุดหวิด!','🏃 Narrow escape!'),L('วิ่งเข้าซอยข้าง ๆ หมอบรอจนเทศกิจผ่านไป...<br><b>ยังอยู่ที่เดิมได้</b> แต่ต้องระวังตัวมากขึ้น<br>เจ้าสตางค์: "เมี๊ยว~ ขาแข็งแรงดีนี่"','You duck into a side alley and wait it out...<br><b>You keep your spot</b>, but stay low from now on<br>Satang: "Meow~ strong legs you got there"'));
  }else{S.heat=20;S.zone=0;
   msgBox(L('🏃 หนีรอด แต่โดนไล่ที่','🏃 Escaped, but chased out'),L('รอบนี้เขาจำหน้าได้แล้ว ไล่จนต้องหอบมาถึง<b>สะพานลอย</b>...<br>เจ้าสตางค์: "เมี๊ยว~ วันนี้โดนสองรอบแล้วนะ"','They recognize you now and pushed you to the <b>Skywalk</b>...<br>Satang: "Meow~ that is twice today"'));
  }
 }else{
  S.caughtToday=true;const fine=Math.floor(lossBase()*.3);S.money-=fine;S.spent+=fine;S.heat=0;S.zone=0;
  S.heart=clamp(S.heart-10,0,100);SFX.bad();
  msgBox(L('😵 โดนจับได้!','😵 Caught!'),L('โดนยึดเงินไป ','Fined ')+'<b style="color:#ff8a7a">'+fmt(fine)+'</b>'+L('<br>และถูกเชิญออกจากพื้นที่ กลับมาตั้งหลักที่สะพานลอย','<br>and escorted out. Back to the Skywalk to regroup'));
 }
}

/* ================= day cycle ================= */
function sumLine(label,val,color){return '<div class="sumline"><span>'+label+'</span><span'+(color?' style="color:'+color+'"':'')+'>'+val+'</span></div>';}
function endDay(reasonMsg){
 paused=true;NPCS=[];S.inspector=false;
 checkQuestEndDay();
 const starvedToday=!S.ateToday&&S.hunger<28;
 if(starvedToday)S.brokeDays=(S.brokeDays||0)+1;else S.brokeDays=0;
 if(S.brokeDays>=3){
  endGame('starve',false,L('⚰️ อดตายข้างถนน','⚰️ Starved on the Street'),
   L('สามวันแล้วที่แทบไม่ได้กินอะไร...<br>เจ้าสตางค์คาบปลาแห้งมาวางข้างตัวคุณ แต่สายไปแล้ว 🐱<br><br><i>เสี่ยหมูผู้เคยกินหูฉลามทุกมื้อ จากไปโดยไม่มีข้าวสักเม็ด</i>',
     'Three days with almost nothing to eat...<br>Satang drops a dried fish beside you, but it\'s too late 🐱<br><br><i>Boss Moo, who once feasted on shark fin, dies without a grain of rice.</i>'));
  return;
 }
 if(reasonMsg)toast(reasonMsg);
 // evening income from the juice cart
 let cart=0;
 if(hasMile('cart')){cart=ri(80,220)*(S.rain?.6:1)*(isWeekend()?1.2:1);cart=Math.round(cart);S.money+=cart;S.earned+=cart;S.total+=cart;S.cartLast=cart;}
 const q=questDef();
 const net=S.earned-S.spent,m=nextMile();
 let h=sumLine('💰 '+L('รายได้วันนี้','Income today'),'+'+fmt(S.earned),'#8fe58a')+
  (cart?sumLine('🍊 '+L('รถเข็นน้ำส้มตอนเย็น','Juice cart this evening'),'+'+fmt(cart),'#ffb14e'):'')+
  sumLine('💸 '+L('รายจ่ายวันนี้','Spending today'),'-'+fmt(S.spent),'#ff8a7a')+
  sumLine('🙏 '+L('ผู้ใจบุญ','Donors'),S.donors+L(' คน',' people'))+
  sumLine('👛 '+L('เงินในกระเป๋า','Cash on hand'),fmt(S.money),'#ffd85e');
 if(m)h+=sumLine(m.icon+' '+tx(m.name),fmt(Math.min(S.money,m.price))+' / '+fmt(m.price),S.money>=m.price?'#8fe58a':null);
 if(q)h+=sumLine('🎯 '+L('ภารกิจแมว','Cat mission'),S.quest.done?L('สำเร็จ ✓','done ✓'):L('พลาด ✗','missed ✗'),S.quest.done?'#8fe58a':'#ff8a7a');
 if(S.brokeDays>0)h+='<div class="catline" style="border-color:#ff6a6a;color:#ff9b9b">⚠️ '+L('อดอาหารวันที่ '+S.brokeDays+'/3 · พรุ่งนี้ต้องหาอะไรกินให้ได้','Starvation day '+S.brokeDays+'/3 · eat something tomorrow')+'</div>';
 if(hasMile('phone')){
  const tw=WX[S.weather.tomorrow]||WX.cloudy;
  h+='<div class="catline">📱 '+L('พรุ่งนี้: ','Tomorrow: ')+tw.icon+' '+tx(tw.name)+' · '+tx(tw.desc)+'</div>';
 }
 $('sumDay').textContent=S.day;$('sumBody').innerHTML=h;
 showEta(0);
 $('catTip').textContent=L('เจ้าสตางค์: "','Satang: "')+tx(CAT_TIPS[S.tipIdx%CAT_TIPS.length])+'"';S.tipIdx++;
 // the community ending is offered, never forced
 const r=$('sumRoutes');r.innerHTML='';
 if(S.day>=30&&friendCount()>=4&&!S.communityAsked){
  r.innerHTML='<div class="catline" style="border-color:#8fe58a">🤝 '+L('เพื่อนขาประจำ '+friendCount()+' คนชวนคุณไปอยู่ด้วยกัน','Your '+friendCount()+' regular friends invite you to stay with them')+'</div>'+
   '<button class="ghostbtn" id="btnCommunity">'+L('🏘️ ไปอยู่กับเพื่อน (จบเรื่อง)','🏘️ Go with them (ending)')+'</button>';
  $('btnCommunity').onclick=()=>{S.communityAsked=true;communityEnding();};
 }
 openModal('mSum');
}
function nextDay(){
 const nights=S.day;
 S.day++;S.time=6*60;S.lastHour=6;S.sleep=100;
 if(S.up.box)S.heart=clamp(S.heart+3,0,100);
 S.hunger=clamp(S.hunger-18,0,100);S.clean=clamp(S.clean-8,0,100);
 if(hasMile('room')){
  if(S.money>=40){S.money-=40;S.spent=40;S.clean=Math.max(S.clean,90);S.heart=clamp(S.heart+6,0,100);S.roomLast='ok';}
  else{S.heart=clamp(S.heart-8,0,100);S.roomLast='late';toast(L('🛏️ ค่าห้องไม่พอคืนนี้ ต้องนอนข้างถนนอีกคืน','🛏️ Not enough for rent, another night on the street'));}
 }else S.spent=0;
 S.heat=0;S.earned=0;S.donors=0;S.ateToday=false;S.escapesToday=0;S.caughtToday=false;S.group3Today=0;S.meritToday=0;S.earnedOffSiam=0;
 if(!hasMile('room')||S.roomLast!=='ok')S.spent=0;
 rollDayWeather(false);
 S.monkDay=(S.day%7===3);
 // zone streak: one day in the same place is fine, more wears you down
 if(!S.zoneStreak||S.zoneStreak.z!==S.zone)S.zoneStreak={z:S.zone,days:1};else S.zoneStreak.days++;
 if(S.zoneStreak.days>=3)toast(L('😮‍💨 นั่งที่เดิมมา '+S.zoneStreak.days+' วันแล้ว คนเริ่มชินหน้า ใจห่อเหี่ยว · ลองย้ายที่ดู','😮‍💨 '+S.zoneStreak.days+' days in the same spot, people tune you out · try moving'));
 if(S.day>=7)unlockAch('week');
 if(S.day>=365)unlockAch('forever');
 closeModal('mSum');saveGame();
 if(S.monkDay)toast(L('🌕 วันนี้วันพระ! หน้าวัดรายได้ ×3','🌕 Holy day today! Temple pays ×3'));
 if(S.day>=2&&Object.keys(S.visited).length<=1&&!S.zoneHinted){S.zoneHinted=true;
  toast(L('🐱 "ที่นี่คนน้อยนะ ลองกด 🗺️ ย้ายไปที่ที่มีช่วงคนเยอะดูสิ เมี๊ยว"','🐱 "Not many people here. Tap 🗺️ and go where the crowds are, meow!"'));}
 rollQuest();
 if(S.dog){const c=Math.min(10,S.money);S.money-=c;S.spent+=c;
  if(c<10){S.heart=clamp(S.heart-6,0,100);toast(L('🐕 เงินไม่พอค่าอาหารไอ้ด่าง... มันมองคุณเศร้า ๆ','🐕 Not enough for Ai Dang\'s food... it looks at you sadly'));}
  else toast(L('🐕 แบ่งข้าวให้ไอ้ด่าง -฿10','🐕 Fed Ai Dang -฿10'));}
 const w=currentWx();toast(w.icon+' '+L('วันนี้: ','Today: ')+tx(w.name)+' · '+tx(w.desc));
 const ev=currentEvent();if(ev)toast(ev.icon+' '+tx(ev.name)+' · '+ev.zones.map(z=>ZONES[z].icon).join(' '));
 if(isPayday())toast(L('💸 สิ้นเดือน เงินเดือนออก! คนใจป้ำทั้งเมือง','💸 Payday! The whole city is generous'));
 else if(weekday()===0)toast(L('😩 วันจันทร์... คนหงุดหงิด ให้เงินยาก','😩 Monday... grumpy crowds, less giving'));
 return nights;
}
function faint(){
 paused=true;const lost=Math.floor(lossBase()*.15);S.money-=lost;S.spent+=lost;
 S.hunger=45;S.heart=clamp(S.heart-12,0,100);SFX.bad();
 msgBox(L('😵 เป็นลมเพราะหิว!','😵 Fainted from hunger!'),L('พลเมืองดีพาส่งโรงพยาบาล...<br>ระหว่างสลบเงินหายไป ','A good samaritan takes you to hospital...<br>While out cold you lost ')+fmt(lost)+L('<br><span class="small">อย่าปล่อยให้แถบอิ่มหมดอีกนะ</span>','<br><span class="small">Don\'t let the food bar run out again</span>'));
}
function passOut(){
 paused=true;SFX.bad();
 if(hasMile('room')){
  msgBox(L('😴 หลับคาที่!','😴 Passed out!'),L('ง่วงจนหลับไปข้างทาง... โชคดีที่เงินเก็บอยู่ในห้องเช่า ไม่โดนฉก','So sleepy you collapsed... luckily your savings are in your room, nothing stolen'),()=>endDay());
  return;
 }
 const lost=Math.floor(S.money*.1);S.money-=lost;S.spent+=lost;
 msgBox(L('😴 หลับคาที่!','😴 Passed out!'),L('ง่วงจนสลบไปข้างทาง...<br>ตื่นมาเงินหายไป ','So sleepy you collapsed on the pavement...<br>Woke up missing ')+fmt(lost)+L(' (โดนฉก!)',' (pickpocketed!)'),()=>endDay());
}

/* ================= endings ================= */
function endStats(){
 return '<div style="margin-top:8px">'+
  sumLine(L('รอดชีวิต','Survived'),S.day+L(' วัน',' days'))+
  sumLine(L('เส้นทางชีวิต','Life path'),MILES.map((m,i)=>i<(S.ms||0)?m.icon:'·').join(' '))+
  sumLine(L('ไหว้เป็นกลุ่มสำเร็จ','Group wais'),(S.groupsTotal||0)+L(' ครั้ง',' times'))+
  sumLine(L('เพื่อนขาประจำ','Regular friends'),friendCount()+L(' คน',''))+
  sumLine(L('รายได้รวม','Total earned'),fmt(S.total))+
  sumLine('📖 '+L('ตอนจบที่เจอ','Endings found'),endingsSeen()+'/'+ENDINGS.length)+'</div>';
}
function endGame(key,win,titleHTML,bodyHTML){
 paused=true;NPCS=[];S.inspector=false;bgmStop();clearSave();resetSpeed();trackPeak();
 if(chase){clearInterval(chase.iv);chase=null;}
 const id=ENDING_ALIAS[key]||key;
 recordRun(id);
 if(key!==id)unlockAch(key,true);
 unlockAch(id,true);
 const fresh=!ENDS[id];ENDS[id]=ENDS[id]||Date.now();try{localStorage.setItem(ENDINGS_KEY,JSON.stringify(ENDS));}catch(e){}
 if(win)SFX.win();else SFX.bad();
 const e=ENDINGS.find(x=>x.id===id);
 $('endTitle').innerHTML=titleHTML;
 $('endBody').innerHTML=bodyHTML+(fresh&&e?'<div class="catline" style="border-color:#f5a623">📖 '+L('ตอนจบใหม่: ','New ending: ')+e.icon+' '+tx(e.name)+'</div>':'')+
  (fresh&&endingsSeen()===3?'<div class="catline" style="border-color:#8fe58a">🌱 '+L('ปลดล็อก New Game+ แล้ว ชาติหน้าเริ่มด้วยทุนติดตัว','New Game+ unlocked: your next life starts with a little head start')+'</div>':'')+endStats();
 closeAllModals();refreshContinue();openModal('mEnd');
}
function homeEnding(){
 unlockAch('home',true);
 endGame('home',true,L('🏡 กลับบ้าน','🏡 Going Home'),
  L('รถ บขส. เที่ยวเช้าออกจากหมอชิต เจ้าสตางค์นอนขดอยู่บนตัก<br>แม่ยืนรอที่ปากซอย ไม่ถามสักคำว่าหายไปไหนมา แค่ยื่นข้าวเหนียวห่อใบตองให้<br><br>คุณเคยมีคฤหาสน์ รถหรู ลูกน้องเต็มบ้าน<br>วันนี้มีแค่เงินที่หามาเองทุกบาท... และนั่นมันรู้สึกดีกว่าเยอะ<br><span class="small">ป้ายเก่าบนรถเข็นยังเขียนว่า <b style="color:#ffb14e">"ผมจะกินน้ำส้มทุกวัน" 🍊</b></span>',
    'The morning coach pulls out of Mo Chit, Satang curled up on your lap.<br>Mum is waiting at the end of the lane. She doesn\'t ask where you\'ve been, just hands you sticky rice wrapped in a banana leaf.<br><br>You once had a mansion, luxury cars, a house full of flunkies.<br>Today you have only money you earned yourself, every baht... and it feels far better.<br><span class="small">The old sign on the cart still reads <b style="color:#ffb14e">"I\'ll drink orange juice every day" 🍊</b></span>'));
}
function communityEnding(){
 unlockAch('community',true);
 const names=Object.entries(S.regs||{}).filter(([,v])=>v>=FRIEND_AT).map(([k])=>tx(regDef(k).name)).slice(0,4).join(', ');
 endGame('community',true,L('🤝 ชุมชนเลี้ยงคน','🤝 Taken In'),
  L('คืนนั้น '+names+' มาหาคุณพร้อมกัน<br>ป้าจัดห้องหลังร้านให้ ลุงหางานยกของในตลาดให้ ส่วนน้อง ๆ ช่วยสอนใช้มือถือ<br><br>ไม่มีใครถามว่าคุณเคยเป็นใคร<br>รู้แค่ว่าคนที่นั่งไหว้ทุกเช้าคนนี้ เป็นเพื่อนบ้านของพวกเขาแล้ว 🐱',
    'That night '+names+' come to see you together.<br>One clears the back room of a shop for you, another finds you work hauling crates at the market, the younger ones teach you to use a phone.<br><br>Nobody asks who you used to be.<br>They only know the person who sat and begged every morning is their neighbour now 🐱'));
}

/* ================= daily cat mission ================= */
function rollQuest(){
 S.petToday=0;S.bottleToday=0;S.movedToday=0;S.group3Today=0;S.meritToday=0;S.earnedOffSiam=0;
 const i1=ri(0,DQUESTS.length-1);let i2=ri(0,DQUESTS.length-1);while(i2===i1)i2=ri(0,DQUESTS.length-1);
 const q1=DQUESTS[i1],q2=DQUESTS[i2];
 msgChoice(L('🐱 ภารกิจเช้านี้','🐱 This morning\'s mission'),L('เจ้าสตางค์: "เลือกเอาอย่างนึงนะ เมี๊ยว~ ทำสำเร็จมีรางวัล"','Satang: "Pick one, meow~ finish it for a reward"'),
  [['🎯 '+tx(q1.desc)+' <span class="small">(+'+fmt(q1.rw.money)+')</span>',()=>{S.quest={id:q1.id,done:false};}],
   ['🎯 '+tx(q2.desc)+' <span class="small">(+'+fmt(q2.rw.money)+')</span>',()=>{S.quest={id:q2.id,done:false};}]]);
}

/* ================= tutorial ================= */
const TUT_KEY='kotan_tut_v1';
let TUT={wai:false,group:false,food:false,map:false,goal:false};
try{TUT=Object.assign(TUT,JSON.parse(localStorage.getItem(TUT_KEY)||'{}'));}catch(e){}
function tutEl(k){return k==='wai'||k==='group'?$('btnWai'):k==='food'?$('btnFood'):k==='map'?$('btnMap'):$('goalRow');}
function tutDone(k){TUT[k]=true;try{localStorage.setItem(TUT_KEY,JSON.stringify(TUT));}catch(e){}
 const el=tutEl(k);if(el.dataset.tut===k){el.classList.remove('tut');const t=el.querySelector('#tutTip');if(t)t.remove();delete el.dataset.tut;}}
function tutShow(k,txt){
 const el=tutEl(k);if(TUT[k]||el.classList.contains('tut'))return;
 el.classList.add('tut');el.dataset.tut=k;
 const tip=document.createElement('div');tip.id='tutTip';tip.textContent=txt;el.appendChild(tip);
}
function tutTick(){
 if(paused)return;
 const k=payersInReach().length;
 if(!TUT.wai&&k>=1)tutShow('wai',L('มีคนอยู่ในวงทองแล้ว กดไหว้เลย 🙏','Someone is in the golden circle. Tap to beg 🙏'));
 else if(TUT.wai&&!TUT.group&&k>=2)tutShow('group',L('2 คนพร้อมกัน! ไหว้ตอนนี้ได้ ×1.8','Two at once! Beg now for ×1.8'));
 if(!TUT.food&&S.hunger<35)tutShow('food',L('หิวแล้ว! กดกินข้าว','Hungry! Tap to eat'));
 if(!TUT.map&&S.day>=2&&S.time>7*60)tutShow('map',L('แต่ละที่มีช่วงคนเยอะต่างกัน ลองเปิดแผนที่','Each place has its own busy hours. Open the map'));
 if(!TUT.goal&&S.money>=200)tutShow('goal',L('เป้าหมายแรก: ทำบัตรประชาชนใหม่','First step: a new ID card'));
}

/* ================= panels ================= */
function buildMap(){
 const el=$('mapList');
 let h='<p class="small center" style="margin-bottom:4px">'+L('⭐ = ตอนนี้อยู่ในช่วงคนเยอะ (ได้ ×1.8) · 🚶 เดินฟรีแต่เสียเวลาและแรง','⭐ = busy hours right now (×1.8 pay) · 🚶 walking is free but costs time and energy')+'</p>';
 ZONES.forEach((z,i)=>{
  const here=i===S.zone,km=here?0:distKm(S.zone,i),cost=here?0:fare(km),canWalk=km<=WALK_MAX_KM,prime=inPrime(i);
  const riskTxt=z.risk===0?L('ไม่มี','none'):z.risk<1?L('ต่ำ','low'):z.risk<2?L('กลาง','med'):L('สูงมาก','very high');
  const ev=currentEvent();const evHere=ev&&ev.zones.includes(i);
  h+='<div class="card'+(prime&&!here?' next':'')+'"><div class="ttl"><span>'+z.icon+' '+tx(z.name)+(prime?' ⭐':'')+'</span>'+
   (here?'<span class="tag now">'+L('อยู่ที่นี่','here')+'</span>':'<span class="tag">'+'★'.repeat(z.stars)+'</span>')+'</div>'+
   '<div class="sub" style="color:#ffd85e">🕐 '+primeLabel(i)+'</div>'+
   (evHere?'<div class="sub" style="color:#8fe58a">'+ev.icon+' '+tx(ev.name)+'</div>':'')+
   '<div class="sub">'+tx(z.desc)+' · '+L('เสี่ยงเทศกิจ','officer risk')+': '+riskTxt+'</div>'+
   (here?'':'<div class="sub" style="color:#9fd8ff">📍 '+fmtDist(km)+'</div><div class="rowbtns">'+
    '<button data-z="'+i+'" data-m="walk" '+(canWalk?'':'disabled')+'>'+(canWalk?'🚶 '+fmtMin(walkMin(km)):L('🚶 ไกลเกินเดิน','🚶 Too far'))+'</button>'+
    '<button data-z="'+i+'" data-m="ride" '+(S.money<cost?'disabled':'')+'>'+rideIcon(km)+' '+fmt(cost)+' · '+fmtMin(rideMin(km))+'</button></div>')+'</div>';
 });
 el.innerHTML=h;
 el.querySelectorAll('button[data-z]').forEach(b=>b.addEventListener('click',()=>{
  if(b.disabled)return;
  const z=+b.dataset.z,km=distKm(S.zone,z);
  if(b.dataset.m==='ride'){const cost=fare(km);if(S.money<cost)return;S.money-=cost;S.spent+=cost;passTime(rideMin(km));}
  else{if(km>WALK_MAX_KM)return;passTime(walkMin(km));S.sleep=clamp(S.sleep-km*0.9,0,100);}
  S.zone=z;NPCS=[];S.heat*=.25;S.inspector=false;markVisited(z);S.movedToday=(S.movedToday||0)+1;
  closeModal('mMap');SFX.ok();
  toast(L('📍 มาถึง ','📍 Arrived: ')+ZONES[z].icon+' '+tx(ZONES[z].name)+(inPrime()?L(' · ⭐ ช่วงคนเยอะพอดี!',' · ⭐ right in the busy hours!'):''));
 }));
}
function buildFood(){
 const el=$('foodList');
 let h='<p class="small center" style="margin-bottom:4px">'+L('🍽️ อิ่มนาน: หิวช้าลง · ดูมีแรง คนให้ง่ายขึ้น','🍽️ While full: hunger slows · you look healthier, people give more')+'</p>';
 FOODS.forEach((f,i)=>{
  h+='<div class="card"><div class="ttl"><span>'+f.icon+' '+tx(f.name)+'</span><span class="tag" style="color:#ffd85e">'+fmt(f.price)+'</span></div>'+
   '<div class="sub">+'+f.hun+L(' อิ่ม',' food')+(f.hrt?' · +'+f.hrt+L(' ใจ',' spirit'):'')+fullLabel(f.full)+' · '+riskLabel(f.risk)+'</div>'+
   '<div class="rowbtns"><button data-f="'+i+'" '+(S.money<f.price?'disabled':'')+'>'+L('สั่งเลย','Order')+'</button></div></div>';
 });
 el.innerHTML=h;
 el.querySelectorAll('button[data-f]').forEach(b=>b.addEventListener('click',()=>{
  const f=FOODS[+b.dataset.f];if(S.money<f.price)return;
  S.money-=f.price;S.spent+=f.price;S.ateToday=true;
  S.hunger=clamp(S.hunger+f.hun,0,100);S.heart=clamp(S.heart+f.hrt,0,100);S.fullT=Math.max(S.fullT,f.full);
  if(f.luxe)unlockAch('buffet');
  passTime(15);closeModal('mFood');eatOutcome(f);
 }));
}
function buildShop(){
 const el=$('shopList');
 el.innerHTML=UPGRADES.map(u=>{const owned=S.up[u.id];
  return '<div class="card"><div class="ttl"><span>'+u.icon+' '+tx(u.name)+'</span>'+
   (owned?'<span class="tag now">'+L('มีแล้ว','owned')+'</span>':'<span class="tag" style="color:#ffd85e">'+fmt(u.price)+'</span>')+'</div>'+
   '<div class="sub">'+tx(u.desc)+'</div>'+
   (owned?(u.id==='shirt'?'<div class="rowbtns"><button data-look="1">'+(S.outfit==='clean'?L('👕 ลุคสะอาด ✓ (แตะสลับ)','👕 Clean look ✓ (tap to switch)'):L('🥼 ลุคซอมซ่อ ✓ (แตะสลับ)','🥼 Ragged look ✓ (tap to switch)'))+'</button></div>':'')
    :'<div class="rowbtns"><button data-u="'+u.id+'" '+(S.money<u.price?'disabled':'')+'>'+L('ซื้อเลย','Buy')+'</button></div>')+'</div>';}).join('');
 const lk=el.querySelector('button[data-look]');
 if(lk)lk.addEventListener('click',()=>{S.outfit=S.outfit==='clean'?'rag':'clean';SFX.ok();saveGame();buildShop();});
 el.querySelectorAll('button[data-u]').forEach(b=>b.addEventListener('click',()=>{
  const u=UPGRADES.find(x=>x.id===b.dataset.u);if(!u||S.money<u.price)return;
  S.money-=u.price;S.spent+=u.price;S.up[u.id]=true;unlockAch('buy');
  if(u.id==='shirt')S.outfit='clean';
  SFX.big();toast(L('🛍️ ได้ ','🛍️ Got ')+tx(u.name)+L(' มาแล้ว!','!'));saveGame();buildShop();
 }));
}

/* ================= drawing ================= */
const ACTOR_SCALE=.76,PLAYER_SCALE=.66;
function drawPerson(n){
 const ax=n.x*P,ay=111*P;ctx.save();
 if(n.state==='give'||n.state==='bless')ctx.translate((n.dir>0?-1.5:1.5)*P,1.1*P);
 ctx.translate(ax,ay);ctx.scale(ACTOR_SCALE,ACTOR_SCALE);ctx.translate(-ax,-ay);
 p10DrawNpc(n);ctx.restore();
 if(n.reg&&!n.guest){
  const r=regDef(n.reg),known=(S.regs[n.reg]||0)>=1;
  if(r&&known){const fr=(S.regs[n.reg]||0)>=FRIEND_AT;
   ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillStyle='rgba(20,15,30,.75)';
   const label=(fr?'🤝 ':'')+tx(r.name),w=ctx.measureText(label).width+8;
   ctx.fillRect(n.x*P-w/2,74*P-11,w,13);ctx.fillStyle=fr?'#8fe58a':'#fff2c7';ctx.fillText(label,n.x*P,74*P-1);ctx.textAlign='start';}
 }
}
function drawBubble(n){
 let t='';if(n.type==='inspector')t='!';else if(n.state==='give')t='฿';else if(n.state==='bless')t='✦';else if(n.type==='office'&&n.state==='walk')t='…';if(!t)return;
 const x=Math.round(n.x+6),y=76;ctx.save();ctx.globalAlpha=.92;p10o(x,y,7,7,'#fff6d8');ctx.fillStyle=PB.ink;ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.fillText(t,(x+3.5)*P,(y+5.5)*P);ctx.restore();
}
function drawPlayer(){
 const ax=PX*P,ay=113*P;ctx.save();ctx.translate(ax,ay);ctx.scale(PLAYER_SCALE,PLAYER_SCALE);ctx.translate(-ax,-ay);
 const x=PX-12,stage=visualStage(),skin='#d99a6d',coat=stage>=3?'#d6ae4b':stage>=2?'#3c7a63':stage>=1?'#4e789d':'#555b7d';
 p10r(x+2,113,20,2,PB.shadow);
 p10o(x+2,104,9,7,'#35405d');p10o(x+13,104,9,7,'#35405d');p10r(x+1,110,10,3,'#282431');p10r(x+13,110,10,3,'#282431');
 p10o(x+5,92,14,15,coat);p10r(x+6,93,12,2,'#ffffff44');
 p10o(x+4,78,16,15,skin);p10r(x+5,79,14,2,'#ffffff33');p10o(x+4,75,16,5,'#3b2930');p10r(x+3,78,3,6,'#3b2930');p10r(x+18,78,3,6,'#3b2930');
 const mood=waiAnim>0?'happy':S.hunger<20?'shock':S.sleep<22?'tired':S.heat>70?'angry':'normal';p10Face(x+1,78,mood);
 if(stage===0){p10r(x+8,90,8,2,'#6b554e');p10r(x+9,92,6,1,'#6b554e')}
 if(waiAnim>0){p10o(x+8,94,4,10,skin);p10o(x+12,94,4,10,skin);p10o(x+9,88,6,6,skin);p10r(x+11,86,2,2,'#ffd34e')}
 else{p10o(x+1,95,5,10,skin);p10o(x+18,95,5,10,skin)}
 p10o(x+21,106,6,4,S.up.cup?'#f1d266':'#d5d9d7');
 p10PetCat(PX-28,98);if(S.dog)p10PetDog(PX+17,98);
 ctx.restore();
 if(waiAnim>0){const pulse=.55+.45*Math.sin(anim*10);ctx.save();ctx.globalAlpha=.35+.35*pulse;p10r(PX-2,86,1,1,'#ffe270');p10r(PX+3,88,1,1,'#ffe270');ctx.restore();}
}
/* the golden circle: shows exactly who one wai will reach */
function drawReach(){
 const k=payersInReach().length,ready=S.waiCD<=0;
 const pulse=.5+.5*Math.sin(anim*(k>=3?9:k>=2?6:3));
 const a=k>=3?.30+.14*pulse:k>=2?.22+.08*pulse:k===1?.14:.08;
 ctx.save();
 ctx.fillStyle='rgba(255,210,80,'+a.toFixed(3)+')';
 ctx.beginPath();ctx.ellipse(PX*P,108*P,REACH*P,5*P,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='rgba(255,226,120,'+(a+.25).toFixed(3)+')';ctx.lineWidth=2;ctx.setLineDash(ready?[6,5]:[2,6]);ctx.stroke();ctx.setLineDash([]);
 // markers over everyone the next wai will reach
 let idx=0;
 NPCS.filter(n=>inReach(n)&&(TYPES[n.type].ch>0||n.type==='monk')).sort((a,b)=>a.x-b.x).forEach(n=>{
  const y=69+Math.sin(anim*6+idx)*1;idx++;
  const c=n.type==='monk'?'#ffb84d':'#ffe270';
  p10r(n.x-1,y,3,1,c);p10r(n.x,y+1,1,1,c);
 });
 ctx.restore();
}
function drawFxBig(){
 FX.forEach(f=>{if(f.k!=='big')return;
  const t=f.t/1.2;ctx.save();ctx.globalAlpha=Math.max(0,1-t*t);
  const s=1+Math.min(1,f.t*6)*.6;ctx.font='bold '+Math.round(18*s)+'px Itim,system-ui,sans-serif';ctx.textAlign='center';
  ctx.lineWidth=4;ctx.strokeStyle='#3a1a08';ctx.strokeText(f.txt,f.x*P,(f.y-f.t*8)*P);ctx.fillStyle=f.c;ctx.fillText(f.txt,f.x*P,(f.y-f.t*8)*P);ctx.restore();});
}
function chip(cls,txt,tap){return '<span class="chip '+cls+(tap?' tap" data-tap="'+tap:'')+'">'+txt+'</span>';}
let lastChips='',lastHud='';
function render(){
 if((++CINE.rz)%20===1)cineResize();
 ctx.clearRect(0,0,cv.width,cv.height);cineSkyTop();
 ctx.save();ctx.translate(0,OFF);
 p10Sky();p10Landmark();p10Ground();cineSet();if(S.rain)drawRain();
 drawReach();
 const sorted=NPCS.slice().sort((a,b)=>a.x-b.x);sorted.forEach(drawPerson);sorted.forEach(drawBubble);
 GCOINS.forEach(g=>{p10o(g.x-1,g.y-1,3,3,'#ffd34e','#7b541c')});
 drawPlayer();drawFX();drawFxBig();
 ctx.restore();cineGrade();ctx.save();ctx.translate(0,OFF);cineLights();ctx.restore();cineLens();
 // --- HUD (only touch the DOM when something changed) ---
 const h=Math.floor(S.time/60),m=Math.floor(S.time%60),clk=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
 const mile=nextMile();
 const hud=clk+'|'+hudDayText()+'|'+Math.floor(S.money)+'|'+Math.floor(S.hunger)+'|'+Math.floor(S.sleep)+'|'+Math.floor(S.heart)+'|'+(S.ms||0)+'|'+LANG+'|'+(S.fullT>0)+(S.sickDay===S.day);
 if(hud!==lastHud){lastHud=hud;
  $('hudClock').textContent=clk;$('hudDay').textContent=hudDayText();$('hudMoney').textContent=fmt(S.money);
  setGauge('Hunger',S.hunger,(S.sickDay===S.day?'🤢':'')+(S.fullT>0?'🍽️':''));setGauge('Sleep',S.sleep,'');setGauge('Heart',S.heart,'');
  if(mile){$('goalIcon').textContent=mile.icon;$('goalName').textContent=tx(mile.name);
   $('vGoal').textContent=fmt(Math.min(S.money,mile.price))+' / '+fmt(mile.price);$('bGoal').style.width=clamp(S.money/mile.price*100,0,100)+'%';
   $('goalRow').classList.toggle('ready',S.money>=mile.price);}
 }
 // --- scene chips ---
 const L1=[],R1=[];
 L1.push(chip('zone',ZONES[S.zone].icon+' '+tx(ZONES[S.zone].name)+(S.monkDay&&S.zone===2?' 🌕×3':''),'map'));
 const w=currentWx();let wi=S.rain?w.icon:S.weather.today==='rain'||S.weather.today==='storm'?'🌥️':w.icon;if(wi==='☀️'&&isNight())wi='🌙';L1.push(chip('',wi+' '+periodName()));
 const ev=eventHere();if(ev)L1.push(chip('prime',ev.icon+' '+tx(ev.name)));
 if(inPrime())R1.push(chip('prime','⭐ '+tx(PRIME[S.zone].label)+' ×1.8'));
 if(S.heat>=35&&!S.inspector)R1.push(chip('warn'+(S.heat>=72?' hot':''),'🚨 '+Math.floor(S.heat)+'%'));
 if(S.clean<35)R1.push(chip('warn','🧼 '+L('ตัวมอม','grimy')));
 if(S.zoneStreak&&S.zoneStreak.days>=3)R1.push(chip('warn','😮‍💨 '+L('ที่เดิม ','same spot ')+S.zoneStreak.days+L(' วัน','d')));
 const chips=L1.join('')+'§'+R1.join('');
 if(chips!==lastChips){lastChips=chips;const [a,b]=chips.split('§');$('chipsL').innerHTML=a;$('chipsR').innerHTML=b;}
 const fx=S.rain?(S.weather.today==='storm'?'weatherStorm':'weatherRain'):S.smog?'weatherPm':S.hot?'weatherSunny':'';
 if($('weatherFx').className!==fx)$('weatherFx').className=fx;
 // --- hero button: how many people one wai reaches right now ---
 const k=payersInReach().length,btn=$('btnWai');
 const cls=k>=3?'g3':k===2?'g2':'';
 btn.classList.toggle('g2',cls==='g2');btn.classList.toggle('g3',cls==='g3');btn.classList.toggle('cd',S.waiCD>0.05);
 $('waiCdFill').style.width=(S.waiCD>0?clamp(S.waiCD/waiCooldown()*100,0,100):0)+'%';
 const sub=k>=3?L(k+' คนในวงทอง · ×2.8 ไหว้เลย!',k+' in the circle · ×2.8 beg now!'):k===2?L('2 คนในวงทอง · ×1.8 · รออีกคนได้ ×2.8','2 in the circle · ×1.8 · one more for ×2.8'):k===1?L('1 คน · รอให้มาเพิ่มได้คูณ','1 person · wait for more to multiply'):L('รอคนเดินเข้าวงทอง…','Waiting for people to walk in…');
 if($('waiSub').textContent!==sub)$('waiSub').textContent=sub;
}
function setGauge(k,v,extra){
 $('b'+k).style.width=clamp(v,0,100)+'%';$('v'+k).textContent=Math.floor(v)+(extra?' '+extra:'');
 $('g'+k).classList.toggle('low',v<25);
}

/* ================= language ================= */
function applyLang(){
 document.querySelectorAll('[data-th]').forEach(el=>{const v=LANG==='en'?el.dataset.en:el.dataset.th;if(v==null)return;if(el.dataset.allowHtml==='true')el.innerHTML=v;else el.textContent=v;});
 document.documentElement.lang=LANG;
 document.title=L('ขอทาน Simulator','Beggar Simulator');
 $('btnLang').innerHTML='<span>'+(LANG==='th'?FLAG_TH:FLAG_EN)+'</span><b>'+(LANG==='th'?'ไทย':'EN')+'</b>';
 refreshContinue();refreshTitleTrophy();lastHud='';lastChips='';
 if($('mLife').classList.contains('show'))buildLife();
 if($('mMore').classList.contains('show'))buildShop();
}
function setLang(l){LANG=l;try{localStorage.setItem('kotan_lang',LANG);}catch(e){}applyLang();}
function refreshContinue(){
 const s=hasSave(),b=$('btnContinue');
 if(s){b.style.display='block';b.textContent=L('▶ เล่นต่อ วันที่ ','▶ Continue, day ')+s.day;}else b.style.display='none';
}

/* ================= wiring ================= */
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));
$('btnWai').addEventListener('pointerdown',e=>{e.preventDefault();unlockAudio();
 const k=payersInReach().length;tutDone('wai');if(k>=2)tutDone('group');doWai();});
$('btnFood').addEventListener('click',()=>{if(paused)return;tutDone('food');buildFood();openModal('mFood');});
$('btnMap').addEventListener('click',()=>{if(paused)return;tutDone('map');buildMap();openModal('mMap');});
$('btnMore').addEventListener('click',()=>{if(paused)return;buildShop();openModal('mMore');});
$('btnSleep').addEventListener('click',()=>{if(paused)return;endDay();});
$('btnNextDay').addEventListener('click',()=>nextDay());
$('goalRow').addEventListener('click',e=>{if(paused)return;tutDone('goal');
 if(e.target.id==='goalBuy'){buyMile();return;}buildLife();openModal('mLife');});
$('chipsL').addEventListener('click',e=>{const t=e.target.closest('[data-tap]');if(t&&t.dataset.tap==='map'&&!paused){buildMap();openModal('mMap');}});
$('btnBath').addEventListener('click',()=>{
 if(S.money<10){toast(L('💸 ไม่มีเงินค่าห้องน้ำ (฿10)...','💸 No money for the toilet (฿10)...'));return;}
 closeModal('mMore');S.money-=10;S.spent+=10;passTime(30);S.clean=100;SFX.ok();
 toast(L('🚿 อาบน้ำห้องน้ำสาธารณะ สะอาดเอี่ยม! (-฿10)','🚿 Showered at the public toilet, squeaky clean! (-฿10)'));
});
$('btnBottle').addEventListener('click',()=>{
 closeModal('mMore');
 const repeats=S.bottleToday||0,base=ri(8,25)+(S.zone===1?6:0),gain=Math.max(3,Math.round(base*Math.pow(.72,repeats)));
 S.money+=gain;S.earned+=gain;S.total+=gain;S.hunger=clamp(S.hunger-7,0,100);S.clean=clamp(S.clean-6,0,100);
 S.bottleToday=repeats+1;S.heart=clamp(S.heart+3,0,100);passTime(60);SFX.coin();checkMoneyAch();
 toast(L('♻️ เก็บขวด 1 ชม. ขายได้ ','♻️ Collected bottles 1 hr, sold for ')+fmt(gain)+(repeats>=2?L(' (แถวนี้เริ่มหมดแล้ว)',' (this area is running dry)'):L(' (+ใจ)',' (+spirit)')));
 if(!paused&&Math.random()<0.03)findLottery();
});
$('btnSpeed').addEventListener('pointerdown',e=>{e.preventDefault();SPEED=SPEED===1?2:SPEED===2?4:1;$('btnSpeed').textContent=SPEED+'×';$('btnSpeed').classList.toggle('on',SPEED>1);SFX.ok();});
$('btnMenu').addEventListener('pointerdown',e=>{e.preventDefault();if($('mTitle').classList.contains('show'))return;closeAllModals();openModal('mMenu');});
$('mnLife').addEventListener('click',()=>{closeModal('mMenu');buildLife();openModal('mLife');});
$('mnSound').addEventListener('click',()=>{
 if(!bgmMuted&&!sfxMuted){AUDIO_PREF.music=0;AUDIO_PREF.sfx=Math.max(AUDIO_PREF.sfx,80);toast(L('ปิดเพลง เหลือเสียงเอฟเฟกต์','Music off, SFX on'));}
 else if(bgmMuted&&!sfxMuted){AUDIO_PREF.music=0;AUDIO_PREF.sfx=0;toast(L('ปิดเสียงทั้งหมด','All sound off'));}
 else{AUDIO_PREF.music=65;AUDIO_PREF.sfx=80;toast(L('เปิดเสียงครบ','All sound on'));}
 applyAudioPrefs();vibrate(20);
});
$('mnSettings').addEventListener('click',()=>{closeModal('mMenu');syncSettingsUI();openModal('mSettings');});
$('mnAch').addEventListener('click',()=>{closeModal('mMenu');buildAch();openModal('mAch');});
$('mnLang').addEventListener('click',()=>{setLang(LANG==='th'?'en':'th');});
$('mnHome').addEventListener('click',()=>{
 closeModal('mMenu');saveGame();paused=true;NPCS=[];S.inspector=false;bgmStop();resetSpeed();
 closeAllModals();refreshContinue();refreshTitleTrophy();openModal('mTitle');if(audioUnlocked&&!bgmMuted)bgmStart('title');
});
$('setMusic').addEventListener('input',e=>{AUDIO_PREF.music=Number(e.target.value);applyAudioPrefs();});
$('setSfx').addEventListener('input',e=>{AUDIO_PREF.sfx=Number(e.target.value);applyAudioPrefs();});
$('setVibrate').addEventListener('change',e=>{AUDIO_PREF.vibrate=e.target.checked;saveAudioPrefs();if(AUDIO_PREF.vibrate)vibrate(35);});
/* Saves move as a text code: file downloads are blocked inside the preview, a code works everywhere. */
function saveToCode(raw){return 'KOTAN1:'+btoa(unescape(encodeURIComponent(raw)));}
function codeToSave(t){t=String(t||'').trim();if(t.startsWith('KOTAN1:'))t=decodeURIComponent(escape(atob(t.slice(7).replace(/\s+/g,''))));return JSON.parse(t);}
function importSaveData(d){
 if(!d||!d.S||typeof d.S.day!=='number')throw new Error('Invalid save');
 localStorage.setItem(SAVE_KEY,JSON.stringify({schema:SAVE_SCHEMA,version:GAME_VERSION,S:d.S,ts:Date.now()}));
 closeAllModals();refreshContinue();openModal('mTitle');paused=true;
 toast(L('นำเข้าเซฟสำเร็จ กดเล่นต่อได้เลย','Save imported. Tap Continue to play'));
}
$('btnExportSave').addEventListener('click',()=>{
 saveGame();const raw=localStorage.getItem(SAVE_KEY);if(!raw){toast(L('ยังไม่มีเซฟให้ส่งออก','No save to export'));return;}
 let code;try{code=saveToCode(raw);}catch(e){reportError('export',e);toast(L('ส่งออกเซฟไม่สำเร็จ','Could not export save'));return;}
 try{navigator.clipboard&&navigator.clipboard.writeText(code).catch(()=>{});}catch(e){}
 msgBox(L('รหัสเซฟ','Save code'),L('เก็บรหัสนี้ไว้ แล้วนำไปวางที่ "นำเข้าเซฟ" บนเครื่องไหนก็ได้ ถ้ายังไม่ถูกคัดลอก กดค้างในกล่องเพื่อคัดลอกเอง','Keep this code and paste it into "Import save" on any device. If it was not copied, long-press the box to copy it')+
  '<textarea class="sumCopy" readonly rows="5">'+code+'</textarea>');
});
$('btnImportSave').addEventListener('click',()=>{
 msgBox(L('นำเข้าเซฟ','Import save'),L('วางรหัสเซฟที่ขึ้นต้นด้วย KOTAN1: หรือเลือกไฟล์เซฟเก่า','Paste a save code that starts with KOTAN1:, or pick an old save file')+
  '<textarea class="sumCopy" id="saveCodeIn" rows="5" placeholder="KOTAN1:..."></textarea>'+
  '<button class="bigbtn" id="btnCodeLoad">'+L('โหลดรหัสนี้','Load this code')+'</button>'+
  '<button class="ghostbtn" id="btnFilePick">'+L('เลือกไฟล์เซฟ','Pick a save file')+'</button>');
 $('btnCodeLoad').addEventListener('click',()=>{try{importSaveData(codeToSave($('saveCodeIn').value));}catch(err){toast(L('รหัสเซฟไม่ถูกต้อง','That save code is not valid'));}});
 $('btnFilePick').addEventListener('click',()=>$('fileImport').click());
});
$('fileImport').addEventListener('change',async e=>{
 const file=e.target.files&&e.target.files[0];if(!file)return;
 try{importSaveData(codeToSave(await file.text()));}catch(err){reportError('import',err);toast(L('ไฟล์เซฟไม่ถูกต้อง','Invalid save file'));}
 e.target.value='';
});
$('btnErrorClose').addEventListener('click',()=>{closeAllModals();paused=true;refreshContinue();refreshTitleTrophy();openModal('mTitle');});
$('btnEndHome').addEventListener('click',()=>{resetSpeed();newGame();closeAllModals();refreshContinue();refreshTitleTrophy();openModal('mTitle');if(audioUnlocked&&!bgmMuted)bgmStart('title');});
$('chaseBtn').addEventListener('pointerdown',e=>{
 e.preventDefault();if(!chase)return;chase.taps++;tone(400+chase.taps*30,null,.05,'square',.08);
 $('mChase').querySelector('#chaseBar i').style.width=Math.min(100,chase.taps/chase.need*100)+'%';
 if(chase.taps>=chase.need)finChase(true);
});
$('btnAch').addEventListener('click',()=>{buildAch();openModal('mAch');});
$('btnEndings').addEventListener('click',()=>{buildEndings();openModal('mEndings');});
$('btnLang').addEventListener('click',()=>{setLang(LANG==='th'?'en':'th');SFX.ok();});
$('btnContinue').addEventListener('click',()=>{
 if(!loadGame())return;
 closeModal('mTitle');paused=false;bgmStart('game');SFX.ok();
 toast(L('📂 เล่นต่อจากวันที่ ','📂 Continuing from day ')+S.day);
 if(S.migratedRefund){toast(L('🔁 เวอร์ชันใหม่ไม่มีระบบธุรกิจแล้ว ขายกิจการกับเงินฝากคืนเป็นเงินสด ','🔁 Businesses are gone in this version; your shops and savings were cashed out for ')+fmt(S.migratedRefund));delete S.migratedRefund;saveGame();}
});
let proIdx=0;
$('btnStart').addEventListener('click',()=>{
 newGame();clearSave();
 if(ngPlusReady()){S.ng=true;S.money=235;S.peakMoney=235;S.heart=65;S.clean=65;S.up.box=true;unlockAch('ngplus');}
 closeModal('mTitle');if(proSeen())endPro();else{showPro(0);openModal('mPro');}SFX.ok();
});
function endPro(){
 CINE.pro=null;closeModal('mPro');paused=false;bgmStart('game');rollQuest();
 if(S.ng)toast(L('🌱 New Game+: เริ่มชาตินี้ด้วยเงิน ฿235 กับกล่องกระดาษ','🌱 New Game+: this life starts with ฿235 and a cardboard box'));
 toast(L('🐱 "รอให้คนเดินเข้าวงทองพร้อมกันหลายคน แล้วไหว้ทีเดียว ได้คูณเลยนะ"','🐱 "Wait until several people are inside the golden circle, then beg once. It multiplies!"'));
}
$('btnPro').addEventListener('click',()=>{
 if(!$('mPro').classList.contains('show'))return;
 if(proTyping()){proFinishType();return;}
 if(proIdx+1>=PROLOGUE.length)endPro();else{showPro(proIdx+1);SFX.ok();}
});
$('btnProSkip').addEventListener('click',()=>{if($('mPro').classList.contains('show'))endPro();});
cv.addEventListener('pointerdown',e=>{
 if(paused)return;
 const r=cv.getBoundingClientRect(),scale=Math.min(r.width/360,r.height/cv.height);
 const ox=(r.width-360*scale)/2,oy=(r.height-cv.height*scale)/2;
 const gx=((e.clientX-r.left-ox)/scale)/P,gy=(((e.clientY-r.top-oy)/scale)-OFF)/P;
 for(let i=GCOINS.length-1;i>=0;i--){const g=GCOINS[i];
  if(Math.abs(gx-g.x)<6&&Math.abs(gy-g.y)<7){S.money+=g.val;S.earned+=g.val;S.total+=g.val;SFX.coin();checkMoneyAch();
   FX.push({k:'txt',x:g.x,y:g.y-6,t:0,txt:'+'+g.val,c:'#ffd85e'});GCOINS.splice(i,1);return;}}
 // Satang sits left of the player (drawn at 66% scale around the player's feet)
 const catX=PX-13,catY=104;
 if(Math.abs(gx-catX)<7&&Math.abs(gy-catY)<7&&S.petCD<=0){
  S.petCount=(S.petCount||0)+1;if(S.petCount>=10)unlockAch('cat');S.petToday=(S.petToday||0)+1;
  S.petCD=25;S.heart=clamp(S.heart+5,0,100);SFX.meow();FX.push({k:'hrt',x:catX,y:catY-6,t:0});
  toast(L('🐱 "เมี๊ยว~" (+5 ใจ)','🐱 "Meow~" (+5 spirit)'));
 }
});
document.addEventListener('pointerdown',unlockAudio,{once:true});
window.addEventListener('pagehide',()=>{if(!$('mTitle').classList.contains('show')&&!$('mEnd').classList.contains('show'))saveGame();bgmStop();});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(!$('mTitle').classList.contains('show')&&!$('mEnd').classList.contains('show'))saveGame();bgmStop();}
 else if(audioUnlocked&&!bgmMuted){last=performance.now();bgmStart($('mTitle').classList.contains('show')?'title':'game');}
});
window.addEventListener('error',ev=>{reportError('window',ev.error||ev.message);
 if(DEBUG)showFatalError(L('เกิดข้อผิดพลาดระหว่างเล่น','A runtime error occurred'),String(ev.error&&ev.error.stack||ev.message||''));});

/* the prologue's last card states the new goal */
PROLOGUE[5]={th:'🐱 "เมี๊ยว~ ข้าชื่อเจ้าสตางค์ จะสอนเจ้าเอาตัวรอดเอง\nไม่ต้องรีบรวยหรอก ทีละก้าวพอ:\nบัตรประชาชน → มือถือ → ห้องเช่า → รถเข็นน้ำส้ม → กลับบ้าน\nคราวนี้หาเงินแบบสุจริตดูบ้างนะ!"',
 en:'🐱 "Meow~ I\'m Satang. I\'ll teach you to survive.\nNo need to get rich fast, one step at a time:\nID card → phone → a room → a juice cart → home.\nAnd this time, try earning it honestly!"'};

/*@@CINE@@*/
/* ================= main loop ================= */
function loop(ts){
 const dt=Math.min((ts-last)/1000,.08);last=ts;
 if(document.hidden){requestAnimationFrame(loop);return;}
 try{
  if(!paused)update(dt*SPEED);else{anim+=dt;runToast(dt);}
  cineTick(dt);render();
  if($('mTitle').classList.contains('show'))cineTitle(anim);
 }catch(e){reportError('loop',e);if(DEBUG)throw e;}
 requestAnimationFrame(loop);
}
newGame();
applyAudioPrefs();
applyLang();
last=performance.now();
requestAnimationFrame(loop);

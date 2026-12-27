const {make}=require('./harness');
const file=process.argv[2];
const $=(g,id)=>g.doc.getElementById(id);
const click=(g,id)=>{const el=$(g,id);el.dispatchEvent(new g.w.Event('pointerdown',{bubbles:true}));el.click();};
let out=[];
// 1) v13.9.3-style save with businesses, bank and land
const old={schema:25,version:'13.9.3',ts:1,S:{day:42,time:600,money:1200,hunger:60,sleep:70,clean:50,heart:55,zone:3,heat:10,
 up:{box:true,sign:false,cup:true,hat:false,mat:false,speaker:false,shirt:true,stall:false},outfit:'clean',
 biz:{juice:true,market:true,laundry:false,minimart:false,restaurant:false},bank:5000,bizReserve:300,land:false,employees:3,
 weather:{today:'acidrain',tomorrow:'sunny'},cityEvent:{id:'lottery',zones:[3]},visited:{0:1,3:1},quest:null,dog:true}};
let g=make(file,{storage:{kotan_save_v6:JSON.stringify(old)}});
g.step(16);
out.push('continue visible '+($(g,'btnContinue').style.display)+' text '+$(g,'btnContinue').textContent);
click(g,'btnContinue');
out.push('after load: '+JSON.stringify(g.ev('({day:S.day,money:S.money,ms:S.ms,biz:S.biz,bank:S.bank,emp:S.employees,wx:S.weather.today,ev:S.cityEvent,stall:S.up.stall,box:S.up.box})')));
for(let i=0;i<300;i++)g.step(50);
out.push('toasts ok, errors '+g.errors.length+' '+g.errors.slice(0,2));
// 2) save -> reload in a fresh page
g.ev('S.money=777;S.ms=2;saveGame()');
const store=g.store;
const g2=make(file,{storage:store});g2.step(16);click(g2,'btnContinue');
out.push('reload: '+JSON.stringify(g2.ev('({day:S.day,money:S.money,ms:S.ms})'))+' errors '+g2.errors.length);
// 3) language switch on title and in game
const g3=make(file,{lang:'en'});g3.step(16);
out.push('EN title: '+$(g3,'btnStart').textContent+' | '+g3.doc.querySelector('.tPitch').textContent.slice(0,60)+' | doc.title '+g3.doc.title);
click(g3,'btnLang');out.push('TH after toggle: '+$(g3,'btnStart').textContent+' lang '+g3.store.kotan_lang);
click(g3,'btnLang');
click(g3,'btnStart');for(let i=0;i<14;i++)click(g3,'btnPro');
$(g3,'chBtns').querySelector('button')?.click();
for(let i=0;i<200;i++)g3.step(50);
out.push('EN hud: '+[$(g3,'hudDay').textContent,$(g3,'hudClock').textContent,$(g3,'goalName').textContent,$(g3,'waiMain').textContent,$(g3,'waiSub').textContent].join(' | '));
// Thai strings leaking into EN UI?
const thaiInEn=[...g3.doc.querySelectorAll('body *')].filter(el=>el.children.length===0&&/[\u0E01-\u0E3A\u0E40-\u0E5B]/.test(el.textContent)&&el.offsetParent!==undefined).map(el=>el.id||el.className||el.tagName).slice(0,15);
out.push('Thai text nodes in EN DOM: '+thaiInEn.join(','));
g3.ev("buildLife();buildMap();buildFood();buildShop();buildAch();buildEndings()");
const thai2=['lifeList','mapList','foodList','shopList','achList','endingList'].filter(id=>/[\u0E01-\u0E3A\u0E40-\u0E5B]/.test($(g3,id).textContent));
out.push('Thai in EN panels: '+thai2.join(','));
click(g3,'btnMenu');click(g3,'mnLang');out.push('menu lang -> '+g3.store.kotan_lang+' goal '+$(g3,'goalName').textContent);
out.push('errors '+g3.errors.length+' '+g3.errors.slice(0,2));
console.log(out.join('\n'));process.exit(0);

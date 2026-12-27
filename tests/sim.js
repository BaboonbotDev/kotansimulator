const {make}=require('./harness');
const file=process.argv[2],DAYS=+process.argv[3]||60,seed=process.argv[4]||'';
const g=make(file);g.ev('window.LASTEARN=0;window._ed=endDay;endDay=function(m){window.LASTEARN=Math.round(S.earned);return window._ed(m)}');
const $=id=>g.doc.getElementById(id);
const shown=id=>$(id).classList.contains('show');
const click=id=>{const el=$(id);el.dispatchEvent(new g.w.Event('pointerdown',{bubbles:true}));el.click();};
g.step(16);
click('btnStart');for(let i=0;i<14;i++)click('btnPro');
const log=[];let window30=null;let lastDay=1,miles={},ended=null,waiCount=0,groups=0,steps=0;
function handleModals(){
 if(shown('mEnd')){ended=$('endTitle').textContent;return true;}
 if(shown('mChase')){g.ev('finChase(Math.random()<.65)');return true;}
 if(shown('mChoice')){const bs=[...$('chBtns').querySelectorAll('button')];
   // prefer the safe (last) option mostly, sometimes the first
   (Math.random()<(+process.env.RISK||0)?bs[0]:bs[bs.length-1]).click();return true;}
 if(shown('mMsg')){$('btnMsgOk').click();return true;}
 if(shown('mSum')){click('btnNextDay');return true;}
 for(const m of ['mFood','mMap','mMore','mLife','mMenu']){if(shown(m)){g.ev("closeModal('"+m+"')");return true;}}
 return false;
}
let prevM=null;const big=[];
while(steps<400000){
 steps++;
 {const m=g.ev('S.money');if(prevM!==null&&Math.abs(m-prevM)>=800)big.push([g.ev('S.day'),Math.round(m-prevM),($('msgTitle').textContent||'').slice(0,30),($('chTitle').textContent||'').slice(0,25)].join(':'));prevM=m;}
 if(handleModals()){if(ended)break;continue;}
 const st=g.ev('({day:S.day,t:S.time,m:S.money,h:S.hunger,s:S.sleep,c:S.clean,ms:S.ms,k:payersInReach().length,cd:S.waiCD,z:S.zone,prime:inPrime()})');
 if(st.day>DAYS)break;
 if(st.day!==lastDay){if(st.day===30)window30=g.ev('friendCount()');log.push([lastDay,Math.round(st.m),st.ms,g.ev('LASTEARN')]);lastDay=st.day;}
 const nm=g.ev('nextMile()&&nextMile().price');
 if(nm&&st.m>=nm+60){g.ev('buyMile()');miles[g.ev('S.ms')]=st.day;handleModals();if(ended)break;continue;}
 if(st.h<38){const ok=g.ev(`(()=>{const fs=FOODS.map((f,i)=>[f,i]).filter(([f])=>f.price<=S.money&&!f.luxe).sort((a,b)=>a[0].price-b[0].price);if(!fs.length)return false;buildFood();openModal('mFood');document.querySelector('#foodList button[data-f="'+fs[0][1]+'"]').click();return true})()`);if(ok)continue;}
 if(st.c<25&&st.m>=40){g.ev("buildShop();openModal('mMore')");click('btnBath');continue;}
 if(st.t>=22*60||st.s<12){g.ev('endDay()');continue;}
 // move to a zone in prime time at the start of the day / midday if not in prime
 if(!st.prime&&(Math.floor(st.t)%180===0)&&st.m>40){
   const z=g.ev(`(()=>{let best=-1,bk=1e9;for(let i=0;i<ZONES.length;i++){if(i===S.zone||!inPrime(i)||ZONES[i].risk>1.5)continue;const km=distKm(S.zone,i);if(km<bk){bk=km;best=i}}return best})()`);
   if(z>=0){g.ev('buildMap();openModal("mMap")');const b=g.doc.querySelector('#mapList button[data-z="'+z+'"][data-m="ride"]')||g.doc.querySelector('#mapList button[data-z="'+z+'"][data-m="walk"]');if(b&&!b.disabled)b.click();g.ev('if($("mMap").classList.contains("show"))closeModal("mMap")');continue;}
 }
 if(st.cd<=0&&(st.k>=2||(process.env.SPAM&&st.k>=1)||(st.k===1&&g.ev('payersInReach().some(n=>Math.abs(n.x+n.dir*1.5-PX)>=REACH-1)')))){const k=st.k;g.ev('doWai()');waiCount++;if(k>=2)groups++;}
 g.ev('update(0.08)');
 if(steps%200===0){g.ev('render()');}
}
const fin=g.ev('({day:S.day,money:Math.round(S.money),ms:S.ms,total:Math.round(S.total),groups:S.groupsTotal,best:S.groupBest,regs:JSON.stringify(S.regs),friends:friendCount(),ach:achCount()})');
console.log(JSON.stringify({ended,fin,miles,waiCount,groups,steps}));
console.log('friends@30',window30);console.log('big',big.join(' | '));
console.log('errors',g.errors.length,g.errors.slice(0,4).join('\n---\n'));
process.exit(0);

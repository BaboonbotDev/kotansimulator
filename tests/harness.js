// Headless harness: loads the game in jsdom with a stub canvas, audio and rAF we drive by hand.
const fs=require('fs');const {JSDOM,VirtualConsole}=require('jsdom');
function make(file,{storage,lang}={}){
 const html=fs.readFileSync(file,'utf8');
 const errors=[];const vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(String(e&&(e.stack||e.message)||e)));
 vc.on('error',e=>errors.push('console.error '+e));
 const dom=new JSDOM(html,{runScripts:'outside-only',pretendToBeVisual:false,url:'https://example.test/?x=1',virtualConsole:vc});
 const w=dom.window;
 const store=storage||{};
 Object.defineProperty(w,'localStorage',{value:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]},clear:()=>{for(const k in store)delete store[k]}},configurable:true});
 if(lang)store.kotan_lang=lang;
 const noop=()=>{};
 const grad={addColorStop:noop};
 const ctx=new Proxy({},{get:(t,p)=>{if(p in t)return t[p];if(p==='measureText')return s=>({width:String(s).length*6});
   if(p==='createLinearGradient'||p==='createRadialGradient')return ()=>grad;if(p==='getImageData')return ()=>({data:new Uint8ClampedArray(4)});return noop;},set:(t,p,v)=>{t[p]=v;return true;}});
 w.HTMLCanvasElement.prototype.getContext=()=>ctx;
 w.HTMLCanvasElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:360,height:381});
 let rafQ=[];w.requestAnimationFrame=f=>{rafQ.push(f);return 1};
 let now=0;w.performance.now=()=>now;
 const osc={connect:noop,start:noop,stop:noop,frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop,value:0},type:''};
 const gain={connect:noop,gain:{setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop,value:1}};
 w.AudioContext=function(){return {currentTime:0,state:'running',resume:noop,destination:{},createOscillator:()=>({...osc}),createGain:()=>({...gain,gain:{...gain.gain}}),createBiquadFilter:()=>({connect:noop,frequency:{value:0},Q:{value:0},type:''})}};
 w.navigator.vibrate=()=>true;Object.defineProperty(w.document,'hidden',{get:()=>false,configurable:true});
 w.addEventListener('error',e=>errors.push('window.error '+(e.error&&e.error.stack||e.message)));
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 try{w.eval(script+'\n;window.__t=function(s){return eval(s)};');}catch(e){errors.push('eval '+e.stack);}
 const step=(ms)=>{now+=ms;const q=rafQ;rafQ=[];q.forEach(f=>{try{f(now)}catch(e){errors.push('raf '+e.stack)}});};
 return {dom,w,doc:w.document,store,errors,step,ev:s=>w.__t(s)};
}
module.exports={make};

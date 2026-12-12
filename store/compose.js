const {chromium}=require('playwright');const fs=require('fs');
const RAW='/tmp/shots/raw/',OUT='/tmp/shots/out/';
const CAP=[
 ['Tüm notların tek yerde','Yazı, liste, çizim ve sesli not'],
 ['Listeler tek dokunuşla','Alışveriş, yapılacaklar, planlar'],
 ['Takvimle planla','Gün, hafta, ay ve yıl görünümü'],
 ['Bugün ne var?','Görevlerin ve alışkanlık serilerin tek bakışta'],
 ['Birlikte paylaş, görev ata','Görev bitince anında bildirim'],
 ['Hazır şablonlarla başla','Toplantı, seyahat, tarif ve daha fazlası'],
 ['Aklındakini çiz','Kalem, fırça ve fosforlu kalem'],
 ['Göz yormayan koyu tema','Renk temaları ve not kilidi'],
];
const BG=[['#fff1e6','#ffd9c7'],['#e8f7ef','#c9ecd9'],['#fff0e8','#ffd6c4'],['#fff8dc','#ffe6b3'],['#f0eafd','#dcd0fb'],['#e6f2fd','#cfe2fb'],['#f4e9fb','#e5d2f6'],['#2b2740','#4a3f73']];
const SETS=[
 {dir:'google-play/telefon',w:1080,h:1920,raw:'phone'},
 {dir:'google-play/tablet-7inc',w:1200,h:1920,raw:'tab'},
 {dir:'google-play/tablet-10inc',w:1600,h:2560,raw:'tab'},
 {dir:'app-store/iphone-6.9inc',w:1320,h:2868,raw:'phone'},
 {dir:'app-store/ipad-13inc',w:2064,h:2752,raw:'tab'},
];
const b64=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const logo=b64('/home/claude/defter-notlar/icons/icon-192.png');
function page(set,i){const [t,s]=CAP[i],[c1,c2]=BG[i],dark=i===7,W=set.w,H=set.h,u=W/1080;
 const capH=H*0.19,rr=set.raw==='phone'?844/390:1180/834,availH=H-capH-70*u,frameW=Math.min(W*(set.raw==='phone'?0.74:0.82),availH/rr+28*u);
 return `<!doctype html><html><head><meta charset="utf-8"><style>
 *{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
 body{font-family:'Inter','Segoe UI',Roboto,Arial,sans-serif;background:linear-gradient(160deg,${c1},${c2});display:flex;flex-direction:column;align-items:center}
 .cap{height:${capH}px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:0 ${60*u}px}
 h1{font-size:${84*u}px;line-height:1.1;font-weight:800;letter-spacing:-.02em;color:${dark?'#fff':'#262338'}}
 p{margin-top:${22*u}px;font-size:${42*u}px;font-weight:500;color:${dark?'#d9d2f5':'#5b5870'}}
 .brand{position:absolute;top:${36*u}px;left:${40*u}px;display:flex;align-items:center;gap:${14*u}px;font-weight:700;font-size:${34*u}px;color:${dark?'#fff':'#262338'};opacity:.85}
 .brand img{width:${52*u}px;height:${52*u}px;border-radius:${14*u}px}
 .frame{width:${frameW}px;border-radius:${56*u}px;padding:${14*u}px;background:${dark?'#14121f':'#1d1b26'};box-shadow:0 ${40*u}px ${90*u}px rgba(40,30,80,.28)}
 .frame img{display:block;width:100%;border-radius:${44*u}px}
 </style></head><body><div class="cap"><h1>${t}</h1><p>${s}</p></div>
 <div class="frame"><img src="${b64(RAW+set.raw+'-'+(i+1)+'.png')}"></div></body></html>`}
(async()=>{const b=await chromium.launch();
 for(const set of SETS){fs.mkdirSync(OUT+set.dir,{recursive:true});const p=await b.newPage({viewport:{width:set.w,height:set.h},deviceScaleFactor:1});
  for(let i=0;i<8;i++){await p.setContent(page(set,i));await p.waitForTimeout(150);await p.screenshot({path:`${OUT}${set.dir}/${i+1}.png`})}await p.close()}
 // Play Store öne çıkan görsel 1024x500
 const p=await b.newPage({viewport:{width:1024,height:500}});
 await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:1024px;height:500px;overflow:hidden;font-family:'Inter','Segoe UI',Roboto,Arial,sans-serif;background:linear-gradient(135deg,#fff1e6 0%,#f4e3fb 55%,#e3ecfd 100%);position:relative}
 .l{position:absolute;left:64px;top:120px;width:430px}.l img{width:84px;height:84px;border-radius:22px;box-shadow:0 10px 30px rgba(80,60,160,.25)}
 h1{margin-top:22px;font-size:64px;font-weight:800;letter-spacing:-.02em;color:#262338}p{margin-top:10px;font-size:25px;color:#5b5870;line-height:1.35}
 .ph{position:absolute;width:190px;border-radius:26px;padding:7px;background:#1d1b26;box-shadow:0 20px 50px rgba(40,30,80,.3)}.ph img{width:100%;display:block;border-radius:20px}
 </style></head><body><div class="l"><img src="${b64('/home/claude/defter-notlar/icons/icon-512.png')}"><h1>Noteberry</h1><p>Notlar, listeler, takvim ve ortak görevler. Hepsi tek yerde.</p></div>
 <div class="ph" style="left:540px;top:70px;transform:rotate(-6deg)"><img src="${b64(RAW+'phone-1.png')}"></div>
 <div class="ph" style="left:690px;top:40px;z-index:2"><img src="${b64(RAW+'phone-4.png')}"></div>
 <div class="ph" style="left:840px;top:80px;transform:rotate(6deg)"><img src="${b64(RAW+'phone-5.png')}"></div></body></html>`);
 await p.waitForTimeout(200);fs.mkdirSync(OUT+'google-play',{recursive:true});await p.screenshot({path:OUT+'google-play/one-cikan-gorsel-1024x500.png'});
 await b.close()})();

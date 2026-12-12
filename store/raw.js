// Mağaza ekran görüntüleri için ham uygulama ekranları
const {chromium}=require('playwright');
const OUT='/tmp/shots/raw/';const URL='http://localhost:8777/';
const PROFILES={tab:{w:834,h:1180},phone:{w:390,h:844}};
const V=(p,sel)=>p.locator(sel.split('|').map(x=>x+':visible').join(',')).first().click();
(async()=>{const b=await chromium.launch();const errs=[];const T=Date.now();
async function dev(sub,name,prof){const ctx=await b.newContext({viewport:{width:prof.w,height:prof.h},deviceScaleFactor:3,hasTouch:true,isMobile:prof.w<600,locale:'tr-TR',timezoneId:'Europe/Istanbul'});
 await ctx.addInitScript(()=>{window.FB_EMU=1;window.NOTOVA_PUSH='';localStorage.setItem('tour-home','1');localStorage.setItem('tour-editor','1');localStorage.setItem('theme','light');localStorage.setItem('lang','tr')});
 await ctx.route(/cdn\.jsdelivr\.net\/npm\/(.*)/,r=>{const u=r.request().url();let m;if(m=u.match(/firebase@[^/]+\/(.*)$/))return r.fulfill({path:'/home/claude/fb/node_modules/firebase/'+m[1],contentType:'application/javascript'});r.abort()});
 await ctx.route(/fonts\.(googleapis|gstatic)|accounts\.google|workers\.dev/,r=>r.fulfill({body:''}));
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(sub+e.message));
 await p.goto(URL);await p.waitForFunction(()=>window.firebase&&firebase.apps.length&&window.__T);
 await p.evaluate(([s,n])=>firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(JSON.stringify({sub:s,email:s+'@ornek.com',email_verified:true,name:n}))),[sub,name]);await p.waitForTimeout(3000);return p}
for(const [pk,prof] of Object.entries(PROFILES)){
 const A=await dev('ayse'+pk+T,'Ayşe',prof),B=await dev('can'+pk+T,'Can',prof);
 // kişisel içerik
 await A.evaluate(()=>{const D=864e5,now=Date.now(),t0=new Date();t0.setHours(0,0,0,0);const at=(d,h,m=0)=>+t0+d*D+h*36e5+m*6e4;
  const id=()=>Math.random().toString(36).slice(2,10);
  const dk=t=>{const d=new Date(t);return d.getFullYear()*1e4+d.getMonth()*100+d.getDate()};
  const circ=(cx,cy,r)=>Array.from({length:48},(_,i)=>{const a=i/47*Math.PI*2;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r*.8,.5]});
  const wave=(x0,y0,x1)=>Array.from({length:30},(_,i)=>[x0+(x1-x0)*i/29,y0+Math.sin(i/3)*18,.5]);
  const N=(title,color,blocks,o={})=>({id:o.id||id(),title,folderId:o.f||'',tagIds:[],pinned:!!o.pin,color,created:now-(o.ago||1)*36e5,updated:now-(o.ago||1)*36e5,blocks});
  const T=text=>({id:id(),type:'text',text}),C=items=>({id:id(),type:'check',items:items.map(x=>typeof x==='string'?{t:x,d:false}:{t:x[0],d:true})});
  __T.set(S=>{S.folders=[{id:'fe',name:'Ev',color:'#2a9d8f'},{id:'fi',name:'İş',color:'#3a6ea5'},{id:'fo',name:'Okul',color:'#e9b44c'}];S.tags=[];
   S.notes=[
    N('Haftalık plan','y',[T('Pazartesi sunum, çarşamba spor, cuma akşamı film gecesi.'),C(['Sunum slaytlarını bitir',['Diş randevusu al'],'Hafta sonu kahvaltı'])],{pin:true,id:'hp',ago:2}),
    N('Market listesi','g',[C([['Süt'],'Yumurta','Domates','Zeytinyağı','Tam buğday ekmek','Mevsim meyveleri'])],{id:'ml',f:'fe',ago:1}),
    N('Toplantı notları','b',[T('Yeni dönem hedefleri konuşuldu. Bütçe taslağı perşembeye kadar paylaşılacak. Bir sonraki toplantı salı 14:00.')],{id:'tn',f:'fi',ago:5}),
    N('Fikir taslağı','u',[{id:id(),type:'draw',h:380,strokes:[{tool:'pen',color:'auto',size:5,op:1,pts:circ(250,190,110)},{tool:'pen',color:'#3a6ea5',size:6,op:1,pts:wave(420,150,820)},{tool:'hl',color:'#e9a400',size:26,op:.35,pts:wave(420,240,820)}]},T('Ana ekran için ilk eskiz')],{id:'ft',ago:20}),
    N('Kitap önerileri','v',[C(['Küçük Prens',['Simyacı'],'Kürk Mantolu Madonna','Sapiens'])],{id:'ko',ago:30}),
    N('Tatil hazırlığı','o',[C(['Pasaport kontrolü','Otel rezervasyonu',['Valiz'],'Şarj aletleri'])],{id:'th',f:'fe',ago:48}),
    N('Sabah koşusu','m',[T('Her sabah 30 dakika')],{id:'sk',ago:200}),
    N('İngilizce 20 dk','a',[T('Kelime + dinleme')],{id:'ie',ago:200}),
    N('Su iç','p',[T('Günde 8 bardak')],{id:'si',ago:200}),
    N('Ödev teslimi','c',[T('Fizik raporu')],{id:'od',f:'fo',ago:10}),
    N('Fatura öde','o',[T('Elektrik ve internet')],{id:'fa',ago:12}),
   ];
   const log=(n,skip0)=>Array.from({length:n},(_,i)=>dk(now-(i+(skip0?1:0))*D));
   S.rem={sk:{at:at(1,7),rep:'d',done:false,log:log(12)},ie:{at:at(0,21),rep:'d',done:false,log:log(7,true)},
    tn:{at:at(0,14),done:false},od:{at:at(2,9),done:false},fa:{at:at(1,18),done:false},hp:{at:at(4,10),done:false},th:{at:at(9,8),done:false},ml:{at:at(0,19),done:false}};
  });
 });
 await A.waitForTimeout(800);
 // ortak alan + görev atama
 await V(A,'[data-tab=new]|#newBtn');await A.click('[data-q=space]');await A.fill('#spn','Aile');await A.click('#spf .pbtn');await A.waitForTimeout(1500);
 await A.fill('#inv','can'+pk+T+'@ornek.com');await A.click('#addm .pbtn');await A.waitForTimeout(1500);await A.goBack();await A.waitForTimeout(600);
 await V(A,'[data-f^="s:"]');await A.waitForTimeout(300);await V(A,'[data-tab=new]|#newBtn');await A.waitForTimeout(300);await A.click('[data-q=check]');await A.waitForTimeout(600);
 await A.fill('#ttl','Ev işleri');
 const items=['Bulaşık makinesini boşalt','Çiçekleri sula','Faturaları kontrol et','Hafta sonu temizlik'];
 for(let i=0;i<items.length;i++){const inp=A.locator('.ck input[type=text]').nth(i);await inp.fill(items[i]);if(i<items.length-1)await inp.press('Enter');await A.waitForTimeout(250)}
 await A.locator('.ck input[type=text]').last().blur();await A.waitForTimeout(300);
 for(const [j,who] of [[0,'can'],[1,'ayse'],[2,'can'],[3,'ayse']]){await A.locator('.ck [data-asj]').nth(j).click();await A.waitForTimeout(300);await A.click(`[data-pm^="${who}"]`);await A.waitForTimeout(400)}
 await A.click('.edtop .donebtn');await A.waitForTimeout(2500);
 // Can bir görevi tamamlar
 await B.goto(URL);await B.waitForTimeout(4000);await V(B,'[data-f^="s:"]');await B.waitForTimeout(500);await B.click('.card:has-text("Ev işleri")');await B.waitForTimeout(900);
 await B.click('.ck input[type=checkbox] >> nth=0');await B.waitForTimeout(800);await B.click('.edtop .donebtn');await B.waitForTimeout(2500);
 await A.goto(URL);await A.waitForTimeout(4000);
 const shot=async n=>{await A.waitForTimeout(700);await A.screenshot({path:`${OUT}${pk}-${n}.png`})};
 // 1 ana ekran
 await A.evaluate(()=>{__T.V.f='all';__T.renderAll();scrollTo(0,0)});await shot(1);
 // 2 liste notu
 await A.evaluate(()=>__T.openNote('ml'));await shot(2);await A.goBack();await A.waitForTimeout(400);
 // 3 takvim ay
 await V(A,'[data-tab=cal]|[data-f=cal]');await A.waitForTimeout(400);await A.click('[data-cv=m]');await shot(3);
 // 6 gün sayfası (alışkanlık serileri)
 await A.goto(URL+'?new=tpl');await A.waitForTimeout(3500);await shot(6);await A.goto(URL);await A.waitForTimeout(3500);
 // 4 bugün
 await A.click('[data-tab=home]').catch(()=>{});await A.waitForTimeout(300);await V(A,'[data-f=today]');await shot(4);
 // 5 ortak alan notu
 await V(A,'[data-f^="s:"]');await A.waitForTimeout(400);await A.click('.card:has-text("Ev işleri")');await shot(5);await A.goBack();await A.waitForTimeout(400);
 // 7 çizim
 await A.evaluate(()=>__T.openNote('ft'));await shot(7);await A.goBack();await A.waitForTimeout(400);
 // 8 koyu tema
 await A.evaluate(()=>{__T.applyTheme('dark');__T.applyPal('lavanta');__T.V.f='all';__T.renderAll();scrollTo(0,0)});await shot(8);
 await A.evaluate(()=>{__T.applyTheme('light');__T.applyPal('kum')});
 await A.context().close();await B.context().close();
}
console.log('errors',errs);await b.close()})();

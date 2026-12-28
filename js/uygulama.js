{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const hh=t=>{t=Math.round(t);return String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const tl=x=>x.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
const mt=m=>m>=950?(m/1000).toLocaleString('tr-TR',{maximumFractionDigits:1})+' km':Math.max(50,Math.round(m/50)*50)+' m';
const {HATLAR:H,KART:K}=Motor,TUR={M:'Metro',T:'Tramvay',I:'İZBAN',V:'Vapur'};
const kucult=s=>s.toLocaleLowerCase('tr').replace(/[ıİ]/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
let D,yerler=[],S={a:null,b:null,saat:null,gun:0,kart:'tam',acik:-1},yollar=[],odak=null,ipucu=[],sec=0;
const simdi=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 let g=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(p.weekday);if(+p.hour<3)g=(g+6)%7;return{saat:p.hour+':'+p.minute,gun:g<5?0:g-4}};

/* harita */
const cv=$('harita'),cx=cv.getContext('2d');let W,Hh,bak={x:0,y:0,z:1},ciz=0;
const X=lon=>(lon-27)*87200,Y=lat=>-(lat-38.42)*111200;
// 3B: fi yatıklık, be dönüş (radyan), P menteşe (görünen alanın ortası). Yatıklık 0 iken düz harita.
const uc={ac:false,fi:0,be:0,P:[0,0]},YATIK=.92;let U3=null;
const ekrM=(x,y,h=0)=>{const a=(x-bak.x)*bak.z+W/2,b=(y-bak.y)*bak.z+Hh/2;if(!uc.fi)return[a,b];const [p,q]=uc.P,c=Math.cos(uc.be),s=Math.sin(uc.be),cf=Math.cos(uc.fi),sf=Math.sin(uc.fi),u=(a-p)*c-(b-q)*s,v=(a-p)*s+(b-q)*c,k=h*bak.z,w=Math.max(.12,1-(v*sf+k*cf)/(1.7*Hh));return[p+u/w,q+(v*cf-k*sf)/w]};
const ekr=(lat,lon)=>ekrM(X(lon),Y(lat));
const yerM=(x,y)=>{if(!uc.fi)return[(x-W/2)/bak.z+bak.x,(y-Hh/2)/bak.z+bak.y];const [p,q]=uc.P,c=Math.cos(uc.be),s=Math.sin(uc.be),cf=Math.cos(uc.fi),sf=Math.sin(uc.fi),D=1.7*Hh,b=y-q,v=b/Math.max(.05,cf+b*sf/D),u=(x-p)*(1-v*sf/D);return[(u*c+v*s+p-W/2)/bak.z+bak.x,(-u*s+v*c+q-Hh/2)/bak.z+bak.y]};
const mentese=()=>{const a=alan();uc.P=[(a.l+a.r)/2,(a.t+a.b)/2]};
// araç: 3B'de yönüne bakan otobüs, düzde hiçbir şey. Etiketin yerini döndürür.
const oto3=(cx,yer,ileri,renk)=>{const x=X(yer[1]),y=Y(yer[0]);if(!uc.fi)return ekrM(x,y);let f=ileri?X(ileri[1])-x:0,g=ileri?Y(ileri[0])-y:-1;const L=Math.hypot(f,g);if(L<.5){f=0;g=-1}else{f/=L;g/=L}const p=cx?otobusCiz(cx,ekrM,bak.z,x,y,[f,g],renk):ekrM(x,y,3.2*Math.max(1,52/(11.5*bak.z)));return[p[0],p[1]-22]};
const oku=(k,v)=>{try{return JSON.parse(localStorage.getItem('izmir-'+k))??v}catch{return v}},yaz=(k,v)=>{try{localStorage.setItem('izmir-'+k,JSON.stringify(v))}catch{}};
const ters=(x,y)=>{const [a,b]=yerM(x,y);return{lon:a/87200+27,lat:38.42-b/111200}};
let kayma=0,kapali=false,menuSabit=()=>{};
const alan=()=>innerWidth>680?{l:432,t:16,r:W-70,b:Hh-16}:{l:16,t:16,r:W-66,b:$('panel').offsetTop+kayma-16};
function sigdir(n){const xs=n.map(p=>X(p[1])),ys=n.map(p=>Y(p[0])),a=alan(),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const enY=uc.ac?1.6:9,w=Math.max(60,a.r-a.l),h=Math.max(60,a.b-a.t);z=Math.min(enY,w*.84/Math.max(900,x1-x0),h*(uc.ac?1.15:.8)/Math.max(uc.ac?500:900,y1-y0));gitGoster({c:[(x0+x1)/2,(y0+y1)/2],z})}
const boya=()=>{ciz||=requestAnimationFrame(()=>{ciz=0;resim()})};
function resim(){if(!D)return;const r=devicePixelRatio||1,cs=getComputedStyle(document.body),renk=v=>{cv.style.color=`var(${v})`;return getComputedStyle(cv).color};
 {const x0=X(25.96),x1=X(28.34),y0=Y(39.39),y1=Y(37.36),z=Math.max(bak.z,W/(x1-x0),Hh/(y1-y0));bak.z=z;bak.x=Math.min(x1-W/2/z,Math.max(x0+W/2/z,bak.x));bak.y=Math.min(y1-Hh/2/z,Math.max(y0+Hh/2/z,bak.y))}
 const ink=renk('--ink'),bg=renk('--bg'),vurgu=renk('--vurgu'),m=bak.z,tm=getComputedStyle(document.documentElement).colorScheme+matchMedia('(prefers-color-scheme:dark)').matches+(document.documentElement.dataset.theme||'')+(document.documentElement.dataset.tema||'');
 if(tm!==renkIm){renkIm=tm;for(const k of ['kara','deniz','orman','park','kiyi','sokak','ana','oto','kenar','yazi','yazi2','hale','suyazi'])Rk[k]=renk('--'+k);tabanIm=null}
 if(uc.fi)return resim3(r,ink,tm);
 // Zemin ekrandan 1,5 kat büyük çizilir; kaydırırken yeniden çizmek gerekmez.
 const z=performance.now(),sey=[W,Hh,r].join(),o=tabanB&&m/tabanB.z,dx=tabanB&&Math.abs(tabanB.x-bak.x)*m,dy=tabanB&&Math.abs(tabanB.y-bak.y)*m,PW=W*1.5,PH=Hh*1.5;
 if(m!==sonZ){sonZ=m;zAn=z}
 const tasti=tabanB&&(dx+W/2>PW/2*o||dy+Hh/2>PH/2*o),bekle=z-zAn<160||par.size>1;
 if(!tabanIm||tabanB.sey!==sey||(tasti?!bekle||z-tabanZ>300:o!==1&&!bekle)){const w=Math.round(PW*r),h=Math.round(PH*r);if(taban.width!==w||taban.height!==h){taban.width=w;taban.height=h}H_.ciz(taban.getContext('2d'),bak,PW,PH,r,Rk);tabanIm=1;tabanB={x:bak.x,y:bak.y,z:m,sey};tabanZ=performance.now()}
 else if(o!==1||tasti)boya();
 {const o=m/tabanB.z;cx.setTransform(1,0,0,1,0,0);cx.fillStyle=Rk.kara;cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(taban,Math.round(r*(W/2+(tabanB.x-bak.x)*m-PW/2*o)),Math.round(r*(Hh/2+(tabanB.y-bak.y)*m-PH/2*o)),taban.width*o,taban.height*o)}
 ust(r,ink,bg,vurgu,m)}
function ust(r,ink,bg,vurgu,m){
 cx.setTransform(r,0,0,r,0,0);vurus=[];const yz=d=>H_.yazilar(cx,ekr,m,W,Hh,Rk,d,uc.fi?aci3:null);renkler=[bg,ink];if(takip?.acik)return takip.ciz(cx,yz,m);if(canli.acik)return canli.ciz(cx,performance.now(),yz);if(hatlar.acik)return hatlar.ciz(cx,yz);
 const yol=yollar[S.acik],hat=(yer,c,w,a)=>{cx.globalAlpha=a;cx.beginPath();yer.forEach((q,i)=>{const p=ekr(...q);i?cx.lineTo(...p):cx.moveTo(...p)});cx.strokeStyle='#fff';cx.lineWidth=w+4;cx.stroke();cx.strokeStyle=c;cx.lineWidth=w;cx.stroke();cx.globalAlpha=1};
 if(!yol){for(const [h,ss] of ana){if(h==='VAPUR'){cx.beginPath();ss.forEach((s,i)=>{const p=ekr(D.stops[s][1],D.stops[s][2]);i?cx.lineTo(...p):cx.moveTo(...p)});cx.setLineDash([5,5]);cx.strokeStyle=Rk.suyazi;cx.lineWidth=1.5;cx.stroke();cx.setLineDash([])}else hat(H_.iz(ss),H[h].renk,3.5,1)}}
 const nokta=(lat,lon,c,b)=>{const p=ekr(lat,lon);cx.beginPath();cx.arc(...p,b,0,7);cx.fillStyle='#fff';cx.fill();cx.lineWidth=3;cx.strokeStyle=c;cx.stroke()};
 const yazi=[];
 if(yol){let q=[S.a.lat,S.a.lon];const yaya=(a,b)=>{cx.beginPath();cx.moveTo(...ekr(...a));cx.lineTo(...ekr(...b));cx.setLineDash([1,8]);cx.strokeStyle=ink;cx.lineWidth=5;cx.stroke();cx.setLineDash([])};
  yol.bacak.forEach((b,i)=>{if(!b.hat){const s=Motor.durak(b.s2);yaya(q,s&&i<yol.bacak.length-1?[s[1],s[2]]:[S.b.lat,S.b.lon])}else{hat(bacakIz(b),Motor.hat(b.hat).renk,7,1);const s=Motor.durak(b.duraklar.at(-1));q=[s[1],s[2]]}});
  for(const b of yol.bacak)if(b.hat)for(const s of [b.duraklar[0],b.duraklar.at(-1)]){const d=Motor.durak(s);nokta(d[1],d[2],Motor.hat(b.hat).renk,6);yazi.push([d[1],d[2],d[0]])}}
 else if(m>.028)for(const s of D.stops)nokta(s[1],s[2],ink,3.5);
 if(!yol){for(const s of D.stops)if(m>.05||(m>.012&&['Konak','Bornova','Karşıyaka','Fahrettin Altay','Mavişehir','Adnan Menderes Havalimanı','Üçkuyular İskelesi','Çiğli','Halkapınar'].includes(s[0])))yazi.push([s[1],s[2],s[0]])}
 for(const [p,c] of [[S.a,ink],[S.b,vurgu]])if(p){const e=ekr(p.lat,p.lon);cx.beginPath();cx.arc(...e,10,0,7);cx.fillStyle=c;cx.fill();cx.lineWidth=4;cx.strokeStyle='#fff';cx.stroke();yazi.unshift([p.lat,p.lon,p.ad])}
 cx.font='600 14px Onest,system-ui,sans-serif';const dolu=[],kutu=[S.a,S.b].filter(Boolean).map(p=>{const e=ekr(p.lat,p.lon);return[e[0]-14,e[1]-14,28,28]});
 const yazili=[];for(const [la,lo,t] of yazi){if(yazili.some(q=>q[2]===t&&Motor.mesafe(la,lo,q[0],q[1])<700))continue;yazili.push([la,lo,t]);const [x,y]=ekr(la,lo),w=cx.measureText(t).width,yer=[[x+13,y+5],[x-13-w,y+5],[x-w/2,y-15],[x-w/2,y+25]].find(([a,b])=>a>4&&a+w<W-4&&!dolu.some(d=>a<d[0]+d[2]+6&&a+w+6>d[0]&&Math.abs(b-d[1])<18));if(!yer)continue;dolu.push([...yer,w]);kutu.push([yer[0],yer[1]-13,w,17]);
  cx.lineWidth=5;cx.strokeStyle=bg;cx.strokeText(t,...yer);cx.fillStyle=ink;cx.fillText(t,...yer)}
 yz(kutu);if(!yol)trenCiz(cx)}
let renkler=['#fff','#000'];
const aci3=(la,lo,a)=>{const x=X(lo),y=Y(la),p=ekrM(x,y),q=ekrM(x+20*Math.cos(a),y+20*Math.sin(a));return Math.atan2(q[1]-p[1],q[0]-p[0])};
// 3B kare: zemin dokusu görünen alanı örtmüyorsa yenilenir
function resim3(r,ink,tm){const bg=renk3('--bg'),vurgu=renk3('--vurgu'),m=bak.z,z=performance.now(),D=1.7*Hh,c=Math.cos(uc.be),s=Math.sin(uc.be);mentese();
 const kose=[[0,0],[W,0],[W,Hh],[0,Hh]].map(p=>yerM(...p)),duz=(x,y,b)=>{const C=Math.cos(b.be),S=Math.sin(b.be),dx=(x-b.x)*b.z,dy=(y-b.y)*b.z;return[dx*C-dy*S,dx*S+dy*C]};
 if(m!==sonZ){sonZ=m;zAn=z}const bekle=z-zAn<160||par.size>1||uc.gec,t=tabanB,tasti=!t?.w||kose.some(k=>{const [u,v]=duz(...k,t);return Math.abs(u)>t.w/2||Math.abs(v)>t.h/2}),o=t?m/t.z:1;let yeni=false;
 if(!tabanIm||!t?.w||(tasti?!bekle||z-tabanZ>250:(o>1.25||o<.7)&&!bekle||uc.gec&&(o>1.8||o<.5)&&z-tabanZ>230)){const q={x:bak.x,y:bak.y,z:m,be:uc.be},k=kose.map(k=>duz(...k,q)),a=[0,1].map(i=>[Math.min(...k.map(p=>p[i])),Math.max(...k.map(p=>p[i]))]),PW=(a[0][1]-a[0][0])*1.3,PH=(a[1][1]-a[1][0])*1.3,u=(a[0][0]+a[0][1])/2/m,v=(a[1][0]+a[1][1])/2/m,b={x:bak.x+u*c+v*s,y:bak.y-u*s+v*c,z:m},n=Math.min(r,2,3072/Math.max(PW,PH));
  taban.width=Math.round(PW*n);taban.height=Math.round(PH*n);H_.ciz(taban.getContext('2d'),b,PW,PH,n,Rk,uc.be);tabanIm=1;tabanB={...b,be:uc.be,w:PW,h:PH,sey:'3b'};tabanZ=performance.now();yeni=true}else if(tasti||o>1.25||o<.7)boya();
 U3.ciz({bak,W,H:Hh,r:Math.min(r,2),P:uc.P,D,be:uc.be,fi:uc.fi,t:Math.min(1,uc.fi/YATIK),taban,tb:tabanB,yeni,kose,odak:yerM(...uc.P),sis:Rk.kara,koyu:getComputedStyle($('panel')).colorScheme==='dark'||matchMedia('(prefers-color-scheme:dark)').matches&&document.documentElement.dataset.tema!=='light'||document.documentElement.dataset.tema==='dark'});
 cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);ust(r,ink,bg,vurgu,m)}
const renk3=v=>{cv.style.color=`var(${v})`;return getComputedStyle(cv).color};
// aç / kapat: harita yarım saniyede yatar
// kamera uçuşu: hedef() her karede sorulur, o yüzden hareket eden araca da uçulur. Yakınlaşırken hedefin ekrandaki yerine doğru gider.
let ucNo=0,yakala=null;const azH=matchMedia('(prefers-reduced-motion:reduce)');
const kameraKoy=(c,z)=>{bak.z=z;bak.x=c[0]-(uc.P[0]-W/2)/z;bak.y=c[1]-(uc.P[1]-Hh/2)/z};
const duzle=()=>{if(uc.fi||$('sahne').hidden)return;uc.be=0;tabanIm=null;tabanB=null;$('sahne').hidden=true};
const iptal=()=>{if(!uc.gec)return;ucNo++;uc.gec=0;uc.fi=uc.ac?YATIK:0;if(!uc.ac)duzle();pusula();boya()};
function ucus(hedef,ms,bitti){const no=uc.gec=++ucNo;mentese();const c0=yerM(...uc.P),z0=bak.z,f0=uc.fi,b0=uc.be,t0=performance.now();if(azH.matches)ms=0;if(uc.ac)$('sahne').hidden=false;
 (function f(t){if(uc.gec!==no)return;const o=ms?Math.min(1,Math.max(0,(t-t0)/ms)):1,e=o<.5?4*o**3:1-(2-2*o)**3/2,h=hedef();mentese();const z=z0*(h.z/z0)**e,k=Math.abs(Math.log(h.z/z0))>.25?(1/z-1/z0)/(1/h.z-1/z0):e;
  uc.fi=f0+(h.fi-f0)*e;uc.be=b0+Math.atan2(Math.sin(h.be-b0),Math.cos(h.be-b0))*e;kameraKoy([0,1].map(i=>c0[i]+(h.c[i]-c0[i])*k),z);pusula();
  if(o<1)requestAnimationFrame(f);else{uc.gec=0;if(!uc.ac)duzle();bitti?.()}boya()})(t0)}
// hedef ekrana yakınsa uçar, uzaksa harita yumuşakça değişir
function gitGoster(h){if(yakala){yakala.h=h;return}if(takip?.acik)return;mentese();const p=ekrM(...h.c),W2=Math.max(W,Hh),d=Math.hypot(p[0]-uc.P[0],p[1]-uc.P[1]),o=h.z/bak.z,ilk=!tabanIm;
 if(!ilk&&(d<W2*.8||d*o<W2*.8)&&o<30&&o>1/30)return ucus(()=>({...h,fi:uc.ac?YATIK:0,be:uc.be}),d<8&&Math.abs(o-1)<.05?200:650);
 iptal();kameraKoy(h.c,h.z);if(!ilk&&!azH.matches)for(const e of [cv,$('sahne')])e.animate([{opacity:0},{opacity:1}],{duration:380,easing:'ease-out'});boya()}
const hedefAl=f=>{yakala={};f();const h=yakala.h;yakala=null;return h};
function ucAc(v,hemen){if(!U3)return;uc.ac=v;yaz('3b',v);$('uc').setAttribute('aria-pressed',v);mentese();
 if(hemen){uc.fi=v?YATIK:0;$('sahne').hidden=!v;pusula();boya();return}canli.elle();const c=yerM(...uc.P),z0=bak.z;let h=null;
 // 3B açılınca kamera bulunduğun ekrandaki otobüse, yolda başlangıca yaklaşır
 if(v&&!takip.acik)h=hedefAl(()=>{if(canli.acik)canli.cerceve();else if(hatlar.acik)hatlar.odak();else if(S.a)sigdir([[S.a.lat-.003,S.a.lon-.004],[S.a.lat+.003,S.a.lon+.004]])});
 h||={c,z:v?z0:Math.min(z0,.6)};ucus(()=>({...h,...(takip.acik?{c:takipYer()}:{}),fi:v?YATIK:0,be:v?uc.be:0}),750)}

/* takip: araca uçar, peşinden gider */
const OTOR=['#c2185b','#00695c','#4527a0','#b23c00','#1b5e20','#0d47a1','#8d2f2f','#6a1b9a'];let takip=null,tOnce=null,bagli=true,duzBe=false,tSon=0,vurus=[];
const vur=(x,y,f,r=26)=>vurus.push([x,y,f,r]),takipYer=()=>{const [a,b]=takip.yer();return[X(b),Y(a)]};
const takipBe=()=>{if(!uc.ac)return 0;if(duzBe)return uc.be;const [a,b]=takip.yon();return Math.hypot(a,b)<5?uc.be:Math.atan2(a,b)+Math.PI};
const takipBagla=v=>{bagli=v;$('tdon').hidden=v||!takip?.acik};
const takipUc=ms=>ucus(()=>({c:takipYer(),z:uc.ac?(takip.durum().tarife?.95:1.35):.6,fi:uc.ac?YATIK:0,be:takipBe()}),ms);
let haberZ;const haber=m=>{clearTimeout(haberZ);$('haber').textContent=m;if(m)haberZ=setTimeout(()=>haber(''),5000)};
async function takipAc(h,olmazsa){if(!h||!takip)return;const ilk=!takip.acik;if(ilk){mentese();tOnce={c:yerM(...uc.P),z:bak.z,be:uc.be,ac:uc.ac,sy:$('panel').scrollTop}}
 if(!await takip.ac(h)){if(ilk)tOnce=null;olmazsa?.();haber(h.g||await guzergahAl(h.hat,h.yon)?'Belediye bu otobüsü güzergâhının dışında gösteriyor. Yola dönünce takip edebilirsin.':'Bu hattın yolu yüklenemedi. Bağlantını kontrol edip yeniden dokun.');return}haber('');canli.elle();duzBe=false;takipBagla(true);$('sor').hidden=true;
 if(U3&&ilk){uc.ac=true;$('uc').setAttribute('aria-pressed',true)}
 if(ilk){menuAc();document.body.classList.add('takipte');$('takip').hidden=false;$('panel').scrollTop=0;belir($('takip'),26);tSon=performance.now();requestAnimationFrame(takipDon);$('tbitir').focus({preventScroll:true})}
 takipUc(ilk?1500:1100)}
function takipBitir(){if(!takip.acik)return;takip.kapat();document.body.classList.remove('takipte');$('takip').hidden=true;$('tdon').hidden=true;const o=tOnce;uc.ac=o.ac;$('uc').setAttribute('aria-pressed',o.ac);
 mentese();$('panel').scrollTop=o.sy;belir(document.querySelector('[role=tabpanel]:not([hidden])'),-26);
 const h=canli.acik||hatlar.acik||yollar[S.acik]?hedefAl(cerceveSimdi):null;ucus(()=>({...(h||o),fi:o.ac?YATIK:0,be:o.ac?o.be:0}),1000)}
function takipDon(z){if(!takip.acik)return;requestAnimationFrame(takipDon);if(document.hidden)return;const dt=Math.min(.1,(z-tSon)/1000||0);tSon=z;takip.kare(Date.now()/1000,dt);
 if(bagli&&!uc.gec&&!par.size){mentese();const c=yerM(...uc.P),h=takipYer(),k=1-Math.exp(-dt*6),b=takipBe();uc.be+=Math.atan2(Math.sin(b-uc.be),Math.cos(b-uc.be))*(1-Math.exp(-dt*1.1));kameraKoy([0,1].map(i=>c[i]+(h[i]-c[i])*k),bak.z);pusula()}boya()}
const belir=(e,x)=>{if(e&&!azH.matches)e.animate([{opacity:0,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'})};
let menuAc=()=>{},trenVar=false;(function tk(){if(trenVar&&!takip.acik&&!canli.acik&&!hatlar.acik&&S.acik<0&&!azH.matches)boya();requestAnimationFrame(tk)})(); // Yol bul haritasındaki trenler yürüsün

const trenCiz=(cx,haric)=>{if(!takip)return;trenVar=bak.z>=.02;const l=takip.yoldakiler();takip.tren(cx,haric?l.filter(b=>!haric.has(b.id)):l,bak.z)};
// rayı izleyen vagonlar; s aracın ortası
const tren3=(cx,g,s,renk,n)=>{const k=Math.max(1.6,34/(11.5*bak.z)),L=g.s.at(-1),ad=12.4*k,orta=Math.max(ad*n/2,Math.min(L-ad*n/2,s)),l=[];for(let i=0;i<n;i++){const o=orta+(i-(n-1)/2)*ad,p=nokta(g,Math.max(0,Math.min(L,o-ad*.4))),q=nokta(g,Math.max(0,Math.min(L,o+ad*.4))),x=X((p[1]+q[1])/2),y=Y((p[0]+q[0])/2);let a=X(q[1])-X(p[1]),b=Y(q[0])-Y(p[0]);const h=Math.hypot(a,b)||1;l.push([x,y,[a/h,b/h]])}
 for(const [x,y,v] of [...l].sort((a,b)=>ekrM(a[0],a[1])[1]-ekrM(b[0],b[1])[1]))otobusCiz(cx,ekrM,bak.z,x,y,v,renk,k);const [x,y]=l[n>>1],p=ekrM(x,y,3.2*k);return[p[0],p[1]-22]};
const pusula=()=>{$('pusula').hidden=!uc.ac||Math.abs(uc.be)<.04;$('pusula').firstElementChild.style.transform=`rotate(${uc.be}rad)`};
const don3=(a,x,y)=>{const p=yerM(x,y);uc.be=((uc.be+a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;const n=yerM(x,y);bak.x+=p[0]-n[0];bak.y+=p[1]-n[1];pusula();boya()};
function boyut(){W=innerWidth;Hh=innerHeight;const r=devicePixelRatio||1;cv.width=W*r;cv.height=Hh*r;menuSabit();if(D&&bak.z<1)cerceveSimdi()}
const cerceve=()=>{const y=yollar[S.acik],n=[];if(S.a)n.push([S.a.lat,S.a.lon]);if(S.b)n.push([S.b.lat,S.b.lon]);if(y)y.bacak.forEach(b=>b.hat&&b.duraklar.forEach(s=>n.push(Motor.durak(s).slice(1,3))));if(n.length<2)sigdir([[38.37,26.99],[38.51,27.23]]);else sigdir(n)};
const ustEkran=()=>canli.acik?canli:hatlar.acik?hatlar:null,cerceveSimdi=()=>(ustEkran()?.cerceve||cerceve)();
const taban=document.createElement('canvas'),H_=Harita(X,Y),Rk={};let tabanIm=null,tabanB=null,tabanZ=0,sonZ=0,zAn=0,renkIm='';let ana=[];const par=new Map();let kay=null;
const zoom=(k,x,y)=>{canli.elle();iptal();if(x===undefined){const a=alan();x=(a.l+a.r)/2;y=(a.t+a.b)/2}mentese();const z=Math.min(uc.ac?2.4:.6,Math.max(uc.ac?.03:.004,bak.z*k)),p=yerM(x,y);bak.z=z;const n=yerM(x,y);bak.x+=p[0]-n[0];bak.y+=p[1]-n[1];$('sor').hidden=true;boya()};
cv.addEventListener('pointerdown',e=>{canli.elle();iptal();mentese();cevir=0;cv.setPointerCapture(e.pointerId);par.set(e.pointerId,[e.clientX,e.clientY]);kay=par.size===1?[e.clientX,e.clientY]:null;$('sor').hidden=true});
cv.addEventListener('pointermove',e=>{const o=par.get(e.pointerId);if(!o)return;const y=[e.clientX,e.clientY];
 if(par.size===2){const d=[...par].find(p=>p[0]!==e.pointerId)[1];const u=Math.hypot(o[0]-d[0],o[1]-d[1]),v=Math.hypot(y[0]-d[0],y[1]-d[1]);par.set(e.pointerId,y);if(u>0&&v>0){const ox=(y[0]+d[0])/2,oy=(y[1]+d[1])/2;zoom(v/u,ox,oy);
   if(uc.ac){let a=Math.atan2(y[1]-d[1],y[0]-d[0])-Math.atan2(o[1]-d[1],o[0]-d[0]);a=Math.atan2(Math.sin(a),Math.cos(a));cevir+=a;if(Math.abs(cevir)>.14||cevir===9){don3(a,ox,oy);cevir=9;duzBe=true}}}return}
 if(kay&&Math.hypot(y[0]-kay[0],y[1]-kay[1])<6)return;if(takip.acik&&bagli&&!(e.buttons===2||e.shiftKey))takipBagla(false);kay=null;par.set(e.pointerId,y);if(uc.ac&&(e.buttons===2||e.shiftKey)){duzBe=true;don3((o[0]-y[0])*.008,...uc.P);return}const p=yerM(...o),n=yerM(...y);bak.x+=p[0]-n[0];bak.y+=p[1]-n[1];boya()});
const birak=e=>{const dok=e.type==='pointerup'&&kay&&par.size===1&&D;const v=dok&&vurus.map(q=>[Math.hypot(q[0]-kay[0],q[1]-kay[1])-(q[3]-26),q]).filter(q=>q[0]<26).sort((a,b)=>a[0]-b[0])[0],hd=v&&v[1][2]();if(hd)takipAc(hd);else if(dok&&takip.acik);else if(dok&&canli.acik)canli.dokun(...kay);else if(dok&&!hatlar.acik){const p=ters(...kay);let en=null,m=450;for(const s of yerler){const u=Motor.mesafe(p.lat,p.lon,s.lat,s.lon);if(u<m){m=u;en=s}}
  const sec={ad:en?en.ad+' yakını':'Haritadan seçilen yer',lat:p.lat,lon:p.lon},s=$('sor');s.hidden=false;s.style.left=Math.min(W-105,Math.max(105,kay[0]))+'px';s.style.top=Math.max(76,kay[1])+'px';
  $('sorA').onclick=()=>{koy('a',sec)};$('sorB').onclick=()=>{koy('b',sec)}}par.delete(e.pointerId);if(!par.size)kay=null};
cv.addEventListener('pointerup',birak);cv.addEventListener('pointercancel',birak);
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
let cevir=0;cv.oncontextmenu=e=>{if(uc.ac)e.preventDefault()};$('pusula').onclick=()=>{duzBe=true;mentese();if(takip.acik&&bagli)ucus(()=>({c:takipYer(),z:bak.z,fi:uc.fi,be:0}),400);else don3(-uc.be,...uc.P)};$('tdon').onclick=()=>{duzBe=false;takipBagla(true);takipUc(700)};addEventListener('keydown',e=>{if(e.key==='Escape'&&takip?.acik)takipBitir()});$('uc').onclick=()=>ucAc(!uc.ac);
$('yakin').onclick=()=>zoom(1.6);$('uzak').onclick=()=>zoom(1/1.6);

/* arama */
const koy=(k,y)=>{S[k]=y;$('sor').hidden=true;kapat();S.acik=-1;hesapla(true)};
function kapat(){$('oneri').hidden=true;for(const k of ['a','b']){$(k).setAttribute('aria-expanded','false');if(document.activeElement!==$(k)||!odak)$(k).value=S[k]?.ad||''}odak=null}
function oner(k){odak=k;const q=kucult($(k).value.trim()),kel=q.split(/\s+/);ipucu=yerler.filter(y=>kel.every(w=>y.ara.includes(w))).sort((a,b)=>(b.hat*2+b.ara.startsWith(q))-(a.hat*2+a.ara.startsWith(q))).slice(0,8);sec=0;
 const o=$('oneri');o.hidden=false;o.style.top=k==='a'?'52px':'106px';$(k).setAttribute('aria-expanded','true');
 o.innerHTML=ipucu.map((y,i)=>`<button role="option" data-i="${i}" class="${i?'':'sec'}">${esc(y.ad)}<small>${esc(y.alt)}</small></button>`).join('')||'<p class="dip" style="margin:10px 12px">Bu adla bir yer yok. Haritaya dokunarak da seçebilirsin.</p>'}
for(const k of ['a','b']){const e=$(k);e.onfocus=()=>{e.select();const v=e.value;e.value='';oner(k);e.value=v;e.select()};e.oninput=()=>oner(k);
 e.onblur=()=>setTimeout(()=>{if(odak===k)kapat()},150);
 e.onkeydown=ev=>{if(ev.key==='Escape'){kapat();e.blur()}if(ev.key==='Enter'&&ipucu[sec]){const y=ipucu[sec];e.blur();koy(k,y)}
  if(/Arrow(Up|Down)/.test(ev.key)&&ipucu.length){ev.preventDefault();sec=(sec+(ev.key==='ArrowDown'?1:-1)+ipucu.length)%ipucu.length;[...$('oneri').children].forEach((b,i)=>{b.classList.toggle('sec',i===sec);if(i===sec)b.scrollIntoView({block:'nearest'})})}}}
$('oneri').onpointerdown=e=>e.preventDefault();
$('oneri').onclick=e=>{const b=e.target.closest('button');if(b){const k=odak,y=ipucu[b.dataset.i];$(k).blur();koy(k,y)}};
$('degis').onclick=()=>{[S.a,S.b]=[S.b,S.a];kapat();S.acik=-1;hesapla(true)};
$('simdi').onclick=()=>{Object.assign(S,simdi());S.acik=-1;hesapla()};
$('saat').onchange=e=>{if(e.target.value){S.saat=e.target.value;S.acik=-1;hesapla()}};$('gun').onchange=e=>{S.gun=+e.target.value;S.acik=-1;hesapla()};
$('kart').innerHTML=Object.entries(K).map(([i,k])=>`<button data-k="${i}">${k.ad}</button>`).join('');
$('kart').onclick=e=>{const k=e.target.dataset.k;if(k){S.kart=k;S.acik=-1;hesapla()}};
const rozet=h=>`<span class="r" style="--c:${Motor.hat(h).renk}">${esc(Motor.hat(h).ad)}</span>`,yaklasik=r=>(r.ucret.tahmini?'≈ ':'')+tl(r.ucret.net);
// otobüs bacağının harita çizgisi: güzergâh dosyası inene kadar duraklar düz bağlanır
const bacakIz=b=>b.iz||(Motor.desen(b.p).dur?b.duraklar.map(s=>Motor.durak(s).slice(1,3)):H_.iz(b.duraklar));
const izAl=r=>r.bacak.forEach(async b=>{if(!b.hat||b.iz)return;const p=Motor.desen(b.p);if(!p.dur)return;const g=await guzergahAl(b.hat,p.yon);if(!g)return;const L=g.s.at(-1),x=p.of[b.i]*L,y=p.of[b.j]*L;b.iz=[nokta(g,x),...g.p.filter((_,i)=>g.s[i]>x&&g.s[i]<y),nokta(g,y)];boya()});
// otobüs seferleri Yol bul ilk açıldığında iner
let O=null,otoIs=null,otoHata=false;
const otoAl=()=>{if(!O||Motor.otobusVar())return;otoIs||=fetch('veri/otobus-sefer.json').then(r=>r.ok?r.json():Promise.reject()).then(d=>{Motor.otobusEkle(O.durak,O.hat,d);otoHata=false}).catch(()=>{otoHata=true;otoIs=null}).then(()=>{if(S.acik<0)hesapla()})};
let sira=0;
const sakla=()=>{yaz('rota',{a:S.a,b:S.b,kart:S.kart})};
function hesapla(cer){
 $('a').value=S.a?.ad||'';$('b').value=S.b?.ad||'';$('saat').value=S.saat;$('gun').value=S.gun;for(const b of $('kart').children)b.setAttribute('aria-pressed',b.dataset.k===S.kart);
 yollar=[];sakla();const no=++sira;
 if(S.a&&S.b&&Motor.otobusVar()){$('not').textContent='Yollar aranıyor…';$('liste').innerHTML='';detay();boya();setTimeout(()=>{if(no===sira)bul(cer)},30)}else bul(cer)}
function bul(cer){let n='';
 if(!S.a||!S.b)n='Nereden ve nereye gideceğini seç. Haritaya dokunarak da seçebilirsin.';
 else{const [h,m]=S.saat.split(':').map(Number);let r=Motor.ara(S.a,S.b,h*60+m,S.gun,S.kart);
  if(!r.yollar.length&&!r.yaya){if(S.kart==='kredi'&&Motor.ara(S.a,S.b,h*60+m,S.gun,'tam').yollar.length)n='Bu yolda kredi kartı geçmeyen bir hat var (İZBAN veya gittiğin kadar öde otobüsü). İzmirim Kart türlerinden birini seç.';
   else{r=Motor.ara(S.a,S.b,300,S.gun,S.kart);n=r.yollar.length?'Bu saatten sonra sefer yok. Aynı gün tarifesinin sabah ilk seferleri:':Motor.otobusVar()?'Bu iki yer arasında yürünebilir mesafede uygun yol bulunamadı.':''}}
  else if(r.yaya)n=`Yürüyerek yaklaşık ${r.yaya.dk} dk (${mt(r.yaya.m)}).`;
  yollar=r.yollar;if(!Motor.otobusVar())n=(n+(otoHata?' Otobüs seferleri yüklenemedi, yalnız raylı sistem ve vapur gösteriliyor.':' Otobüs seferleri yükleniyor…')).trim()}
 $('not').textContent=n;liste();if(cer)cerceve();else boya()}
function liste(){const l=yollar,hiz=l[0],uc=l.length>1&&l.reduce((a,b)=>b.ucret.net<a.ucret.net?b:a);
 $('liste').innerHTML=l.map((r,i)=>`<button class="yol" data-i="${i}">${l.length>1&&(r===hiz||r===uc)?`<span class="et">${r===hiz&&(r===uc||r.ucret.net===uc.ucret.net)?'En hızlı ve en ucuz':r===hiz?'En erken varış':uc.ucret.net<hiz.ucret.net?'En ucuz':''}</span>`:''}<b>${Math.round(r.var-r.cik)} dk</b><span class="tl">${yaklasik(r)}</span><span class="alt">${hh(r.cik)} çık, ${hh(r.var)} var</span><span class="alt">${r.binis>1?r.binis-1+' aktarma':'aktarmasız'}</span><span class="rozetler">${r.bacak.filter(b=>b.hat).map(b=>rozet(b.hat)).join('<span class="y">›</span>')}<span class="y">${r.yuru?r.yuru+' dk yürüyüş':''}</span></span></button>`).join('');detay()}
$('liste').onclick=e=>{const b=e.target.closest('.yol');if(b){S.acik=+b.dataset.i;detay();belir($('detay'),26);$('panel').scrollTop=0;cerceve();$('geri').focus({preventScroll:true})}};
function detay(){const r=yollar[S.acik];$('detay').hidden=!r;$('arama').hidden=!!r;if(!r)return;
 const ad=s=>esc(Motor.durak(s)[0]),u=r.ucret;let h='',t=r.cik;
 if(!r.bacak[0].hat)h+=`<li class="yer" style="--c:var(--ink)"><div class="du">${esc(S.a.ad)}<time>${hh(t)}</time></div></li>`;
 r.bacak.forEach((b,i)=>{if(!b.hat){h+=`<li class="yuru">${mt(b.m)} yürü, ${b.yuru} dk</li>`;return}
  const n=b.duraklar.length-1,p=Motor.desen(b.p),oto=!!p.dur,hb=Motor.hat(b.hat),c=hb.renk,kod=Motor.durak(b.duraklar[0])[4],yk=v=>v?'≈ ':'',ara=b.duraklar.slice(1,-1).map(ad).join('<br>'),bas=`${rozet(b.hat)} ${oto?esc(hb.uc[p.yon]):ad(b.yon)} yönü<br><b>${n} durak, ${Math.round(b.var-b.kalk)} dk</b>`;
  h+=`<li style="--c:${c}"><div class="du"><span>${ad(b.duraklar[0])}${oto?` <small>${kod}</small>`:''}</span><time>${yk(oto&&b.i)}${hh(b.kalk)}</time></div>${ara?`<details><summary>${bas}</summary><p>${ara}</p></details>`:`<p style="margin:4px 0 10px;font-size:15px">${bas}</p>`}${oto?`<button class="izle" data-kod="${kod}" data-h="${esc(b.hat)}">${esc(b.hat)} nerede? Durağı canlı izle</button>`:''}</li><li class="in" style="--c:${c}"><div class="du">${ad(b.duraklar.at(-1))}<time>${yk(oto)}${hh(b.var)}</time></div></li>`});
 if(!r.bacak.at(-1).hat)h+=`<li style="--c:var(--vurgu)"><div class="du">${esc(S.b.ad)}<time>${hh(r.var)}</time></div></li>`;
 const uzun=[...new Set(u.satir.filter(x=>x.mesafeli).map(x=>esc(Motor.hat(x.hat).ad)))].join(' ve ');const s=u.satir.map(x=>x.mesafeli?`<div class="s">${rozet(x.hat)}<span>Binişte çekilir</span><span>${tl(x.cek)}</span><i>Çıkışta iade</i><em>−${tl(x.iade)}</em><i class="y">${x.km.toLocaleString('tr-TR',{maximumFractionDigits:1})} km${x.ind?', aktarma indirimi düşüldü':''}</i></div>`:`<div class="s">${rozet(x.hat)}<span>${x.aktarma?(x.net?'Aktarma farkı':'Aktarma, 90 dk içinde'):x.yari?'Halk Taşıt, yarı fiyat':x.hakYok&&r.binis>1?'Biniş, aktarma hakkı yok':'Biniş'}</span><span>${x.net?tl(x.net):'ücretsiz'}</span></div>`).join('');
 $('detay').innerHTML=`<button id="geri"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 6 10l6 6"/></svg>Tüm yollar</button><div id="ozet"><strong>${Math.round(r.var-r.cik)} dk</strong><span>${hh(r.cik)} çık<br>${hh(r.var)} var</span></div><ol>${h}</ol>
 <div id="ucret"><div class="top"><h2>Ücret, ${K[S.kart].ad}</h2><strong>${yaklasik(r)}</strong></div>${s}<p id="bak">${S.kart==='kredi'?`Karttan toplam ${tl(u.net)} çekilir`:`Kartında en az ${Math.ceil(u.enAz)} TL olsun`}${u.enAz>u.net&&u.tahmini?`<small>${uzun} binişte hattın sonuna kadar olan ücreti çeker. İnişte kartını yeniden okut ki fazlası iade edilsin.</small>`:''}</p>${u.tahmini?`<p class="dip">${uzun} için km, çekim ve iade hesabı tahminidir; resmî hesaplayıcıyla henüz doğrulanmadı.</p>`:''}${r.bacak.some(b=>b.hat&&Motor.desen(b.p).dur)?'<p class="dip">≈ işaretli saatler tahmindir. Belediye otobüsün yalnız ilk duraktan kalkış saatini yayımlıyor; trafiğe göre birkaç dakika oynayabilir. Çıkmadan canlı konuma bak.</p>':''}</div>`;
 $('detay').onclick=e=>{const b=e.target.closest('.izle');if(b){canli.git(+b.dataset.kod);sekme('durak');canli.suz(b.dataset.h)}};izAl(r);
 $('geri').onclick=()=>{S.acik=-1;detay();belir($('arama'),-26);cerceve()}}

function tema(t){if(t)document.documentElement.dataset.tema=t;else delete document.documentElement.dataset.tema;for(const b of $('gorunum').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.t===t);yaz('tema',t)}
tema(oku('tema',''));
$('gorunum').onclick=e=>{const t=e.target.dataset.t;if(t!==undefined)tema(t)};
// güzergâh: hat dosyası ilk gerektiğinde iner
const hatDosya=new Map(),guzergahAl=async(hat,yon)=>{if(!hatDosya.has(hat))hatDosya.set(hat,fetch('veri/hat/'+encodeURIComponent(hat)+'.json').then(r=>r.ok?r.json():{}).catch(()=>{hatDosya.delete(hat);return{}}));
 const p=(await hatDosya.get(hat))[yon];if(!p)return null;const s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+Motor.mesafe(...p[i-1],...p[i]));return{p,s}};
const izdusum=(g,la,lo,en=1e12)=>{let m=1e9,r=0;for(let i=1;i<g.p.length;i++){if(g.s[i-1]>en)break;const [a,b]=g.p[i-1],[c,d]=g.p[i],dx=(c-a)*111200,dy=(d-b)*87200,L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((la-a)*111200*dx+(lo-b)*87200*dy)/L)):0,u=Math.hypot((la-a)*111200-t*dx,(lo-b)*87200-t*dy);if(u<m){m=u;r=g.s[i-1]+t*Math.sqrt(L)}}return[r,m]};
const nokta=(g,s)=>{let a=0,b=g.s.length-1;while(b-a>1){const m=a+b>>1;g.s[m]<=s?a=m:b=m}const t=Math.max(0,Math.min(1,(s-g.s[a])/(g.s[b]-g.s[a]||1)));return[g.p[a][0]+t*(g.p[b][0]-g.p[a][0]),g.p[a][1]+t*(g.p[b][1]-g.p[a][1])]};
let HZ=null;fetch('veri/hiz.json').then(r=>r.ok?r.json():null).then(d=>HZ=d).catch(()=>{});
const hizi=(h,y)=>HZ?.hat[h]?.[y]||HZ?.genel||4.64;
const ortak={vur,hizi,trenCiz,tkp:(h,o)=>takipAc(h,o),seferAl:async()=>{if(!Motor.otobusVar())otoAl();await otoIs},oto3,uc,$,esc,ekr,boya,sigdir,kucult,oku,yaz,guzergahAl,izdusum,nokta},hatlar=HatEkrani(ortak);
const canli=DurakEkrani({...ortak,yakinlik:()=>bak.z,iz:(a,b,f)=>H_.arada(a,b,f),hatIz:l=>H_.iz(l),Motor});
// Telefonda menü aşağı sürüklenince iner, harita büyür. Görünen alanın ortasındaki yer ortada kalır.
{const pn=$('panel'),tut=$('tut'),mobil=()=>innerWidth<=680;let anim=0,bas=null;
const enCok=()=>Math.max(0,Hh-pn.offsetTop-66);
const koyK=v=>{v=Math.max(0,Math.min(enCok(),v));bak.y-=(v-kayma)/2/bak.z;kayma=v;pn.style.transform=v?`translateY(${v}px)`:'';boya()};
const yazi=()=>{if(!kapali)return;let t;
 if(takip.acik)t=takip.ozet();else if(canli.acik){const a=canli.ozet();t=$('durakAd').textContent+(a?': '+a:'')}else if(hatlar.acik)t=hatlar.ozet();
 else{const y=yollar[S.acik>=0?S.acik:0];t=S.a&&S.b&&y?`${S.a.ad} → ${S.b.ad}: ${y.var-y.cik} dk`:'Yol bul'}
 if($('tutYazi').textContent!==t)$('tutYazi').textContent=t};
const durumK=k=>{kapali=k;document.body.classList.toggle('kapali',k);tut.setAttribute('aria-expanded',!k);k?tut.removeAttribute('aria-label'):tut.setAttribute('aria-label','Menüyü gizle, haritayı büyüt');for(const e of pn.children)if(e!==tut)e.inert=k;if(k)pn.scrollTop=0;yazi()};
const git=k=>{cancelAnimationFrame(anim);$('sor').hidden=true;if(k)durumK(true);const b=kayma,h=k?enCok():0,z0=performance.now(),s=matchMedia('(prefers-reduced-motion:reduce)').matches?1:260;
 (function f(z){const t=Math.min(1,Math.max(0,(z-z0)/s));koyK(b+(h-b)*(1-(1-t)**3));if(t<1)anim=requestAnimationFrame(f);else if(!k)durumK(false)})(s===1?z0+1:z0)};
menuAc=()=>{if(kapali)git(false)};menuSabit=()=>{if(!mobil()){if(kapali||kayma){kayma=0;pn.style.transform='';durumK(false)}}else if(kapali){kayma=enCok();pn.style.transform=`translateY(${kayma}px)`}};
const basla=(x,y,e)=>{bas={x,y,k:kayma,tut:tut.contains(e.target),ust:pn.scrollTop<=0,sur:false,sy:y,sz:e.timeStamp,hiz:0}};
const oyna=(x,y,e)=>{if(!bas)return false;const dx=x-bas.x,dy=y-bas.y;
 if(!bas.sur){if(Math.hypot(dx,dy)<4)return false;if(!bas.tut&&!(bas.ust&&dy>Math.abs(dx))){bas=null;return false}bas.sur=true;cancelAnimationFrame(anim);bas.y=y;bas.k=kayma;$('sor').hidden=true;document.activeElement?.blur()}
 const dt=e.timeStamp-bas.sz;if(dt>0){bas.hiz=.6*(y-bas.sy)/dt+.4*bas.hiz;bas.sy=y;bas.sz=e.timeStamp}
 koyK(bas.k+y-bas.y);return true};
const bitir=e=>{const b=bas;bas=null;if(!b?.sur)return;const h=e.timeStamp-b.sz>90?0:b.hiz;git(h>.35?true:h<-.35?false:kayma>enCok()*(kapali?.7:.3));sustur=performance.now()};let sustur=-1e9;
pn.addEventListener('touchstart',e=>{if(mobil()&&e.touches.length===1)basla(e.touches[0].clientX,e.touches[0].clientY,e);else if(bas?.sur)bitir(e);else bas=null},{passive:true});
pn.addEventListener('touchmove',e=>{if(bas&&!bas.sur&&!e.cancelable){bas=null;return}if(oyna(e.touches[0].clientX,e.touches[0].clientY,e)&&e.cancelable)e.preventDefault()},{passive:false});
pn.addEventListener('touchend',bitir);pn.addEventListener('touchcancel',bitir);
tut.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'&&mobil()){tut.setPointerCapture(e.pointerId);basla(e.clientX,e.clientY,e)}});
tut.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')oyna(e.clientX,e.clientY,e)});tut.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')bitir(e)});tut.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')bitir(e)});
tut.onclick=()=>{if(performance.now()-sustur>350)git(!kapali)};setInterval(yazi,500)}
const SEK=['durak','hat','yol'],ID={durak:'durak',hat:'hat',yol:'yolbul'};
let sekIlk=true;function sekme(k){if(!SEK.includes(k))k='durak';const es=SEK.findIndex(x=>!$(ID[x]).hidden),ye=SEK.indexOf(k);document.body.classList.toggle('durakta',k!=='yol');SEK.forEach((x,i)=>{$(ID[x]).hidden=x!==k;const b=$('s'+(i+1));b.setAttribute('aria-selected',x===k);b.tabIndex=x===k?0:-1});$('panel').scrollTop=0;$('sor').hidden=true;yaz('sekme',k);
 if(k!=='durak')canli.kapat();if(k!=='hat')hatlar.kapat();if(k==='durak'){if(!canli.acik)canli.ac()}else if(k==='hat'){if(!hatlar.acik)hatlar.ac()}else{otoAl();cerceve()}if(es!==ye&&!sekIlk)belir($(ID[k]),ye>es?26:-26);sekIlk=false}
SEK.forEach((k,i)=>$('s'+(i+1)).onclick=()=>sekme(k));
$('sekme').onkeydown=e=>{const y={ArrowRight:1,ArrowLeft:-1}[e.key];if(y){const i=(SEK.findIndex((_,i)=>document.activeElement===$('s'+(i+1)))+y+3)%3;$('s'+(i+1)).focus();sekme(SEK[i])}};

/* açılış */
async function basla(){
 let oto,hv;try{[D,oto,hv]=await Promise.all(['sefer','otobus','harita'].map(async u=>{const r=await fetch('veri/'+u+'.json');if(!r.ok)throw 0;return r.json()}))}catch{$('durakAd').textContent='Veri yüklenemedi';$('durakAlt').textContent='İnternet bağlantını kontrol edip sayfayı yenile.';return}
 Motor.yukle(D);O=oto;H_.kur(hv,D);
 const enU={},vap=new Map();for(const p of D.pat){if(p[0]==='VAPUR')p[1].slice(1).forEach((s,i)=>vap.set([s,p[1][i]].sort().join(),[p[1][i],s]));else if(p[0]==='IZBAN'){}else if(!enU[p[0]]||enU[p[0]].length<p[1].length)enU[p[0]]=p[1]}
 enU.IZBAN=D.stops.map((s,i)=>i).filter(i=>D.stops[i][3]==='I').sort((a,b)=>D.stops[a][4]-D.stops[b][4]);
 ana=[...[...vap.values()].map(v=>['VAPUR',v]),...Object.entries(enU)];
 const gor=new Set();for(const s of D.stops){const ad=s[0].replace(/ \((Deniz|Kara)\)/,''),k=ad+s[3];if(gor.has(k))continue;gor.add(k);yerler.push({ad,alt:TUR[s[3]]+(s[3]==='V'?' iskelesi':' durağı'),lat:s[1],lon:s[2],hat:1})}
 for(const p of D.places)yerler.push({ad:p[0],alt:p[1].toLocaleLowerCase('tr').replace(/(^|\s)\S/g,c=>c.toLocaleUpperCase('tr'))+', otobüs durağı çevresi',lat:p[2],lon:p[3],hat:0});
 {const say=new Set(D.places.map(p=>kucult(p[0]+p[1]))),g=new Map();for(const [,ad,la,lo,il] of oto.durak){const k=kucult(ad+oto.ilce[il]);if(say.has(k))continue;const l=g.get(k)||g.set(k,[]).get(k),e=l.find(y=>Motor.mesafe(y.lat,y.lon,la,lo)<600);if(e){e.lat=(e.lat*e.n+la)/(e.n+1);e.lon=(e.lon*e.n+lo)/++e.n}else l.push({ad,alt:oto.ilce[il]+', otobüs durağı çevresi',lat:la,lon:lo,hat:0,n:1})}for(const l of g.values())yerler.push(...l)}
 for(const y of yerler)y.ara=kucult(y.ad+' '+y.alt);
 const bul=(a,t)=>{const y=yerler.find(y=>y.ad===a&&y.alt.startsWith(t));return y&&{ad:y.ad,lat:y.lat,lon:y.lon}};
 Object.assign(S,simdi(),{a:bul('Fahrettin Altay','Metro'),b:bul('Mavişehir','İZBAN')});
 try{const e=oku('rota',null);if(e?.a&&e.b)S.a=e.a,S.b=e.b;if(K[e?.kart])S.kart=e.kart}catch{}
 if(S.saat<'06:00')S.saat='09:00';
 if(window.UcBoyut)U3=UcBoyut({X,Y,boya,tuval:$('sahne')});$('uc').hidden=!U3;
 takip=Takip({$,esc,Motor,D,iz:l=>H_.iz(l),guzergahAl,izdusum,nokta,hatlar,canli,ekr,oto3,tren3,uc,vur,hizi,renk:h=>h==='zemin'?renkler:Motor.HATLAR[h]?.renk||OTOR[[...String(h)].reduce((a,c)=>a*7+c.charCodeAt(0),0)%8]});takip.bitir=takipBitir;
 canli.kur(oto,D);hatlar.kur(oto);boyut();hesapla(true);const dd=new URLSearchParams(location.search).get('durak');sekme(dd&&canli.git(dd)?'durak':oku('sekme','durak'));if(oku('3b',false))ucAc(true,true);if(dd)history.replaceState(null,'',location.pathname);
}
addEventListener('resize',boyut);matchMedia('(prefers-color-scheme:dark)').addEventListener('change',boya);const temaIz=new MutationObserver(boya);temaIz.observe(document.documentElement,{attributes:true});document.fonts?.ready.then(boya);
basla();
}

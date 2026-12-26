// Rastgele aramalarla rota ve ücret tutarlılığı (yaklaşık 45 sn): node test/rota.js [tohum] [oto]
const M=require('../js/motor.js'),J=f=>JSON.parse(require('fs').readFileSync(__dirname+'/../veri/'+f)),D=J('sefer.json'),oto=process.argv[3]==='oto';M.yukle(D);let Y=D.stops.map(s=>[s[1],s[2]]);
if(oto){const O=J('otobus.json');M.otobusEkle(O.durak,O.hat,J('otobus-sefer.json'));Y=O.durak.map(d=>[d[2],d[3]])}
let sd=+(process.argv[2]||1);const R=()=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let n=0,e=0,bos=0,ar=0,sayi={};const say=(k)=>sayi[k]=(sayi[k]||0)+1,S=Date.now();for(let i=0;i<40000&&Date.now()-S<45000;i++){const p=()=>{const s=Y[R()*Y.length|0];return{lat:s[0]+(R()-.5)*.01,lon:s[1]+(R()-.5)*.01}},a=p(),b=p(),t=360+R()*960|0,g=i%3,k=Object.keys(M.KART)[i%5],r=M.ara(a,b,t,g,k);ar++;if(!r.yollar.length)bos++;
for(const x of r.yollar){n++;const h=[];let c=x.cik,on=null,yer=[a.lat,a.lon],yur=false;
for(const l of x.bacak){if(l.hat){const q=M.desen(l.p),A=M.durak(l.duraklar[0]);if(q.hat!==l.hat||q.ss[l.i]!==l.duraklar[0]||q.ss[l.j]!==l.duraklar.at(-1)||l.i>=l.j)h.push('durak');
if(l.kalk!==M.an(q,g,l.t,l.i)||l.var!==M.an(q,g,l.t,l.j))h.push('tarife');if(l.kalk<c)h.push('erken '+(c-l.kalk));if(on&&l.kalk-c<(yur?0:1)+(q.dur||on.dur?1:0))h.push('pay '+(l.kalk-c));if(l.var<l.kalk)h.push('ters');
if(!yur&&M.mesafe(yer[0],yer[1],A[1],A[2])>41)h.push('isinlanma '+Math.round(M.mesafe(yer[0],yer[1],A[1],A[2])));c=l.var;on=q;const B=M.durak(l.duraklar.at(-1));yer=[B[1],B[2]];yur=false;if(k==='kredi'&&(M.hat(l.hat).tur==='izban'||M.hat(l.hat).tur==='otokm'))h.push('kredi kartı')}else{c+=l.yuru;yur=true}}
if(!yur&&M.mesafe(yer[0],yer[1],b.lat,b.lon)>41)h.push('hedefe varmadi');if(c!==x.var)h.push('varis '+(c-x.var));if(x.cik<t)h.push('cikis '+(t-x.cik));if(!(x.ucret.net>=0))h.push('eksi');if(x.ucret.enAz<x.ucret.net)h.push('enaz '+x.ucret.enAz+'<'+x.ucret.net);
h.forEach(q=>say(q.split(' ')[0]));if(h.length&&e++<2)console.log(h.join(),k,JSON.stringify(x.ucret),t,x.cik,x.var,x.bacak.map(b=>b.hat?`${b.hat} ${M.durak(b.duraklar[0])[0]}(${b.kalk})>${M.durak(b.duraklar.at(-1))[0]}(${b.var})`:'y'+b.yuru).join('/'))}}
console.log((oto?'otobüslü: ':'raylı: ')+ar+' arama, '+bos+' yolsuz, '+n+' yol, '+e+' hata',sayi);process.exit(e?1:0)

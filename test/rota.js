// Rastgele aramalarla rota ve ücret tutarlılığı (yaklaşık 50 sn): node test/rota.js [tohum]
const M=require('../js/motor.js'),D=JSON.parse(require('fs').readFileSync(__dirname+'/../veri/sefer.json'));M.yukle(D);
let sd=+(process.argv[2]||1);const R=()=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let n=0,e=0;const S=Date.now();for(let i=0;i<40000&&Date.now()-S<50000;i++){const p=()=>{const s=D.stops[R()*D.stops.length|0];return{lat:s[1]+(R()-.5)*.01,lon:s[2]+(R()-.5)*.01}},a=p(),b=p(),t=360+R()*960|0,k=Object.keys(M.KART)[i%5],r=M.ara(a,b,t,i%3,k);
for(const x of r.yollar){n++;const h=[];let c=x.cik;for(const l of x.bacak){if(l.hat){const q=D.pat[l.p],j=q[1].indexOf(l.duraklar[0]);if(j<0||q[0]!==l.hat)h.push('durak');if(l.kalk<c)h.push('erken '+(c-l.kalk));if(l.var<l.kalk)h.push('ters');c=l.var}else c+=l.yuru}
if(c!==x.var)h.push('varis '+(c-x.var));if(x.cik<t)h.push('cikis '+(t-x.cik));if(x.ucret.net<0)h.push('eksi');if(x.ucret.enAz<x.ucret.net)h.push('enaz '+x.ucret.enAz+'<'+x.ucret.net);
if(h.length&&e++<2)console.log(h.join(),k,JSON.stringify(x.ucret),t,x.cik,x.var,x.bacak.map(b=>b.hat?`${b.hat} ${D.stops[b.duraklar[0]][0]}(${b.kalk})>${D.stops[b.duraklar.at(-1)][0]}(${b.var})`:'y'+b.yuru).join('/'))}}
console.log(n+' yol, '+e+' hata');process.exit(e?1:0)

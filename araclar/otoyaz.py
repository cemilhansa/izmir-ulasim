from sira2 import *
import os
B=json.load(open('d/anahtar2.json')) if os.path.exists('d/anahtar2.json') else []
AN=sorted({tuple(a) for a in A}|{tuple(b) for b in B})
SQ,bel=kur(AN,True);print(sabitle(SQ,AN));q,ys=puanla(SQ,AN);print('anahtar',len(AN),q,'belirsiz',len(bel),sum(bel.values()))
# hangi yone ait oldugu belli olmayan ara duraklar yazilmaz: yolcuyu karsi kaldirima gondermeyelim
var={(h,y,kod[k]) for h,y,o,k in AN};at=0
for h in SQ:
  for y in SQ[h]:
    z,L=SQ[h][y];n=[]
    for e in z:
      iki=e[0] in bel and any(e[0]==w[0] for w in SQ[h].get(1-y,([],0))[0])
      if iki and (h,y,e[0]) not in var and 200<e[1]<L-200:at+=1
      else:n.append(e)
    SQ[h][y]=(n,L)
print('belirsiz diye atilan',at)
saat=json.load(open('d/saat.json'));saat=saat.get('Data',saat) if isinstance(saat,dict) else saat
T=C.defaultdict(lambda:[[],[],[]]);duz=C.Counter()
def hm(s):h,m=map(int,s.split(':'));t=h*60+m;return t+1440 if t<180 else t
for x in saat:
  h,y=str(x['HatNo']),x['Yon']-1;L=G[h].get(y)
  if not L or len(SQ[h][y][0])<2:duz['guzergahsiz']+=1;continue
  d=x['ServisSuresi'];d=d+1440 if d<0 else d;v=L[1]/1000/(d/60) if d else 999
  if not 8<=v<=62:d=max(4,round(L[1]/1000/(17 if L[1]<25000 else 28)*60));duz['sure duzeltildi']+=1
  T[h,y][x['Program']-1].append((hm(x['Saat']),d))
pat=[]
for (h,y),g in sorted(T.items(),key=lambda k:(int(re.sub(r'\D','',k[0][0])),k[0])):
  z,L=SQ[h][y];ds=[];fs=[];a=b=0
  for i,s,u,yan in z:
    f=min(1000,round(s/L*1000));ds.append(i-a);fs.append(f-b);a,b=i,f
  gg=[]
  for l in g:
    o=[];p=0
    for t,d in sorted(set(l)):o+=[t-p,d];p=t
    gg.append(o)
  pat.append([h,y,round(L/1000,1),ds,fs,gg])
s=json.dumps(pat,separators=(',',':'));open('/home/user/izmir-ulasim/veri/otobus-sefer.json','w').write(s)
print('desen',len(pat),dict(duz),len(s)//1024,'KB','durak/desen',round(sum(len(p[3]) for p in pat)/len(pat),1));print(ys[:20])

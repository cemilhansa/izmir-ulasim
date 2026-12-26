# tahmin ile gercek varisi karsilastir
import json,statistics as S,collections as C,datetime as dt
g=lambda s:dt.datetime.fromisoformat(s).timestamp()
R=[json.loads(l) for l in open('d/kayit.jsonl')];T=C.defaultdict(dict);son=max(r['t'] for r in R);W=C.defaultdict(list)
for r in R:
  W[r['d']].append(r['t'])
  for x in r['l']:T[r['d'],x['lineCode'],x['direction'],x['vehicleNo']][g(x['gpsTime'])]=(x['distanceToTarget'],x['durationToTarget'],x['stationOrder'],r['t'],x['averageSpeed'])
E=[];lag=[];sb=set()
for k,v in T.items():
  o=sorted(v.items());lag+=[a[3]-t for t,a in o]
  # yolculuklara ayir (mesafe ziplarsa yeni tur)
  tur=[[o[0]]]
  for a,b in zip(o,o[1:]):
    if b[1][0]>a[1][0]+1500:tur.append([])
    tur[-1].append(b)
  for q in tur:
    t,a=q[-1]
    if a[0]>400 or a[3]>son-60:continue
    var=t+a[0]/6.95
    for t0,b in q:
      if b[0]>800:E.append((b[0],b[1],var-t0,b[2]==0,k))
print('gozlem',len(E),'arac',len({e[4] for e in E}),'gps gecikme medyan',S.median(lag),'hiz sabiti',S.median(x['distanceToTarget']/x['durationToTarget'] for r in R for x in r['l'] if x['durationToTarget']>60))
for ad,F in(('yolda',[e for e in E if not e[3]]),('ilk durakta',[e for e in E if e[3]])):
  if not F:continue
  d=[(e[2]-e[1])/60 for e in F];print(ad,len(F),'arac',len({e[4] for e in F}),'ort sapma dk',round(S.mean(d),1),'medyan |sapma|',round(S.median(map(abs,d)),1),'gercek hiz m/s medyan',round(S.median(e[0]/e[2] for e in F),2))
  for a,b in((800,2000),(2000,4000),(4000,7000),(7000,20000)):
    q=[e for e in F if a<=e[0]<b]
    if q:print('  ',a,b,len(q),'arac',len({e[4] for e in q}),'servis dk',round(S.median(e[1] for e in q)/60,1),'gercek dk',round(S.median(e[2] for e in q)/60,1),'hiz',round(S.median(e[0]/e[2] for e in q),2),'2dk icinde %',round(100*sum(abs(e[2]-e[1])<120 for e in q)/len(q)))
print('--- araç başına (gözlemi çok olan ağır basmasın)')
by=C.defaultdict(list)
for e in E:
  if not e[3]:by[e[4]].append(e)
for a,b in((800,2000),(2000,4000),(4000,8000),(8000,20000)):
  v=[S.median(e[0]/e[2] for e in q) for q in([e for e in l if a<=e[0]<b] for l in by.values()) if q];d=[S.median((e[2]-e[1])/60 for e in q) for q in([e for e in l if a<=e[0]<b] for l in by.values()) if q]
  if v:print(a,b,'arac',len(v),'hiz medyan',round(S.median(v),2),'aralik',round(min(v),2),round(max(v),2),'sapma medyan dk',round(S.median(d),1),'min/max',round(min(d),1),round(max(d),1))
# birakmali capraz dogrulama: tek hiz + sabit
def fit(L):
  x=[S.median(e[0] for e in L[k]) for k in L];return S.median(S.median(e[0]/e[2] for e in l) for l in L.values())
yeni=[];eski=[];hz=[]
for k in by:
  h=fit({j:l for j,l in by.items() if j[3]!=k[3]});hz.append(h)
  for e in by[k]:yeni.append(abs(e[2]-e[0]/h)/60);eski.append(abs(e[2]-e[1])/60)
print('capraz dogrulama medyan/ortalama hata dk: servis',round(S.median(eski),2),round(S.mean(eski),2),'duzeltilmis',round(S.median(yeni),2),round(S.mean(yeni),2),'hiz',round(min(hz),2),round(max(hz),2))
Y=[e for l in by.values() for e in l]
print('servisten 1 dk+ erken gelen %',round(100*sum(e[2]<e[1]-60 for e in Y)/len(Y)),'| 2 dk icinde: servis %',round(100*sum(abs(e[2]-e[1])<=120 for e in Y)/len(Y)),'yeni %',round(100*sum(abs(e[2]-e[0]/4.64)<=120 for e in Y)/len(Y)))

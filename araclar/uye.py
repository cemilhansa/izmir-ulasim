import csv,json,collections as C
from dizi import *
U={}
for r in csv.DictReader(open('d/dg.csv',encoding='utf-8-sig'),delimiter=';'):U[int(r['DURAK_ID'])]=set((r['DURAKTAN_GECEN_HATLAR'] or '').strip().split('-'))-{''}
if __name__=='__main__':
  S={d[0] for d in O['durak']};H={h[0] for h in O['hat']};uh=set().union(*U.values())
  print('durak',len(U),'bizde olan',len(S&set(U)),'dosyada olmayan',len(S-set(U)),'hatsiz durak',sum(not v for v in U.values()));print('dosyada olmayan hat',sorted(H-uh),'bizde olmayan',sorted(uh-H)[:20])
  ok=C.Counter();kt=C.Counter()
  for h,y,o,k in A:
    v=k in U and h in U[k];ok[v]+=1
    if not v:kt[h]+=1
  print('anahtar uyumu',ok,kt.most_common(15))
  for lo in(-99,-12,-8,-4):
    for hi in(30,60):
      t=C.Counter();pl=C.defaultdict(list);bas=C.Counter()
      for h,y,o,k in A:
        if h not in uh:continue
        l=[v for v in GE.get((h,y),([],0))[0] if lo<=v[3] and v[2]<=hi and h in U.get(O['durak'][v[1]][0],())];w=[j for j,v in enumerate(l) if v[1]==kod.get(k)]
        if w:pl[h,y].append((o,min(w,key=lambda j:abs(j+1-o))))
        else:bas['yok']+=1
      for v in pl.values():
        v.sort()
        for a,b in zip(v,v[1:]):t[min(3,max(-3,(b[1]-a[1])-(b[0]-a[0])))]+=1
        bas[v[0][1]+1-v[0][0]]+=1
      print(lo,hi,'fark',sorted(t.items()),'ilk sira farki',bas.most_common(5))

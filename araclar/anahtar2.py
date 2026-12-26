from sira2 import *
import subprocess,time,sys
from concurrent.futures import ThreadPoolExecutor
SQ,b=kur(A,True);bil={a[3] for a in A}
w=C.Counter()
for h in SQ:
  for y in SQ[h]:
    for i,s,u,yan in SQ[h][y][0]:
      if abs(yan)<2.5 or u>25:w[i]+=1
      if i in b:w[i]+=3
L=[O['durak'][i][0] for i,_ in w.most_common() if O['durak'][i][0] not in bil][:2600];print('sorulacak',len(L),'aday',len(w),flush=True)
def g(k):
  t=time.time();r=subprocess.run(['curl','-sS','-m','12','https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/Araclar/DuragaYaklasanOtobusler?durakKodu='+str(k)],capture_output=True);time.sleep(max(0,.6-(time.time()-t)))
  try:return k,json.loads(r.stdout)['Data']['data']
  except Exception:return k,None
B=set();n=bos=0;t0=time.time()
with ThreadPoolExecutor(5) as ex:
  for k,l in ex.map(g,L):
    n+=1;bos+=l is None
    for x in l or []:
      B.add((x['lineCode'],x['direction'],x['targetStationOrder'],int(k)))
      if x.get('nextStationCode') and x.get('nextStationOrder') is not None:B.add((x['lineCode'],x['direction'],x['nextStationOrder'],int(x['nextStationCode'])))
    if n%200==0:json.dump(sorted(B),open('d/anahtar2.json','w'));print(n,bos,len(B),round(time.time()-t0),flush=True)
json.dump(sorted(B),open('d/anahtar2.json','w'));print('bitti',n,bos,len(B))

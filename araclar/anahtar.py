# cevap anahtarı: (hat,yon,sira)->durak kodu
import json,subprocess,random,collections as C,time
from concurrent.futures import ThreadPoolExecutor
O=json.load(open('/home/user/izmir-ulasim/veri/otobus.json'));random.seed(7)
G={}
for h in O['hat']:G[h[0]]=json.load(open(f'/home/user/izmir-ulasim/veri/hat/{h[0]}.json'))
# her hattan bir durak: guzergahin son ceyregine yakin
S=set()
for h,g in G.items():
  for y,p in g.items():
    q=p[int(len(p)*random.uniform(.5,.95))];S.add(min(O['durak'],key=lambda d:abs(d[2]-q[0])+abs(d[3]-q[1])*.78)[0])
S=random.sample(sorted(S),min(len(S),430));print('durak',len(S))
def g(k):
  r=subprocess.run(['curl','-sS','-m','12','https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/Araclar/DuragaYaklasanOtobusler?durakKodu='+str(k)],capture_output=True)
  try:return k,json.loads(r.stdout)['Data']['data']
  except Exception:return k,None
t=time.time()
with ThreadPoolExecutor(6) as ex:R=list(ex.map(g,S))
A=[];bos=sum(l is None for k,l in R)
def ek(k,l):
  for x in l or []:
    A.append([x['lineCode'],x['direction'],x['targetStationOrder'],int(k)])
    if x.get('nextStationCode') and x.get('nextStationOrder') is not None:A.append([x['lineCode'],x['direction'],x['nextStationOrder'],int(x['nextStationCode'])])
for k,l in R:ek(k,l)
for q in open('d/kayit.jsonl'):q=json.loads(q);ek(q['d'],q['l'])
A=sorted({tuple(a) for a in A});json.dump(A,open('d/anahtar.json','w'));print('sn',round(time.time()-t),'hatali',bos,'cift',len(A),'hat-yon',len({a[:2] for a in A}),'celiski',sum(v>1 for v in C.Counter(a[:3] for a in A).values()))

import json,subprocess,time,math,csv,collections as C
from concurrent.futures import ThreadPoolExecutor
sa=json.load(open('d/saat.json'));sa=sa.get('Data',sa) if isinstance(sa,dict) else sa
H=[str(h) for h,_ in C.Counter(x['HatNo'] for x in sa if x['Program']==2).most_common(40)]
def g(h):
  r=subprocess.run(['curl','-sS','-m','15','https://openapi.izmir.bel.tr/api/iztek/hatotobuskonumlari/'+h],capture_output=True)
  try:return h,json.loads(r.stdout)['HatOtobusKonumlari']
  except Exception:return h,None
R=[]
for k in range(3):
  if k:time.sleep(35)
  with ThreadPoolExecutor(5) as ex:R.append((time.time(),dict(ex.map(g,H))))
json.dump(R,open('d/cift.json','w'))
G=C.defaultdict(list)
for q in csv.reader(open('d/guz.csv',encoding='utf-8-sig'),delimiter=';'):
  if q[0] in H:G[q[0],int(q[1])-1].append((float(q[3]),float(q[2])))
f=lambda x:(float(x['KoorX'].replace(',','.')),float(x['KoorY'].replace(',','.')))
D=lambda a,b:math.hypot((a[0]-b[0])*111200,(a[1]-b[1])*87200)
cnt=C.Counter();sira=C.Counter();u=[];ust=[];both=C.Counter();aralik=[]
for h in H:
  L=[r[1][h] for r in R]
  if any(l is None for l in L):cnt['yok']+=1;continue
  cnt['kayit']+=len(L[0]);ids=C.Counter(x['OtobusId'] for x in L[0]);cnt['cift']+=sum(v==2 for v in ids.values());cnt['3+']+=sum(v>2 for v in ids.values());cnt['tek']+=sum(v==1 for v in ids.values())
  for x in L[0]:
    for y in(0,1):
      g_=G.get((h,y));
      if g_:both['ayni' if y==x['Yon'] else 'ters',min(D(f(x),p) for p in g_)<120]+=1
  for i,v in ids.items():
    if v!=2:continue
    P=[[f(x) for x in l if x['OtobusId']==i] for l in L]
    if any(len(p)!=2 for p in P):cnt['degisken']+=1;continue
    aralik.append(D(*P[0]))
    # ardisik orneklerde: onceki listedeki hangi nokta sonraki listede aynen duruyor
    for a,b in zip(P,P[1:]):
      if a==b:sira['degismedi']+=1
      elif b[0]==a[1]:sira['eski yeni[0]e kaydi']+=1
      elif b[1]==a[0]:sira['eski yeni[1]e kaydi']+=1
      elif b[0]==a[0]:sira['[0] sabit [1] oynadi']+=1
      elif b[1]==a[1]:sira['[1] sabit [0] oynadi']+=1
      else:sira['ikisi de oynadi',D(a[1],b[0])<D(a[0],b[1])]+=1
aralik.sort();print(cnt,sira,both,'cift arasi m',[round(aralik[int(len(aralik)*q)]) for q in(.1,.5,.9)] if aralik else'')

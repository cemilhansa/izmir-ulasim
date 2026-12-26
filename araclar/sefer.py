import json,csv,io,zipfile,math,collections as C
J=lambda f:json.load(open(f))
stops=[];sid={}   # [ad, lat, lon, mod, km]
def S(k,n,la,lo,m,km=None):
  if k not in sid: sid[k]=len(stops);stops.append([n,round(float(la),5),round(float(lo),5),m]+([km] if km is not None else []))
  return sid[k]
def hm(t): h,m,s=map(int,t.split(':'));return h*60+m+s/60
def fix(x): return x+1440 if x<180 else x
pat=C.defaultdict(lambda:C.defaultdict(set))
def add(line,ss,ts,days):
  ts=[fix(ts[0])]+[None]*0+[t for t in ts[1:]]
  o=[0];prev=ts[0]
  for t in ts[1:]:
    while t<prev-1:t+=1440
    o.append(round(t-ts[0]));prev=t
  for d in days:pat[line,tuple(ss),tuple(o)][d].add(math.floor(ts[0]))
DI={'WEEKDAY':0,'SATURDAY':1,'SUNDAY':2}
lines=[]
for z,pre in(('metro.zip','M'),('tram.zip','T')):
  Z=zipfile.ZipFile(z);R=lambda f:list(csv.DictReader(io.StringIO(Z.read(f).decode('utf-8-sig'))))
  sn={s['stop_id']:s for s in R('stops.txt')}
  tr={t['trip_id']:t for t in R('trips.txt')};st=C.defaultdict(list)
  for x in R('stop_times.txt'):st[x['trip_id']].append((int(x['stop_sequence']),x['stop_id'],hm(x['departure_time'])))
  for t,x in st.items():
    x.sort();rt=tr[t]['route_id'];ln='M1' if pre=='M' else rt
    add(ln,[S(pre+a,sn[a]['stop_name'],sn[a]['stop_lat'],sn[a]['stop_lon'],pre) for _,a,_ in x],[c for *_,c in x],[DI[tr[t]['service_id']]])
iz=sorted(J('izs.json'),key=lambda s:s['IstasyonSirasi']);ids=[s['IstasyonId'] for s in iz]
km={1:0};
for i in ids:
  if i!=1:km[i]=J(f'api/izban_tutarhesaplama_1_{i}_0_false.json')['ToplamKm']
for s in iz:S(f"I{s['IstasyonId']}",{'Adnan Menderes Havalimanı':'Adnan Menderes Havalimanı'}.get(s['IstasyonAdi'],s['IstasyonAdi']),s['Enlem'],s['Boylam'],'I',km[s['IstasyonId']])
nz=0
for D in(ids,ids[::-1]):
  run={}  # (istasyon,varis)->trip
  for a,b in zip(D,D[1:]):
    new={}
    for x in J(f'api/izban_sefersaatleri_{a}_{b}.json'):
      d,v=hm(x['HareketSaati']),hm(x['VarisSaati'])
      t=run.pop(d,None) or run.pop(d-1,None) or run.pop(d-2,None) or run.pop(d-3,None) or ([a],[d]);t[0].append(b);t[1].append(v);new[v]=t
    for t in run.values():add('IZBAN',[sid[f'I{i}'] for i in t[0]],t[1],[0,1,2]);nz+=1
    run=new
  for t in run.values():add('IZBAN',[sid[f'I{i}'] for i in t[0]],t[1],[0,1,2]);nz+=1
nm={1:'Konak',2:'Karşıyaka',3:'Bostanlı',4:'Pasaport',5:'Alsancak',6:'Göztepe',7:'Üçkuyular',1019:'Karantina'};inv={v:k for k,v in nm.items()}
isk={s['IskeleId']:s for s in J('isk.json')}
for i,n in nm.items():S(f'V{i}',n+' İskelesi',isk[i]['Enlem'],isk[i]['Boylam'],'V')
nv=0;miss=0
import os
for di,d in enumerate((1,6,7)):
  A={}
  for i in nm:
    for j in nm:
      f=f'api/izdeniz_vapursaatleri_{i}_{j}_{d}_1.json'
      if i!=j and os.path.exists(f):
        for r in J(f):
          for q in r['seferSatirlari']:
            if not q['IptalMi']:A[i,j,hm(q['seferSaatleri'][0]['KalkisSaati'])]=hm(q['seferSaatleri'][-1]['VarisSaati'])
  # her bitisik parca ayri kalkis; zinciri kalkis saatinden kur
  dep=C.defaultdict(dict)
  for i in nm:
    for s in J(f'api/izdeniz_iskelesefersaatleri_{i}_{d}.json')['seferler']:
      dep[i][hm(s['KalkisSaati']),tuple(inv[v['iskeleAdi']] for v in s['VarisYerleri'])]=1
  used=set()
  for i in nm:
    for (t,ch) in dep[i]:
      ss=[i];ts=[t];a=i;c=t;ok=True
      for k,b in enumerate(ch):
        v=A.get((a,b,c))
        if v is None: ok=False;miss+=1;break
        ss.append(b);ts.append(v);rest=ch[k+1:]
        if rest:
          n=[x for x,c2 in dep[b] if c2==rest and v<=x<=v+10]
          if not n:break
          used.add((b,n[0],rest));c=n[0];a=b
      if len(ss)>1:dep[i][t,ch]=(ss,ts)
  for i in nm:
    for (t,ch),x in dep[i].items():
      if x!=1 and (i,t,ch) not in used:add('VAPUR',[sid[f'V{k}'] for k in x[0]],x[1],[di]);nv+=1
print('izban sefer',nz,'vapur',nv,'eksik',miss)
P=[[l,list(s),list(o),[sorted(d.get(k,())) for k in(0,1,2)]] for (l,s,o),d in pat.items()]
print('desen',len(P),C.Counter(p[0] for p in P),{l:[sum(len(p[3][d]) for p in P if p[0]==l) for d in(0,1,2)] for l in {p[0] for p in P}})
# yerler: otobus duraklari
def dist(a,b,c,d):return math.hypot((a-c)*111200,(b-d)*87200)
pl={}
for d in J('durak.json')['Data']:
  try:la,lo=float(d['X_Koordinati'].replace(',','.')),float(d['y_koordinati'].replace(',','.'))
  except:continue
  if min(dist(la,lo,s[1],s[2]) for s in stops)<900:
    n=d['DurakAdi'].strip();pl.setdefault((n,(d['IlceAdi'] or '').strip()),[]).append((la,lo))
places=[[n,i.title().replace('I','ı') if 0 else i,round(sum(x[0] for x in v)/len(v),4),round(sum(x[1] for x in v)/len(v),4)] for (n,i),v in sorted(pl.items()) if max(dist(*v[0],*x) for x in v)<900]
# harita
G=.0004;E=set();last=None
B=(37.92,38.82,26.70,27.46)
for r in csv.reader(open('guz.csv',encoding='utf-8-sig'),delimiter=';'):
  try:la,lo=float(r[3]),float(r[2])
  except:last=None;continue
  k=(r[0],r[1]);q=(round(la/G),round(lo/G/1.27))
  if last and last[0]==k and last[1]!=q and dist(la,lo,*last[2])<500 and B[0]<la<B[1] and B[2]<lo<B[3]:E.add((min(q,last[1]),max(q,last[1])))
  if not last or last[0]!=k or last[1]!=q:last=(k,q,(la,lo))
N=C.defaultdict(set)
for a,b in E:N[a].add(b);N[b].add(a)
def simp(p,e):
  if len(p)<3:return p
  a,b=p[0],p[-1];L=math.hypot(b[0]-a[0],b[1]-a[1]) or 1e-9
  m,i=max((abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/L if a!=b else math.hypot(q[0]-a[0],q[1]-a[1]),i) for i,q in enumerate(p[1:-1],1))
  return [a,b] if m<=e else simp(p[:i+1],e)[:-1]+simp(p[i:],e)
O=[]
for s in sorted(N,key=lambda n:(len(N[n])%2==0,n)):
  while N[s]:
    p=[s];c=s
    while N[c]:
      n=min(N[c]) if len(p)<2 else min(N[c],key=lambda x:abs(x[0]-2*c[0]+p[-2][0])+abs(x[1]-2*c[1]+p[-2][1]))
      N[c].discard(n);N[n].discard(c);p.append(n);c=n
    O.append(simp(p,.75))
O.sort(key=lambda p:(p[0][0]//50,p[0][1]))
ya=int(B[0]/G);xa=int(B[2]/G/1.27);f=[]
for p in O:
  y,x=p[0];t=[y-ya,x-xa]
  for q in p[1:]:t+=[q[0]-y,q[1]-x];y,x=q
  f.append(','.join(map(str,t)))
road=';'.join(f)
out=dict(tarih='2026-12-26',stops=stops,pat=P,places=places,road=road,grid=[ya*G,xa*G*1.27,G,G*1.27])
s=json.dumps(out,ensure_ascii=False,separators=(',',':'));open('../app/data.json','w').write(s)
print('durak',len(stops),'yer',len(places),'cizgi',len(O),'yol KB',len(road)//1024,'toplam KB',len(s)//1024)

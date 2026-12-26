import json,re
src=open('../fetch.py').read().split("st=[")[0]
exec(src)
isk={'Konak':1,'Karşıyaka':2,'Bostanlı':3,'Pasaport':4,'Alsancak':5,'Göztepe':6,'Üçkuyular':7,'Karantina':1019}
nm={v:k for k,v in isk.items()}
pairs=set()
for i in nm:
  for d in(1,6,7):
    for s in json.load(open(f'api/izdeniz_iskelesefersaatleri_{i}_{d}.json'))['seferler']:
      c=[i]+[isk[v['iskeleAdi']] for v in s['VarisYerleri']]
      pairs|={(a,b) for a,b in zip(c,c[1:])}
P=[f'izdeniz/vapursaatleri/{a}/{b}/{d}/1' for a,b in sorted(pairs) for d in(1,2,3,6,7)]
ids=[s['IstasyonId'] for s in json.load(open('izs.json')) if s['IstasyonId']!=1]
P+=[f'izban/tutarhesaplama/1/{i}/0/false' for i in ids]
with ThreadPoolExecutor(8) as ex:R=list(ex.map(g,P))
print(len(R),'hata',[p for p,r in R if r=='FAIL'])
for p,r in R:
  if r=='FAIL':continue
  if 'tutar' in p: print(p.split('/')[3],r['ToplamKm'],end=' | ')
  else:
    a,b,d=p.split('/')[2:5]
    print(nm[int(a)],nm[int(b)],d,[(len(x['seferSatirlari']),'-'.join(x['iskeleler'])) for x in r] if isinstance(r,list) else r)

import json,subprocess,os
from concurrent.futures import ThreadPoolExecutor
A='https://openapi.izmir.bel.tr/api/'
def g(p):
  f='api/'+p.replace('/','_')+'.json'
  if not os.path.exists(f):
    for _ in range(5):
      r=subprocess.run(['curl','-sS','-m','12',A+p],capture_output=True)
      try: json.loads(r.stdout);open(f,'wb').write(r.stdout);break
      except Exception: pass
    else: return (p,'FAIL')
  return (p,json.load(open(f)))
st=[s['IstasyonId'] for s in sorted(json.load(open('izs.json')),key=lambda s:s['IstasyonSirasi'])]
P=[f'izban/sefersaatleri/{a}/{b}' for x,y in zip(st,st[1:]) for a,b in((x,y),(y,x))]
isk=[1,2,3,4,5,6,7,1019]
P+=[f'izdeniz/iskelesefersaatleri/{i}/{g_}' for i in isk for g_ in(1,6,7)]
with ThreadPoolExecutor(6) as ex:R=list(ex.map(g,P))
print('toplam',len(R),'hata',[p for p,r in R if r=='FAIL'])
name={1:'Konak',2:'Karşıyaka',3:'Bostanlı',4:'Pasaport',5:'Alsancak',6:'Göztepe',7:'Üçkuyular',1019:'Karantina'}
inv={v:k for k,v in name.items()}
for p,r in R:
  if p.startswith('izdeniz') and r!='FAIL':
    c={}
    for s in r['seferler']:
      k='>'.join(v['iskeleAdi'] for v in s['VarisYerleri'])+('*' if s['arabaliVapurSeferi'] else '');c[k]=c.get(k,0)+1
    print(p.split('/')[2:],name[int(p.split('/')[2])],c)
  elif r!='FAIL' and p.startswith('izban'): 
    pass
print('izban sayilari',[len(r) for p,r in R if p.startswith('izban') and r!='FAIL'])

import json,csv,collections as C,os,re,glob
Q=lambda f:json.load(open(f))
A='/home/user/izmir-ulasim/veri/';os.makedirs(A+'hat',exist_ok=True)
fl=lambda s:float(s.replace(',','.'))
def baslik(s):
  s=' '.join((s or '').split());return s
ds=Q('d/durak.json')['Data'];il=[];out=[];gor=set();atla=C.Counter()
for d in ds:
  try:k,la,lo=int(d['DurakKodu']),fl(d['X_Koordinati']),fl(d['y_koordinati'])
  except Exception:atla['koordinat yok']+=1;continue
  if not(37.4<la<39.4 and 26<lo<28.3):atla['disarida']+=1;continue
  if k in gor:atla['tekrar']+=1;continue
  gor.add(k);i=(d['IlceAdi'] or '').strip().replace('I','ı').replace('İ','i').lower();i=i and ({'i':'İ','ı':'I'}.get(i[0],i[0].upper())+i[1:])
  if i not in il:il.append(i)
  out.append([k,baslik(d['DurakAdi']),round(la,5),round(lo,5),il.index(i)])
out.sort();h=Q('d/hatlar.json');h=h.get('Data',h) if isinstance(h,dict) else h
def simp(p,e):
  st=[(0,len(p)-1)];keep={0,len(p)-1}
  while st:
    a,b=st.pop()
    if b-a<2:continue
    (ay,ax),(by,bx)=p[a],p[b];dy,dx=(by-ay)*111200,(bx-ax)*87200;L=dy*dy+dx*dx;m=0
    for i in range(a+1,b):
      y,x=(p[i][0]-ay)*111200,(p[i][1]-ax)*87200;t=max(0,min(1,(y*dy+x*dx)/L)) if L else 0;u=((y-t*dy)**2+(x-t*dx)**2)**.5
      if u>m:m,j=u,i
    if m>e:keep.add(j);st+=[(a,j),(j,b)]
  return [p[i] for i in sorted(keep)]
G=C.defaultdict(list)
for q in csv.reader(open('d/guz.csv',encoding='utf-8-sig'),delimiter=';'):
  if q[0]!='HAT_NO':
    p=(float(q[3]),float(q[2]));g=G[q[0],int(q[1])-1]
    if not g or g[-1]!=p:g.append(p)
hl=[];top=0
for x in h:
  n=str(x['HatNo']);y={str(a):[[round(c,5) for c in p] for p in simp(G[n,a],4)] for a in(0,1) if len(G.get((n,a),()))>1}
  if y:s=json.dumps(y,separators=(',',':'));top+=len(s);open(f'{A}hat/{n}.json','w').write(s)
  hl.append([n,baslik(x['HatBaslangic']),baslik(x['HatBitis']),x['TarifeBilgisiKodu'],1 if y else 0])
s=json.dumps(dict(tarih='2026-12-26',ilce=il,durak=out,hat=hl),ensure_ascii=False,separators=(',',':'));open(A+'otobus.json','w').write(s)
print(len(out),dict(atla),il,len(hl),'cizgisiz',[x[0] for x in hl if not x[4]],len(s)//1024,'KB hat top',top//1024,'KB')
print('hat dosyasi olmayan guzergah',{k[0] for k in G}-{x[0] for x in hl},C.Counter(x[3] for x in hl))

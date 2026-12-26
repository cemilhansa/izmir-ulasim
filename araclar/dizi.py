import json,csv,math,collections as C,statistics as st
KY,KX=111200,87200
O=json.load(open('/home/user/izmir-ulasim/veri/otobus.json'))
RAW=C.defaultdict(list)
for q in csv.reader(open('d/guz.csv',encoding='utf-8-sig'),delimiter=';'):
  if q[0]!='HAT_NO':
    p=(float(q[3])*KY,float(q[2])*KX);g=RAW[q[0],int(q[1])-1]
    if not g or g[-1]!=p:g.append(p)
Gz=C.defaultdict(list)
for i,d in enumerate(O['durak']):Gz[int(d[2]*KY//200),int(d[3]*KX//200)].append((i,d[2]*KY,d[3]*KX))
def gec(g,R=60):
  """guzergaha yakin durak gecisleri: (yol,durak,yan) ; yan>0 sag"""
  ac={};out=[];s=0
  for a,b in zip(g,g[1:]):
    dy,dx=b[0]-a[0],b[1]-a[1];L=math.hypot(dy,dx)
    y0,y1=sorted((a[0],b[0]));x0,x1=sorted((a[1],b[1]))
    for cy in range(int((y0-R)//200),int((y1+R)//200)+1):
      for cx in range(int((x0-R)//200),int((x1+R)//200)+1):
        for i,y,x in Gz.get((cy,cx),()):
          t=max(0,min(1,((y-a[0])*dy+(x-a[1])*dx)/L/L));ey,ex=y-a[0]-t*dy,x-a[1]-t*dx;u=math.hypot(ey,ex)
          if u>R:continue
          yan=(ex*dy-ey*dx)/L  # x dogu, y kuzey: sag pozitif
          v=(u,s+t*L,yan)
          k=ac.get(i)
          if k and v[1]-k[3]>250:out.append((k[1],i,k[0],k[2]));k=None
          if not k:ac[i]=[*v,v[1]]
          else:
            if v[0]<k[0]:k[:3]=v
            k[3]=v[1]
    s+=L
  out+=[(k[1],i,k[0],k[2]) for i,k in ac.items()];out.sort();return out,s
GE={k:gec(g) for k,g in RAW.items() if len(g)>1}
A=json.load(open('d/anahtar.json'));kod={d[0]:i for i,d in enumerate(O['durak'])}
if __name__=='__main__':
  print('anahtarda olup durak listesinde olmayan',sum(a[3] not in kod for a in A))
  D=[];yn=[]
  yok=0
  for h,y,o,k in A:
    e=[v for v in GE.get((h,y),([],0))[0] if v[1]==kod.get(k)]
    if not e:yok+=1;continue
    m=min(e,key=lambda v:v[2]);D.append(m[2]);yn.append(m[3])
  D.sort();yn.sort();n=len(D);print('60 m icinde bulunamayan',yok,'uzaklik yuzdelikler',[round(D[int(n*q)],1) for q in(.1,.5,.9,.95,.99)],'yan',[round(yn[int(n*q)],1) for q in(.01,.02,.05,.1,.5,.9,.99)])
  # yanlis taraf duraklar
  for lo in(-99,-8,-4,-1,0,1,2):
    for hi in(20,30,40):
      ok=C.Counter();f=0;pl=C.defaultdict(list)
      for h,y,o,k in A:
        l=[v for v in GE.get((h,y),([],0))[0] if lo<=v[3] and v[2]<=hi];w=[j for j,v in enumerate(l) if v[1]==kod.get(k)]
        ok['var' if w else 'yok']+=1
        if w:pl[h,y].append((o,min(w,key=lambda j:abs(j+1-o))))
      # sira: ayni hat-yonde iki anahtar arasi durak sayisi farki tutuyor mu
      t=C.Counter()
      for v in pl.values():
        v.sort()
        for a,b in zip(v,v[1:]):t[min(3,max(-3,(b[1]-a[1])-(b[0]-a[0])))]+=1
      print(lo,hi,dict(ok),'fark',sorted(t.items()))

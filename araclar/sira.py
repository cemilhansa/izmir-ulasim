from uye import *
P={i:(d[2]*KY,d[3]*KX) for i,d in enumerate(O['durak'])}
DUR=C.defaultdict(set)
for k,hs in U.items():
  for h in hs:DUR[h].add(kod[k])
def gecis(g,ds,R):
  """her durak icin guzergahtan gecisler: (s,durak,uzak,yan,yon(birim vektor))"""
  hz=C.defaultdict(list);s=0;B=250
  for a,b in zip(g,g[1:]):
    L=math.hypot(b[0]-a[0],b[1]-a[1])
    for cy in range(int((min(a[0],b[0])-R)//B),int((max(a[0],b[0])+R)//B)+1):
      for cx in range(int((min(a[1],b[1])-R)//B),int((max(a[1],b[1])+R)//B)+1):hz[cy,cx].append((s,a,b,L))
    s+=L
  o=[]
  for i in ds:
    y,x=P[i];l=[]
    for s0,a,b,L in hz.get((int(y//B),int(x//B)),()):
      dy,dx=(b[0]-a[0])/L,(b[1]-a[1])/L;t=max(0,min(L,(y-a[0])*dy+(x-a[1])*dx));ey,ex=y-a[0]-t*dy,x-a[1]-t*dx;u=math.hypot(ey,ex)
      if u<=R:l.append((s0+t,u,ex*dy-ey*dx,dy,dx))
    l.sort();gr=[]
    for v in l: # ardisik parcalari tek gecis say; yon degisirse (U donusu) ayir
      if gr and v[0]-gr[-1][-1][0]<120 and v[3]*gr[-1][-1][3]+v[4]*gr[-1][-1][4]>-.3:gr[-1].append(v)
      else:gr.append([v])
    for q in gr:
      m=min(q,key=lambda v:v[1]);o.append((m[0],i,m[1],m[2],m[3],m[4]))
  return o,s
def diziler(h,R=70,pay=0,EK=25,TOP=0):
  G=[RAW.get((h,y),[]) for y in(0,1)];ds=DUR[h];r=[];uz=[]
  for y in(0,1):
    if len(G[y])<2:continue
    o,s=gecis(G[y],ds,R);uz.append((y,s));r+=[(y,*v) for v in o]
  by=C.defaultdict(list)
  for v in r:by[v[2]].append(v)
  out={y:[] for y,_ in uz};
  for i,l in by.items():
    mn=min(v[3] for v in l)
    l=[v for v in l if v[3]<=mn+EK]
    for v in l:
      if any(w is not v and v[5]*w[5]+v[6]*w[6]<-.5 and w[4]>v[4]+pay for w in l):continue
      out[v[0]].append(v)
  yok=ds-set(by)
  d={}
  for y,s in uz:
    q=sorted(out[y],key=lambda v:v[1]);z=[]
    for v in q:
      if z and z[-1][0]==v[2]:continue
      z.append((v[2],v[1],v[3],v[4]))
    d[y]=(z,s)
  return d,yok
def puan(SQ,yaz=True):
  t=C.Counter();pl=C.defaultdict(list);yok=0;ys=[]
  for h,y,o,k in A:
    w=[j for j,v in enumerate(SQ[h][0].get(y,([],0))[0]) if v[0]==kod[k]]
    if w:pl[h,y].append((o,min(w,key=lambda j:abs(j+1-o))))
    else:yok+=1;ys.append((h,y,o,k))
  b0=C.Counter()
  for v in pl.values():
    v.sort();b0[v[0][1]+1-v[0][0]]+=1
    for a,b in zip(v,v[1:]):t[min(3,max(-3,(b[1]-a[1])-(b[0]-a[0])))]+=1
  return yok,sorted(t.items()),b0.most_common(6),ys,pl
if __name__=='__main__':
  for R in(70,120):
    for pay in(0,4):
      for EK in(15,30,60):
        SQ={h[0]:diziler(h[0],R,pay,EK) for h in O['hat']};q=puan(SQ);print(R,pay,EK,'eksik',q[0],q[1],q[2],'atanamayan durak',sum(len(v[1]) for v in SQ.values()),'toplam',sum(len(z[0]) for v in SQ.values() for z in v[0].values()))

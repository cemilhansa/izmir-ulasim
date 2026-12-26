from uye import *
import sira as S_, re
from sira import gecis,DUR,P,A,kod,RAW,O
H=[h[0] for h in O['hat']]
G={}
for h in H:
  G[h]={}
  for y in(0,1):
    g=RAW.get((h,y),[])
    if len(g)>1:
      o,s=gecis(g,DUR[h],120);G[h][y]=(o,s)
def kos(a,b):return a[-2]*b[-2]+a[-1]*b[-1]
def yakin_len(h,y):return G[h][y][1]
PU={}
def kur(anahtar=(),ikiz=True):
  # duragin baktigi yon: (dy,dx) oylari
  oy=C.defaultdict(lambda:[0,0,0])
  for h in H:
    for y in G[h]:
      for v in G[h][y][0]:
        if v[2]<35 and abs(v[3])>3:
          s=max(-1,min(1,v[3]/8));q=oy[v[1]];q[0]+=v[4]*s;q[1]+=v[5]*s;q[2]+=abs(s)
  kes=C.defaultdict(list)
  for h,y,o,k in anahtar:
    l=[v for v in G[h].get(y,([],0))[0] if v[1]==kod[k]]
    if len(l)==1 and l[0][2]<40:kes[kod[k]].append((l[0][4],l[0][5]))
  def yonu(i):
    if i in kes:
      a=kes[i];return sum(x[0] for x in a)/len(a),sum(x[1] for x in a)/len(a),3
    q=oy.get(i)
    if not q or q[2]<.3:return None
    return q[0]/q[2],q[1]/q[2],1
  SQ={};belirsiz=C.Counter();PU.clear()
  for h in H:
    by=C.defaultdict(list)
    for y in G[h]:
      for v in G[h][y][0]:by[v[1]].append((y,*v))
    tut=C.defaultdict(list);am={}
    for i,l in by.items():
      mn=min(v[3] for v in l);l=[v for v in l if v[3]<=mn+15];n=yonu(i)
      def puan(v):
        p=max(-1,min(1,v[4]/6))
        if n:p+=n[2]*(v[5]*n[0]+v[6]*n[1])
        return p
      sc=[puan(v) for v in l];kal=[];bel=False
      for v,q in zip(l,sc):PU[h,v[0],i,round(v[1])]=q-max([sc[b] for b,w in enumerate(l) if v[5]*w[5]+v[6]*w[6]<-.5],default=-9)
      for a,v in enumerate(l):
        ters=[b for b,w in enumerate(l) if b!=a and v[5]*w[5]+v[6]*w[6]<-.5]
        if any(sc[b]>sc[a]+.35 for b in ters):continue
        if ters and any(abs(sc[b]-sc[a])<=.35 for b in ters):bel=True
        kal.append(v)
      if bel:am[i]=kal
      tut[i]=kal
    if ikiz and am:
      ad=lambda i:re.sub(r'\s*\d+$','',O['durak'][i][1])
      for i in list(am):
        for v in am[i]:
          # ayni yonde yakinda, yeri kesin ayni adli durak varsa bu durak oburu icindir
          if any(j!=i and j not in am and ad(j)==ad(i) and any(w[0]==v[0] and abs(w[1]-v[1])<220 for w in tut[j]) for j in tut) and len(tut[i])>1:
            tut[i]=[w for w in tut[i] if w is not v]
        if len(tut[i])==1:am.pop(i)
    for i in am:belirsiz[i]+=1
    SQ[h]={}
    for y in G[h]:
      z=[]
      for v in sorted((v for l in tut.values() for v in l if v[0]==y),key=lambda v:v[1]):
        if not z or z[-1][0]!=v[2]:z.append((v[2],v[1],v[3],v[4]))
      SQ[h][y]=(z,G[h][y][1])
  return SQ,belirsiz
def puanla(SQ,A=A):
  t=C.Counter();yok=0;ys=[];pl=C.defaultdict(list);son=0
  for h,y,o,k in A:
    z=SQ[h].get(y,([],0))[0]
    if o>=len(z)*1.0+1:son+=1;continue
    w=[j for j,v in enumerate(z) if v[0]==kod[k]]
    if w:pl[h,y].append((o,min(w,key=lambda j:abs(j-o))))
    else:yok+=1;ys.append((h,y,o,k,len(z)))
  tot=f=0;tam=C.Counter()
  for v in pl.values():
    v.sort()
    for a,b in zip([(0,0)]+v,v):
      d=(b[1]-a[1])-(b[0]-a[0]);t[max(-3,min(3,d))]+=1;tot+=b[0]-a[0];f+=abs(d)
    tam[all(a==b for a,b in v)]+=1
  return dict(yok=yok,donus=son,fark=sorted(t.items()),aralik=tot,sapma=f,tamhat=dict(tam)),ys
def sabitle(SQ,A):
  '''cevap anahtarindaki sira numaralarina gore araya fazla girmis duragi cikar, eksik kalani ekle'''
  pl=C.defaultdict(dict);say=C.Counter()
  for h,y,o,k in A:pl[h,y][o]=kod[k]
  for (h,y),v in pl.items():
    if y not in SQ[h]:continue
    z,L=SQ[h][y];z=list(z);pas=G[h][y][0]
    # anahtardaki durak listede yoksa ekle (donus uzantisi degilse)
    for o,i in v.items():
      if o<=len(z) and not any(e[0]==i for e in z):
        c=[p for p in pas if p[1]==i]
        if len(c)==1 and abs(sum(e[1]<c[0][0] for e in z)-o)<=3:z.append((i,c[0][0],c[0][2],c[0][3]));z.sort(key=lambda e:e[1]);say['anahtar eklendi']+=1
    pin=[(0,-1.)]
    for o in sorted(v):
      if o==0:continue
      c=[e for e in z if e[0]==v[o] and e[1]>pin[-1][1]]
      if c:pin.append((o,min(c,key=lambda e:abs(sum(x[1]<e[1] for x in z)-o))[1]))
    for (o1,s1),(o2,s2) in zip(pin,pin[1:]):
      ic=[e for e in z if s1<e[1]<s2] if s1>=0 else [e for e in z if e[1]<s2]
      ist=o2-o1-1 if s1>=0 else o2
      d=len(ic)-ist
      if 0<d<=3 and len(ic)>d:
        ic.sort(key=lambda e:PU.get((h,y,e[0],round(e[1])),0))
        for e in ic[:d]:z.remove(e);say['cikti']+=1
      elif -3<=d<0:
        var={e[0] for e in z};ad=[p for p in pas if s1<p[0]<s2 and p[1] not in var and p[2]<40]
        ad.sort(key=lambda p:-PU.get((h,y,p[1],round(p[0])),-9))
        for p in ad[:-d]:z.append((p[1],p[0],p[2],p[3]));say['eklendi']+=1
        z.sort(key=lambda e:e[1])
    SQ[h][y]=(z,L)
  return say
if __name__=='__main__':
  for ad,a,i in(('oy',(),False),('oy+ikiz',(),True),('oy+ikiz+anahtar',A,True)):
    SQ,b=kur(a,i);q,ys=puanla(SQ);print(ad,q,'belirsiz durak',len(b),'hat-durak',sum(b.values()))
  print(ys[:25])
